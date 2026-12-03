import * as THREE from 'three/webgpu';
import { materialColor } from 'three/tsl';
import { beveledBox } from './beveledBox.js';
import { concreteFinish } from './concrete.js';
import { mesh } from './materials.js';
import { WORKSTATION_Z } from './layout.js';

const CENTER_Z = WORKSTATION_Z - 0.85;
const RISE = 0.145;
const STEPS = Array.from({ length: 4 }, (_, index) => ({
  width: 27.6 - index * 0.88,
  depth: 8.24 - index * 0.88,
  top: RISE * (index + 1),
})).reverse();

export const DAIS_HEIGHT = STEPS[0].top;

export function createDais(occlusion) {
  const object = new THREE.Group();
  object.name = 'Stepped optics dais';
  const stone = new THREE.MeshStandardMaterial({
    ...concreteFinish([6, 3.4]), color: 0x74747d, roughness: 0.83,
  });
  const deck = new THREE.MeshStandardNodeMaterial({
    ...concreteFinish([5.4, 2.4]), color: 0x74747d, roughness: 0.83,
  });
  deck.colorNode = materialColor.mul(occlusion.mul(0.50).add(0.50));
  deck.aoNode = occlusion;
  for (const { width, depth, top } of STEPS) {
    const step = mesh(beveledBox([width, RISE, depth], 0.012), top === DAIS_HEIGHT ? deck : stone);
    step.position.set(0, top - RISE / 2, CENTER_Z);
    object.add(step);
  }
  const base = STEPS.at(-1);
  const footprint = new THREE.Box3(
    new THREE.Vector3(-base.width / 2, 0, CENTER_Z - base.depth / 2),
    new THREE.Vector3(base.width / 2, RISE, CENTER_Z + base.depth / 2),
  );
  return { object, footprint };
}

export function daisGroundHeight(x, z) {
  return STEPS.find(step =>
    Math.abs(x) <= step.width / 2 && Math.abs(z - CENTER_Z) <= step.depth / 2
  )?.top ?? 0;
}
