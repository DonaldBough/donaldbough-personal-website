import { Color } from 'three/webgpu';
import {
  Fn, Loop, float, int, interleavedGradientNoise, lightShadowMatrix,
  screenCoordinate, screenUV, smoothstep, texture, time, uniform, vec2, vec3, vec4,
} from 'three/tsl';
import { isTouchDevice } from './device.js';
import { ROOM } from '../world/room.js';
import { SUN_COLOR, SUN_DIRECTION, PENDANT_COLOR } from '../world/lighting.js';

const MAX_DISTANCE = 12;

// Raymarched dusty air for the post-processing pass. Sunlight only scatters where the sun's
// shadow map says it reaches, so shafts of light stream through the west windows.
// The returned rgb is in-scattered light; alpha is transmittance, the fraction of the scene still visible.
export function createVolumetricFog(scenePass, lights, fogCamera, stepCount = isTouchDevice ? 12 : 18) {
  const sunDirection = uniform(SUN_DIRECTION);
  const sunColor = uniform(SUN_COLOR);
  const pendantColor = uniform(new Color(PENDANT_COLOR));

  return Fn(() => {
    // screenUV follows WebGPU's top-left origin; flip y for camera-space coordinates.
    const cameraUv = vec2(screenUV.x, screenUV.y.oneMinus());
    const ndc = cameraUv.mul(2).sub(1).toVar();
    // The RTT pass renders with its own orthographic quad camera, so rebuild the scene ray from copied uniforms.
    const worldRay = fogCamera.right.mul(ndc.x.div(fogCamera.projectionX))
      .add(fogCamera.up.mul(ndc.y.div(fogCamera.projectionY)))
      .add(fogCamera.forward)
      .normalize()
      .toVar();

    // Convert the surface's forward z depth into distance along this unit ray.
    const forwardDepth = scenePass.getViewZNode().negate().toVar();
    const forwardAlignment = worldRay.dot(fogCamera.forward).max(0.05);
    const maxDistance = forwardDepth.div(forwardAlignment).min(MAX_DISTANCE).toVar();
    const stepLength = maxDistance.div(stepCount).toVar();
    const jitter = interleavedGradientNoise(screenCoordinate.xy).toVar();

    // Looking toward the sun brightens the shafts (forward scattering), like dust in a sunbeam.
    const towardSun = worldRay.dot(sunDirection).add(1).mul(0.5).clamp(0, 1);
    const sunPhase = towardSun.pow(6).mul(2.2).add(0.25);

    const transmittance = float(1).toVar();
    const scattered = vec3(0).toVar();

    Loop({ start: int(0), end: int(stepCount), type: 'int', condition: '<' }, ({ i }) => {
      const fraction = i.toFloat().add(jitter).div(stepCount);
      const position = fogCamera.position.add(worldRay.mul(fraction.mul(maxDistance))).toVar();
      const density = fogDensity(position);
      const sun = sunColor.mul(sunVisibility(position, lights.sun)).mul(sunPhase).mul(1.6);
      const lantern = lights.lantern.color.mul(lights.lantern.intensity)
        .mul(pointGlow(position, lights.lantern.position, 6)).mul(0.35);
      const pendants = lights.pendants.reduce(
        (sum, p) => sum.add(pointGlow(position, uniform(p), 4)), float(0),
      );
      const lighting = sun.add(lantern).add(pendantColor.mul(pendants).mul(0.12));

      scattered.addAssign(transmittance.mul(lighting).mul(density).mul(stepLength));
      transmittance.mulAssign(density.mul(0.62).mul(stepLength).negate().exp());
    });

    return vec4(scattered, transmittance);
  })();
}

function fogDensity(position) {
  // Layered sine noise is a cheap stand-in for Perlin noise: slow drifting dust.
  const waveA = position.x.mul(1.35).add(time.mul(0.12)).sin()
    .mul(position.z.mul(1.12).sub(time.mul(0.09)).sin());
  const waveB = position.y.mul(2.1).add(position.x.mul(0.42)).sub(time.mul(0.15)).sin();
  const noise = waveA.mul(0.28).add(waveB.mul(0.18)).add(0.74).clamp(0.18, 1.15);
  // Keep the dust inside the room, fading at the boundaries so rays do not pop at walls.
  const xMask = smoothstep(ROOM.width / 2 - 0.35, ROOM.width / 2, position.x.abs()).oneMinus();
  const zMask = smoothstep(ROOM.depth / 2 - 0.35, ROOM.depth / 2, position.z.abs()).oneMinus();
  const floorFade = smoothstep(0, 0.12, position.y);
  const ceilingFade = smoothstep(ROOM.height - 0.2, ROOM.height, position.y).oneMinus();
  const roomMask = xMask.min(zMask).min(floorFade.min(ceilingFade));
  return noise.mul(roomMask).mul(0.04).add(roomMask.mul(0.004));
}

// Soft inverse-square glow around a point light.
function pointGlow(position, lightPosition, falloff) {
  const distanceSq = lightPosition.sub(position).lengthSq();
  return float(1).div(distanceSq.mul(falloff).add(1));
}

// Reuse the sun's shadow map: 1 where sunlight reaches this point, 0 where walls block it.
function sunVisibility(position, sun) {
  const depthTexture = sun.shadow.map?.depthTexture;
  if (!depthTexture) return float(1);

  const projected = lightShadowMatrix(sun).mul(vec4(position, 1));
  const uvz = projected.xyz.div(projected.w).toVar();
  const coord = vec3(uvz.x, uvz.y.oneMinus(), uvz.z.add(sun.shadow.bias)).toVar();
  const inFrustum = coord.x.greaterThanEqual(0)
    .and(coord.x.lessThanEqual(1))
    .and(coord.y.greaterThanEqual(0))
    .and(coord.y.lessThanEqual(1))
    .and(coord.z.greaterThanEqual(0))
    .and(coord.z.lessThanEqual(1));
  return inFrustum.select(texture(depthTexture, coord.xy).compare(coord.z), float(1));
}
