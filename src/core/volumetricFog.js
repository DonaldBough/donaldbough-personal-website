import { Color } from 'three/webgpu';
import {
  Fn, Loop, float, int, interleavedGradientNoise, lightShadowMatrix, min,
  screenCoordinate, screenUV, smoothstep, texture, time, uniform, vec2, vec3, vec4,
} from 'three/tsl';
import { isTouchDevice } from './device.js';
import { ROOM } from '../world/room.js';
import { NEON } from '../world/neon.js';

const MAX_DISTANCE = 12;
const OUTER_CONE_COS = Math.cos(0.38);
const INNER_CONE_COS = Math.cos(0.38 * 0.55);

// Raymarched haze for the post-processing pass. The returned rgb is in-scattered light;
// alpha is transmittance, the fraction of the original scene still visible through the fog.
export function createVolumetricFog(scenePass, flashlight, fogCamera, stepCount = isTouchDevice ? 12 : 18) {
  return Fn(() => {
    // screenUV follows WebGPU's top-left origin; flip y for camera-space coordinates.
    const cameraUv = vec2(screenUV.x, screenUV.y.oneMinus());
    const ndc = cameraUv.mul(2).sub(1).toVar();
    // The RTT pass renders with its own orthographic quad camera, so the built-in
    // camera uniforms cannot describe the original scene camera. Rebuild the ray from
    // uniforms that are copied from the scene camera every frame instead.
    const viewX = ndc.x.div(fogCamera.projectionX);
    const viewY = ndc.y.div(fogCamera.projectionY);
    const worldRay = fogCamera.right.mul(viewX)
      .add(fogCamera.up.mul(viewY))
      .add(fogCamera.forward)
      .normalize()
      .toVar();

    // Depth is a forward z distance, while the ray is unit length. Divide by the ray's
    // forward component to convert the surface's z depth into distance along this ray.
    const forwardDepth = scenePass.getViewZNode().negate().toVar();
    const forwardAlignment = worldRay.dot(fogCamera.forward).max(0.05);
    const surfaceDistance = forwardDepth.div(forwardAlignment).toVar();
    const maxDistance = surfaceDistance.min(MAX_DISTANCE).toVar();
    const stepLength = maxDistance.div(stepCount).toVar();
    const jitter = interleavedGradientNoise(screenCoordinate.xy).toVar();

    const transmittance = float(1).toVar();
    const scattered = vec3(0).toVar();

    Loop({ start: int(0), end: int(stepCount), type: 'int', condition: '<' }, ({ i }) => {
      const fraction = i.toFloat().add(jitter).div(stepCount);
      const distanceAlongRay = fraction.mul(maxDistance);
      const position = fogCamera.position.add(worldRay.mul(distanceAlongRay)).toVar();
      const density = fogDensity(position);
      const lighting = flashlightLight(position, worldRay, flashlight).add(neonLight(position));
      const extinction = density.mul(0.62);

      // Add this slice's in-scattered light, then reduce how much light remains
      // available to slices farther down the ray.
      scattered.addAssign(transmittance.mul(lighting).mul(density).mul(stepLength));
      transmittance.mulAssign(extinction.mul(stepLength).negate().exp());
    });

    return vec4(scattered, transmittance);
  })();
}

function fogDensity(position) {
  // Layered sine noise is a cheap stand-in for Perlin noise here: it keeps every
  // raymarch step inexpensive enough for the WebGL fallback while still drifting.
  const waveA = position.x.mul(1.35).add(time.mul(0.23)).sin()
    .mul(position.z.mul(1.12).sub(time.mul(0.17)).sin());
  const waveB = position.y.mul(2.1).add(position.x.mul(0.42)).sub(time.mul(0.29)).sin();
  const noise = waveA.mul(0.28).add(waveB.mul(0.18)).add(0.74).clamp(0.18, 1.15);
  const heightBias = smoothstep(0.15, ROOM.height, position.y).oneMinus().mul(0.5).add(0.55);
  // Keep density inside the room, with short fades at the boundaries so rays do not
  // pop when the depth clamp lands exactly on a wall, floor, or ceiling.
  const xMask = smoothstep(ROOM.width / 2 - 0.35, ROOM.width / 2, position.x.abs()).oneMinus();
  const zMask = smoothstep(ROOM.depth / 2 - 0.35, ROOM.depth / 2, position.z.abs()).oneMinus();
  const floorFade = smoothstep(0, 0.12, position.y);
  const ceilingFade = smoothstep(ROOM.height - 0.2, ROOM.height, position.y).oneMinus();
  const roomMask = xMask.min(zMask).min(floorFade.min(ceilingFade));
  return noise.mul(heightBias).mul(roomMask).mul(0.045).add(roomMask.mul(0.005));
}

