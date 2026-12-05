import { Color, Vector3 } from 'three/webgpu';
import {
  Fn, Loop, float, int, interleavedGradientNoise, lightShadowMatrix, min,
  screenCoordinate, screenUV, smoothstep, texture, time, uniform, vec2, vec3, vec4,
} from 'three/tsl';
import { NEON, NEON_HEIGHT, OBSERVATION, ROOM, WINDOW_APERTURE_Z, WINDOW_LIGHT_DIRECTION } from '../world/layout.js';

const MAX_DISTANCE = Math.hypot(ROOM.width, ROOM.depth, ROOM.height);
const FLASHLIGHT_DISTANCE = 16;

// Raymarched haze for the post-processing pass. The returned rgb is in-scattered light;
// alpha is transmittance, the fraction of the original scene still visible through the fog.
export function createVolumetricFog(scenePass, flashlight, fogCamera, stepCount, jitterStrength, windowLight) {
  const cobalt = uniform(new Color(NEON.cobalt));
  const ember = uniform(new Color(NEON.magenta));
  const windowDirection = uniform(new Vector3(...WINDOW_LIGHT_DIRECTION).normalize());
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
    // Stop at the room boundary. Space beyond the window must not stretch the
    // sampling interval or add empty march steps between the wall and planet.
    const roomHalf = vec3(ROOM.width / 2, ROOM.height / 2, ROOM.depth / 2);
    const cameraInRoom = fogCamera.position.sub(vec3(0, ROOM.height / 2, 0));
    const exitDistances = roomHalf.sub(cameraInRoom.mul(worldRay.sign())).div(worldRay.abs().max(0.0001));
    const roomExit = exitDistances.x.min(exitDistances.y).min(exitDistances.z).max(0);
    const maxDistance = surfaceDistance.min(MAX_DISTANCE).min(roomExit).toVar();
    const stepLength = maxDistance.div(stepCount).toVar();
    const jitter = interleavedGradientNoise(screenCoordinate.xy).sub(0.5).mul(jitterStrength).add(0.5).toVar();

    const transmittance = float(1).toVar();
    const scattered = vec3(0).toVar();

    const windowPhase = windowDirection.dot(worldRay.negate()).mul(0.5).add(0.5)
      .clamp(0, 1).pow(3).mul(1.15).add(0.69).toVar();
    Loop({ start: int(0), end: int(stepCount), type: 'int', condition: '<' }, ({ i }) => {
      const fraction = i.toFloat().add(jitter).div(stepCount);
      const distanceAlongRay = fraction.mul(maxDistance);
      const position = fogCamera.position.add(worldRay.mul(distanceAlongRay)).toVar();
      const density = fogDensity(position);
      const windowScatter = windowApertureLight(position, windowDirection)
        .mul(windowPhase)
        .mul(shadowVisibility(position, windowLight, windowDirection, 0.025, windowLight.shadow.bias));
      const lighting = flashlightLight(position, worldRay, flashlight)
        .add(cobalt.mul(windowScatter))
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
  const waveA = position.x.mul(1.05).add(time.mul(0.19)).sin()
    .mul(position.z.mul(0.87).add(position.y.mul(0.34)).sub(time.mul(0.13)).sin());
  const waveB = position.y.mul(0.93).add(position.x.mul(0.61)).sub(time.mul(0.24)).sin();
  const noise = waveA.mul(0.20).add(waveB.mul(0.18)).add(0.71).clamp(0.28, 1.16);
  const heightBias = smoothstep(0.15, ROOM.height, position.y).oneMinus().mul(0.5).add(0.55);
  // Keep density inside the room, with short fades at the boundaries so rays do not
  // pop when the depth clamp lands exactly on a wall, floor, or ceiling.
  const xMask = smoothstep(ROOM.width / 2 - 0.35, ROOM.width / 2, position.x.abs()).oneMinus();
  const zMask = smoothstep(ROOM.depth / 2 - 0.35, ROOM.depth / 2, position.z.abs()).oneMinus();
  const floorFade = smoothstep(0, 0.12, position.y);
  const ceilingFade = smoothstep(ROOM.height - 0.2, ROOM.height, position.y).oneMinus();
  const roomMask = xMask.min(zMask).min(floorFade.min(ceilingFade));
  return noise.mul(heightBias).mul(roomMask).mul(0.020).add(roomMask.mul(0.002));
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
    .mul(shadowVisibility(position, flashlight.light, direction, flashlight.shadowBiasDistance, flashlight.bias))
    .mul(flashlight.enabled)
    .mul(1.95);
}

// The surface spotlight already renders a shadow map. Reuse that depth here so
// furniture blocks the visible beam instead of the haze glowing through it.
function shadowVisibility(position, light, lightDirection, biasDistance, bias) {
  const depthTexture = light.shadow.map?.depthTexture;
  if (!depthTexture) return float(1);

  const biasedPosition = position.sub(lightDirection.mul(biasDistance));
  const projected = lightShadowMatrix(light).mul(vec4(biasedPosition, 1));
  const uvz = projected.xyz.div(projected.w).toVar();
  const coord = vec3(uvz.x, uvz.y.oneMinus(), uvz.z.add(bias)).toVar();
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

function windowApertureLight(position, direction) {
  // Trace toward the window along the same direction as the floor lighting.
  // Its existing shadow map gives the mullions and piers their silhouettes in the haze.
  const depth = position.z.sub(WINDOW_APERTURE_Z).toVar();
  const aperture = position.sub(direction.mul(depth.div(direction.z))).xy.toVar();
  const halfWidth = OBSERVATION.width / 2;
  const sides = smoothstep(halfWidth - 0.35, halfWidth, aperture.x.abs()).oneMinus();
  const vertical = smoothstep(OBSERVATION.bottom, OBSERVATION.bottom + 0.32, aperture.y)
    .mul(smoothstep(OBSERVATION.top - 0.42, OBSERVATION.top, aperture.y).oneMinus());
  const gradient = smoothstep(-halfWidth, 1.8, aperture.x).mul(0.36).add(0.74);
  const falloff = depth.max(0).mul(-0.105).exp();
  return sides.mul(vertical).mul(gradient).mul(falloff).mul(smoothstep(-0.15, 0.15, depth)).mul(0.98);
}
