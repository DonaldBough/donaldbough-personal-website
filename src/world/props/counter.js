import * as THREE from 'three/webgpu';
import { beveledBox } from '../beveledBox.js';
import { concreteFinish } from '../concrete.js';
import { mesh } from '../materials.js';

// A wall-backed concrete carcass with an open front for equipment and storage.
export function createCounter(width, height, depth) {
  const object = new THREE.Group();
  const concrete = new THREE.MeshStandardMaterial({
    ...concreteFinish([2, 1]), color: 0x62636a, roughness: 0.82,
  });
  const slab = 0.105;
  const end = 0.15;
  const add = (dimensions, x, y, z) => {
    const part = mesh(beveledBox(dimensions, 0.012), concrete);
    part.position.set(x, y, z);
    object.add(part);
  };
  add([width, slab, depth], 0, height - slab / 2, 0);
  for (const side of [-1, 1]) {
    add([end, height - slab, depth - 0.07], side * (width - end) / 2, (height - slab) / 2, -0.024);
  }
  add([width - 2 * end, height - slab, 0.10], 0, (height - slab) / 2, -depth / 2 + 0.05);
  return {
    object,
    collider: new THREE.Box3(
      new THREE.Vector3(-width / 2, 0, -depth / 2),
      new THREE.Vector3(width / 2, height, depth / 2),
    ),
  };
}