function flashlightLight(position, worldRay, flashlight) {
  const fromLight = position.sub(flashlight.position).toVar();
  const distance = fromLight.length().toVar();
  const direction = fromLight.div(distance.max(0.001));
  const alignment = direction.dot(flashlight.direction);
  const cone = smoothstep(OUTER_CONE_COS, INNER_CONE_COS, alignment);
  const range = distance.div(MAX_DISTANCE).oneMinus().clamp(0, 1).pow(1.35);

  // Cheap phase approximation: brighten light scattered toward the camera while retaining
  // enough isotropic scattering for the beam to remain visible from the side.
  const towardCamera = flashlight.direction.dot(worldRay.negate()).add(1).mul(0.5).clamp(0, 1);
  const phase = towardCamera.pow(3).mul(0.55).add(0.45);

  return vec3(0.58, 0.76, 1.0)
    .mul(cone)
    .mul(range)
    .mul(phase)
    .mul(flashlightShadow(position, direction, flashlight))
    .mul(flashlight.enabled)
    .mul(3.2);
}

// The surface spotlight already renders a shadow map. Reuse that depth here so
// furniture blocks the visible beam instead of the haze glowing through it.
function flashlightShadow(position, lightDirection, flashlight) {
  const depthTexture = flashlight.light.shadow.map?.depthTexture;
  if (!depthTexture) return float(1);

  const biasedPosition = position.sub(lightDirection.mul(flashlight.shadowBiasDistance));
  const projected = lightShadowMatrix(flashlight.light).mul(vec4(biasedPosition, 1));
  const uvz = projected.xyz.div(projected.w).toVar();
  const coord = vec3(uvz.x, uvz.y.oneMinus(), uvz.z.add(flashlight.bias)).toVar();
  const inFrustum = coord.x.greaterThanEqual(0)
    .and(coord.x.lessThanEqual(1))
    .and(coord.y.greaterThanEqual(0))
    .and(coord.y.lessThanEqual(1))
    .and(coord.z.greaterThanEqual(0))
    .and(coord.z.lessThanEqual(1));
  const visibility = texture(depthTexture, coord.xy).compare(coord.z);

  return inFrustum.select(visibility, float(1));
}

function neonLight(position) {
  const halfWidth = ROOM.width / 2;
  const halfDepth = ROOM.depth / 2;
  const xDistance = min(position.x.add(halfWidth), float(halfWidth).sub(position.x));
  const zDistance = min(position.z.add(halfDepth), float(halfDepth).sub(position.z));
  const wallDistance = min(xDistance, zDistance).max(0);
  const wallFalloff = wallDistance.mul(-1.15).exp();
  const floorBand = position.y.mul(-1.65).clamp(-6, 0).exp();
  const ceilingBand = float(ROOM.height).sub(position.y).mul(-1.65).clamp(-6, 0).exp();

  const cyan = uniform(new Color(NEON.cyan));
  const magenta = uniform(new Color(NEON.magenta));
  const edgeGlow = cyan.mul(wallFalloff).mul(floorBand).mul(0.24)
    .add(magenta.mul(wallFalloff).mul(ceilingBand).mul(0.24));

  // Approximate the four ceiling panels as soft colored point sources in the haze.
  const panelGlow = ceilingPanelGlow(position, -3, -2.5, magenta)
    .add(ceilingPanelGlow(position, 3, -2.5, cyan))
    .add(ceilingPanelGlow(position, -3, 2.5, cyan))
    .add(ceilingPanelGlow(position, 3, 2.5, magenta));

  return edgeGlow.add(panelGlow);
}

function ceilingPanelGlow(position, x, z, color) {
  const offset = vec3(x, ROOM.height - 0.12, z).sub(position);
  const distanceSq = offset.lengthSq();
  return color.mul(0.34).div(distanceSq.mul(1.6).add(1));
}
