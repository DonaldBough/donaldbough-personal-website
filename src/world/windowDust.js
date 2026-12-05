import * as THREE from 'three/webgpu';
import { isTouchDevice } from '../core/device.js';
import { OBSERVATION, ROOM, WINDOW_APERTURE_Z, WINDOW_LIGHT_DIRECTION } from './layout.js';

// Motes distributed across the opening, following the direction of the window light.
export function createWindowDust() {
  const perPane = isTouchDevice ? 8 : 20;
  const count = OBSERVATION.panes * perPane;
  const dust = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshBasicMaterial({ color: 0x77afff, transparent: true, opacity: 0.31,
      blending: THREE.AdditiveBlending, depthWrite: false }),
    count,
  );
  dust.name = 'Observation window dust';
  dust.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  dust.raycast = () => {};
  dust.frustumCulled = false;

  const direction = new THREE.Vector3(...WINDOW_LIGHT_DIRECTION).normalize();
  const paneWidth = OBSERVATION.width / OBSERVATION.panes;
  const particles = Array.from({ length: count }, (_, i) => {
    const pane = Math.floor(i / perPane);
    const x = -OBSERVATION.width / 2 + paneWidth * pane + THREE.MathUtils.lerp(0.17, paneWidth - 0.17, Math.random());
    const y = THREE.MathUtils.lerp(OBSERVATION.bottom + 0.25, OBSERVATION.top - 0.2, Math.random());
    const source = new THREE.Vector3(x, y, WINDOW_APERTURE_Z);
    const distance = Math.min((y - 0.18) / -direction.y, (ROOM.width / 2 - 0.18 - x) / direction.x);
    return {
      source, distance,
      start: Math.random(),
      phase: Math.random() * Math.PI * 2,
      size: 0.0038 + Math.random() ** 2 * 0.011,
      drift: 0.006 + Math.random() * 0.012,
    };
  });
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const matrix = new THREE.Matrix4();

  function update(elapsed) {
    for (let i = 0; i < particles.length; i++) {
      const { source, distance, start, phase, size, drift } = particles[i];
      const travel = (start + elapsed * drift) % 1;
      const path = 0.08 + travel * 0.86;
      const sway = phase + elapsed * 0.51;
      position.copy(source).addScaledVector(direction, path * distance);
      position.x += Math.sin(sway) * 0.085;
      position.y += Math.cos(sway) * 0.06;
      const fade = Math.min(travel * 9, (1 - travel) * 9, 1);
      matrix.compose(position, rotation, scale.setScalar(size * fade));
      dust.setMatrixAt(i, matrix);
    }
    dust.instanceMatrix.needsUpdate = true;
  }

  return { object: dust, update };
}
