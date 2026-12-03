import * as THREE from 'three/webgpu';
import { isTouchDevice } from '../core/device.js';
import { SHAFTS } from './layout.js';

// A few lit motes give the light shafts depth when walking across them.
export function createShaftDust() {
  const perShaft = isTouchDevice ? 20 : 52;
  const dust = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshBasicMaterial({ color: 0x77afff, transparent: true, opacity: 0.31,
      blending: THREE.AdditiveBlending, depthWrite: false }),
    SHAFTS.length * perShaft,
  );
  dust.name = 'Cobalt shaft dust';
  dust.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  dust.raycast = () => {};
  dust.frustumCulled = false;

  const particles = SHAFTS.flatMap(({ source, target, width, spread }) =>
    Array.from({ length: perShaft }, () => {
      const radius = Math.sqrt(Math.random()) * 0.79;
      const angle = Math.random() * Math.PI * 2;
      return {
        source, target, width, spread,
        start: Math.random(),
        offsetX: Math.cos(angle) * radius,
        offsetZ: Math.sin(angle) * radius,
        phase: Math.random() * Math.PI * 2,
        size: 0.0038 + Math.random() ** 2 * 0.011,
        drift: 0.006 + Math.random() * 0.012,
      };
    }));
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const matrix = new THREE.Matrix4();

  function update(elapsed) {
    for (let i = 0; i < particles.length; i++) {
      const { source, target, width, spread, start, offsetX, offsetZ, phase, size, drift } = particles[i];
      const travel = (start + elapsed * drift) % 1;
      const path = 0.08 + travel * 0.86;
      const radius = width + path * spread;
      const sway = phase + elapsed * 0.51;
      position.set(
        THREE.MathUtils.lerp(source[0], target[0], path) + (offsetX + Math.sin(sway) * 0.10) * radius,
        THREE.MathUtils.lerp(source[1], target[1], path),
        THREE.MathUtils.lerp(source[2], target[2], path) + (offsetZ + Math.cos(sway) * 0.09) * radius,
      );
      // Ease the motes in and out at the ends of the visible shaft.
      const fade = Math.min(travel * 9, (1 - travel) * 9, 1);
      matrix.compose(position, rotation, scale.setScalar(size * fade));
      dust.setMatrixAt(i, matrix);
    }
    dust.instanceMatrix.needsUpdate = true;
  }

  return { object: dust, update };
}
