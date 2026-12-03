import * as THREE from 'three/webgpu';
import {
  cameraPosition, float, materialColor, materialRoughness, mx_noise_float, output, positionWorld,
  reflector, smoothstep, uniform, vec2, vec4,
} from 'three/tsl';
import { isTouchDevice } from '../core/device.js';
import { concreteTextures } from './textures.js';
import { NEON, NEON_HEIGHT, ROOM } from './layout.js';

export function concreteFinish(repeat = [1, 1]) {
  return { ...concreteTextures(repeat), normalScale: new THREE.Vector2(0.55, 0.68), roughness: 0.94 };
}

export function architecturalConcreteFinish(repeat = [1, 1]) {
  return {
    ...concreteTextures(repeat, true),
    normalScale: new THREE.Vector2(0.52, 0.52),
    roughness: 1,
    metalness: 0,
  };
}

export function shadeConcretePours(material) {
  // Meter-scale pour variations avoid repeating the same small texture across the entire structure.
  const mottling = mx_noise_float(positionWorld.mul(0.22), 0.10, 0.96);
  const lift = positionWorld.y.div(3.6).fract();
  const seam = smoothstep(0.989, 0.999, lift);
  material.colorNode = materialColor.mul(mottling).mul(seam.mul(-0.18).add(1));
  material.roughnessNode = materialRoughness.clamp(0.96, 1);
  return material;
}

export function createFloor(occlusion) {
  const material = new THREE.MeshStandardNodeMaterial({
    ...concreteFinish([ROOM.width / 2.3, ROOM.depth / 2.3]),
    color: 0x626571,
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughness: 1,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.width, ROOM.depth), material);
  floor.receiveShadow = true;
  floor.rotation.x = -Math.PI / 2;

  const surface = positionWorld.xz.toVar();
  const joints = surface.add(vec2(1.86, 0.24)).div(vec2(3.72, 4.15)).fract().sub(0.5).abs();
  const grout = smoothstep(0.493, 0.499, joints.x.max(joints.y));
  const wear = mx_noise_float(surface.mul(vec2(0.91, 1.62)), 0.7, 0.54).clamp(0.05, 0.98).toVar();
  const roughness = materialRoughness.mul(0.24).add(wear.mul(0.41)).add(0.13)
    .add(grout.mul(0.46)).clamp(0.29, 1).toVar();
  material.colorNode = materialColor.mul(wear.mul(-0.25).add(1.06)).mul(grout.mul(-0.61).add(1))
    .mul(occlusion.mul(0.60).add(0.40));
  material.roughnessNode = roughness;
  material.aoNode = occlusion;
  const toEye = cameraPosition.sub(positionWorld).toVar();
  // Schlick reflectance for a dielectric finish, with less coherent reflection on rough patches.
  const fresnel = float(1).sub(toEye.normalize().y.clamp(0, 1)).pow(5).mul(0.96).add(0.04);
  const reflectance = fresnel.mul(roughness.mul(0.83).oneMinus())
    .mul(grout.mul(-0.98).add(1)).mul(occlusion.pow(2));

  if (!isTouchDevice) {
    const mirror = reflector({ resolutionScale: 0.33, generateMipmaps: true, bounces: false });
    floor.add(mirror.target);
    const distortion = vec2(
      mx_noise_float(surface.mul(17), 0.0015, 0),
      mx_noise_float(surface.mul(vec2(14, 27)), 0.0038, 0),
    ).mul(roughness);
    const uv = mirror.uvNode.add(distortion);
    const reflected = mirror.sample(uv).level(roughness.pow(2).mul(9).add(0.35)).rgb;
    const weight = reflectance.mul(0.71);
    material.outputNode = vec4(
      output.rgb.mul(weight.oneMinus()).add(reflected.mul(weight)),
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
  const zSpan = smoothstep(ROOM.width / 2 - 0.6, ROOM.width / 2 + 0.1, projected.x.abs()).oneMinus()
    .mul(smoothstep(-0.1, 0.1, projected.y));
  const edge = wallDistance.x.add(waviness).abs().add(xSpan.oneMinus().mul(8))
    .min(wallDistance.y.add(waviness).abs().add(zSpan.oneMinus().mul(8)));
  const fade = roughness.mul(2.8).add(1.24);
  const reflection = edge.mul(fade.negate()).exp().mul(0.42);
  material.outputNode = vec4(output.rgb.add(uniform(new THREE.Color(NEON.magenta)).mul(reflection).mul(reflectance)), output.a);
  return floor;
}
