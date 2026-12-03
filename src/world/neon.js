import * as THREE from 'three/webgpu';
import { createNeonBrightness, createNeonTubeMaterial } from './neonMaterial.js';
import { createNeonSpill } from './neonSpill.js';

let nextStripIndex = 0;

// The fixture is a narrow diffuser along local X, with light spilling toward local +Z.
export function neonStrip(length, color, { height = 0.075, damaged = false, spillStrength = 1 } = {}) {
  const brightness = createNeonBrightness(nextStripIndex++, { damaged });
  const object = new THREE.Mesh(
    new THREE.BoxGeometry(length, height, 0.035),
    createNeonTubeMaterial(color, length, brightness),
  );
  return { object, spill: createNeonSpill(object, length, color, brightness).mul(spillStrength) };
}
