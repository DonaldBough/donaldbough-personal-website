import { Color } from 'three/webgpu';
import {
  Fn, Loop, float, int, lightShadowMatrix, min,
  screenUV, smoothstep, texture, time, uniform, vec2, vec3, vec4,
} from 'three/tsl';
import { isTouchDevice } from './device.js';
import { ROOM } from '../world/room.js';
import { SUN_COLOR, PENDANT_COLOR, WINDOW_SOURCES, WINDOW_LIGHT_DIRECTION } from '../world/lighting.js';
import { NEON } from '../world/neon.js';

const MAX_DISTANCE = 17;
const FLASHLIGHT_OUTER_COS = Math.cos(0.31);
const FLASHLIGHT_INNER_COS = Math.cos(0.31 * 0.45);

// Raymarched dusty air for the post-processing pass. Cobalt skylight only scatters where
// the directional shadow map says it reaches, so the ceiling aperture cuts visible shafts.
// The returned rgb is in-scattered light; alpha is transmittance through the volume.
export function createVolumetricFog(scenePass, lights, fogCamera, stepCount = isTouchDevice ? 18 : 32) {
  const sunColor = uniform(SUN_COLOR);
  const stripColor = uniform(new Color(PENDANT_COLOR));
  const cyanColor = uniform(new Color(NEON.cyan));
  const windowDirection = uniform(WINDOW_LIGHT_DIRECTION);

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
    const jitter = float(0.5).toVar();

    const transmittance = float(1).toVar();
    const scattered = vec3(0).toVar();

    Loop({ start: int(0), end: int(stepCount), type: 'int', condition: '<' }, ({ i }) => {
      const fraction = i.toFloat().add(jitter).div(stepCount);
      const position = fogCamera.position.add(worldRay.mul(fraction.mul(maxDistance))).toVar();
      const density = fogDensity(position);

      const windowVisibility = sunVisibility(position, lights.sun);
      const skylight = windowShaft(position, uniform(WINDOW_SOURCES[0]), windowDirection, sunColor)
        .add(windowShaft(position, uniform(WINDOW_SOURCES[1]), windowDirection, sunColor))
        .add(windowShaft(position, uniform(WINDOW_SOURCES[2]), windowDirection, sunColor))
        .mul(windowVisibility);
      const strips = lights.pendants.reduce(
        (sum, p) => sum.add(pointGlow(position, uniform(p), 4)), float(0),
      );
      const cyanSources = lights.cyan.reduce(
        (sum, p) => sum.add(pointGlow(position, uniform(p), 4)), float(0),
      );
      const lighting = skylight
        .add(stripColor.mul(strips).mul(0.045))
        .add(cyanColor.mul(cyanSources).mul(0.08))
        .add(architecturalGlow(position, stripColor, cyanColor))
        .add(flashlightLight(position, worldRay, lights.flashlight));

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
  const waveB = position.y.mul(1.35).add(position.x.mul(0.42)).sub(time.mul(0.15)).sin();
  const noise = waveA.mul(0.28).add(waveB.mul(0.18)).add(0.74).clamp(0.18, 1.15);
  const heightBias = smoothstep(0.15, ROOM.height, position.y).oneMinus().mul(0.38).add(0.68);
  // Keep the dust inside the room, fading at the boundaries so rays do not pop at walls.
  const xMask = smoothstep(ROOM.width / 2 - 0.35, ROOM.width / 2, position.x.abs()).oneMinus();
  const zMask = smoothstep(ROOM.depth / 2 - 0.35, ROOM.depth / 2, position.z.abs()).oneMinus();
  const floorFade = smoothstep(0, 0.12, position.y);
  const ceilingFade = smoothstep(ROOM.height - 0.2, ROOM.height, position.y).oneMinus();
  const roomMask = xMask.min(zMask).min(floorFade.min(ceilingFade));
  return noise.mul(heightBias).mul(roomMask).mul(0.019).add(roomMask.mul(0.0011));
}

function architecturalGlow(position, stripColor, cyanColor) {
  const halfWidth = ROOM.width / 2;
  const halfDepth = ROOM.depth / 2;
  const xDistance = min(position.x.add(halfWidth), float(halfWidth).sub(position.x));
  const zDistance = min(position.z.add(halfDepth), float(halfDepth).sub(position.z));
  const wallDistance = min(xDistance, zDistance).max(0);
  const wallFalloff = wallDistance.mul(-1.05).exp();

  // Horizontal magenta wall slots and a faint cyan technical floor bounce.
  const stripBand = position.y.sub(2.32).abs().mul(-3.1).exp();
  const floorBand = position.y.mul(-2.2).clamp(-6, 0).exp();
  return stripColor.mul(wallFalloff).mul(stripBand).mul(0.2)
    .add(cyanColor.mul(wallFalloff).mul(floorBand).mul(0.025));
}

// Directional cones entering through the panoramic window bays. The wall/window shadow map
// breaks these into long architectural shafts instead of a uniform blue wash.
function windowShaft(position, source, windowDirection, color) {
  const fromSource = position.sub(source).toVar();
  const distance = fromSource.length().toVar();
  const direction = fromSource.div(distance.max(0.001));
  const forward = fromSource.dot(windowDirection).toVar();
  const alignment = direction.dot(windowDirection);
  const cone = smoothstep(Math.cos(0.29), Math.cos(0.29 * 0.52), alignment);
  const nearFade = smoothstep(0.15, 1.4, forward);
  const range = forward.div(MAX_DISTANCE + 2).oneMinus().clamp(0, 1).pow(0.62);
  return color.mul(cone).mul(range).mul(nearFade).mul(1.6);
}

// Soft inverse-square glow around a point light.
function pointGlow(position, lightPosition, falloff) {
  const distanceSq = lightPosition.sub(position).lengthSq();
  return float(1).div(distanceSq.mul(falloff).add(1));
}

function flashlightLight(position, worldRay, flashlight) {
  const fromLight = position.sub(flashlight.position).toVar();
  const distance = fromLight.length().toVar();
  const direction = fromLight.div(distance.max(0.001));
  const alignment = direction.dot(flashlight.direction);
  const cone = smoothstep(FLASHLIGHT_OUTER_COS, FLASHLIGHT_INNER_COS, alignment);
  const range = distance.div(MAX_DISTANCE).oneMinus().clamp(0, 1).pow(1.35);

  // Cheap phase approximation: brighten light scattered toward the camera while retaining
  // enough isotropic scattering for the beam to remain visible from the side.
  const towardCamera = flashlight.direction.dot(worldRay.negate()).add(1).mul(0.5).clamp(0, 1);
  const phase = towardCamera.pow(3).mul(0.55).add(0.45);

  return vec3(0.46, 0.66, 1.0)
    .mul(cone)
    .mul(range)
    .mul(phase)
    .mul(flashlightShadow(position, direction, flashlight))
    .mul(flashlight.enabled)
    .mul(1.25);
}

// Reuse the flashlight surface spotlight's depth map so furniture blocks the visible beam
// instead of the haze glowing through it.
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

// Reuse the skylight's shadow map: 1 where blue light reaches this point, 0 where concrete blocks it.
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
