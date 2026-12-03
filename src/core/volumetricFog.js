import { Color, Vector3 } from 'three/webgpu';
import {
  Fn, Loop, float, int, interleavedGradientNoise, lightShadowMatrix, min,
  screenCoordinate, screenUV, smoothstep, texture, time, uniform, vec2, vec3, vec4,
} from 'three/tsl';
import { NEON, NEON_HEIGHT, ROOM, SHAFTS } from '../world/layout.js';

const MAX_DISTANCE = 27;
const FLASHLIGHT_DISTANCE = 16;

// Raymarched haze for the post-processing pass. The returned rgb is in-scattered light;
// alpha is transmittance, the fraction of the original scene still visible through the fog.
export function createVolumetricFog(scenePass, flashlight, fogCamera, stepCount) {
  const cobalt = uniform(new Color(NEON.cobalt));
  const ember = uniform(new Color(NEON.red));
  const shafts = SHAFTS.map(({ source, target, width, spread, intensity }) => ({
    source: uniform(new Vector3(...source)),
    target: uniform(new Vector3(...target)),
    width,
    spread,
    intensity,
  }));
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
      const shaftsLight = shafts.reduce((sum, shaft) => sum.add(shaftLight(position, shaft)), float(0));
      const lighting = flashlightLight(position, worldRay, flashlight)
        .add(cobalt.mul(shaftsLight))
        .add(ember.mul(neonLight(position)));
      const extinction = density.mul(0.43);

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
  return noise.mul(heightBias).mul(roomMask).mul(0.027).add(roomMask.mul(0.002));
}

function flashlightLight(position, worldRay, flashlight) {
  const fromLight = position.sub(flashlight.position).toVar();
  const distance = fromLight.length().toVar();
  const direction = fromLight.div(distance.max(0.001));
  const alignment = direction.dot(flashlight.direction);
  const cone = smoothstep(flashlight.outerConeCos, flashlight.innerConeCos, alignment);
  const range = distance.div(FLASHLIGHT_DISTANCE).oneMinus().clamp(0, 1).pow(1.55);

  // Cheap phase approximation: brighten light scattered toward the camera while retaining
  // enough isotropic scattering for the beam to remain visible from the side.
  const towardCamera = flashlight.direction.dot(worldRay.negate()).add(1).mul(0.5).clamp(0, 1);
  const phase = towardCamera.pow(3).mul(0.55).add(0.45);

  return vec3(1, 0.81, 0.59)
    .mul(cone)
    .mul(range)
    .mul(phase)
    .mul(flashlightShadow(position, direction, flashlight))
    .mul(flashlight.enabled)
    .mul(1.95);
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
  const band = position.y.sub(NEON_HEIGHT).abs().mul(-1.65).exp();
  return wallFalloff.mul(band).mul(0.86);
}

function shaftLight(position, { source, target, width, spread, intensity }) {
  const path = float(1).sub(position.y.div(source.y)).clamp(0, 1);
  const center = source.add(target.sub(source).mul(path));
  const offset = position.xz.sub(center.xz).mul(vec2(1.16, 0.76));
  const radius = path.mul(spread).add(width);
  const distance = offset.length().div(radius);
  const core = smoothstep(0.09, 0.85, distance).oneMinus();
  const halo = smoothstep(0.48, 1.74, distance).oneMinus().mul(0.17);
  const fade = path.mul(-0.70).add(1);
  return core.add(halo).mul(fade).mul(intensity * 6.0);
}
