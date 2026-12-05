import * as THREE from 'three/webgpu';
import { createNeonBrightness, createNeonTubeMaterial } from './neonMaterial.js';
import { createNeonSpill } from './neonSpill.js';

let nextStripIndex = 0;

// The tube runs along local X, with light spilling toward local +Z.
export function neonStrip(length, color, { radius, damaged = false, spillStrength = 1 }) {
  const brightness = createNeonBrightness(nextStripIndex++, { damaged });
  const object = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, length, 20).rotateZ(-Math.PI / 2),
    createNeonTubeMaterial(color, length, brightness, { whiteCore: 1, intensity: 2.75 }),
  );
  return { object, spill: createNeonSpill(object, length, color, brightness).mul(spillStrength) };
}
