import * as THREE from 'three/webgpu';
import { cameraPosition, float, materialColor, mx_noise_float, output, positionWorld, reflector, smoothstep, uniform, vec2, vec4 } from 'three/tsl';
import { isTouchDevice } from '../core/device.js';
import { concreteTextures } from './textures.js';
import { NEON, NEON_HEIGHT, ROOM } from './layout.js';

function finish({ repeat, roughness, bumpScale }) {
  return { ...concreteTextures(repeat), bumpScale, roughness };
}

export function concreteFinish(repeat = [1, 1]) {
  return finish({ repeat, roughness: 0.79, bumpScale: 0.046 });
}

export function createFloor() {
  const material = new THREE.MeshStandardNodeMaterial({
    ...finish({ repeat: [ROOM.width / 2.3, ROOM.depth / 2.3], roughness: 0.27, bumpScale: 0.023 }),
    color: 0x626571,
    metalness: 0.15,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.width, ROOM.depth), material);
  floor.receiveShadow = true;
  floor.rotation.x = -Math.PI / 2;

  const surface = positionWorld.xz.toVar();
  const joints = surface.add(vec2(0.82, 0.24)).div(vec2(3.15, 3.65)).fract().sub(0.5).abs();
  const grout = smoothstep(0.496, 0.5, joints.x.max(joints.y));
  const wear = mx_noise_float(surface.mul(2.3), 0.48, 0.55).clamp(0.2, 0.9);
  const grain = mx_noise_float(surface.mul(vec2(18, 12)), 0.39, 0.55).clamp(0.1, 1);
  material.colorNode = materialColor.mul(wear.mul(0.32).add(0.78)).mul(grout.mul(-0.69).add(1));
  material.roughnessNode = wear.mul(0.34).add(grain.mul(0.15)).add(grout.mul(0.46));
  const toEye = cameraPosition.sub(positionWorld).toVar();
  const grazing = float(1).sub(toEye.normalize().y).pow(2).mul(0.90).add(0.10);

  if (!isTouchDevice) {
    const mirror = reflector({ resolutionScale: 0.33, generateMipmaps: true, bounces: false });
    floor.add(mirror.target);
    const distortion = vec2(
      mx_noise_float(surface.mul(17), 0.0018, 0),
      mx_noise_float(surface.mul(vec2(14, 27)), 0.0055, 0),
    ).mul(wear.add(0.4));
    const uv = mirror.uvNode.add(distortion);
    const reflected = mirror.sample(uv).level(wear.mul(2).add(1.2)).rgb;
    // Add reflected radiance to the lit concrete before fog and tone mapping.
    // Keep it in output rather than emissive so the reflection carries no extra bloom.
    material.outputNode = vec4(
      output.rgb.add(reflected.mul(grazing).mul(grain.mul(0.37).add(0.25)).mul(grout.mul(-0.92).add(1))),
      output.a,
    );
    return floor;
  }

  // On touch devices estimate the wall reflection without an extra scene render.
  const projected = surface.sub(toEye.xz.mul(NEON_HEIGHT).div(toEye.y.max(0.1)));
  const waviness = mx_noise_float(surface.mul(vec2(25, 10)), 0.28, 0);
  const room = vec2(ROOM.width / 2, ROOM.depth / 2);
  const wallDistance = projected.abs().sub(room).abs();
  const xSpan = smoothstep(ROOM.depth / 2 - 0.6, ROOM.depth / 2 + 0.1, projected.y.abs()).oneMinus();
  const zSpan = smoothstep(ROOM.width / 2 - 0.6, ROOM.width / 2 + 0.1, projected.x.abs()).oneMinus();
  const edge = wallDistance.x.add(waviness).abs().add(xSpan.oneMinus().mul(8))
    .min(wallDistance.y.add(waviness).abs().add(zSpan.oneMinus().mul(8)));
  const reflection = edge.mul(-2.5).exp().mul(0.25).add(edge.mul(-5.8).exp().mul(0.22));
  material.emissiveNode = uniform(new THREE.Color(NEON.red)).mul(reflection)
    .mul(grazing).mul(wear).mul(grout.mul(-0.78).add(1));
  return floor;
}
