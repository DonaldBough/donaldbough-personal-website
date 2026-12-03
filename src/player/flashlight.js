import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { quality } from '../core/device.js';

const INTENSITY = 32;
const targetWorld = new THREE.Vector3();

// A shadow-casting spotlight held slightly to the right of the camera.
export function createFlashlight(camera) {
  const light = new THREE.SpotLight(0xe8f4ff, INTENSITY, 18, 0.31, 0.58, 1.5);
  light.position.set(0.25, -0.2, 0.1);
  light.target.position.set(-0.08, -0.34, -5);
  light.castShadow = true;
  light.shadow.mapSize.setScalar(quality.shadowMapSize);
  light.shadow.camera.near = 0.1;
  light.shadow.bias = -0.0005;
  camera.add(light, light.target, createFlashlightModel());

  const volume = {
    position: uniform(new THREE.Vector3()),
    direction: uniform(new THREE.Vector3(0, 0, -1)),
    enabled: uniform(1),
    bias: uniform(light.shadow.bias),
    // Pull volume samples slightly toward the light before testing the shadow map.
    // Without this world-space margin, fog immediately in front of lit surfaces aliases
    // against finite-resolution shadow texels and appears as a checkerboard.
    shadowBiasDistance: uniform(0.08),
    light,
  };
  let on = true;

  function toggle() {
    on = !on;
    light.intensity = on ? INTENSITY : 0;
    volume.enabled.value = on ? 1 : 0;
  }

  // A little hand sway so the beam feels held rather than bolted to the camera.
  function update(dt, elapsed) {
    light.target.position.x = Math.sin(elapsed * 1.3) * 0.06;
    light.target.position.y = Math.sin(elapsed * 2.1) * 0.04;
    camera.updateMatrixWorld(true);
    light.getWorldPosition(volume.position.value);
    light.target.getWorldPosition(targetWorld);
    volume.direction.value.copy(targetWorld.sub(volume.position.value).normalize());
  }

  return { toggle, update, volume };
}

function createFlashlightModel() {
  const group = new THREE.Group();
  group.position.set(0.34, -0.31, -0.56);
  group.rotation.set(-0.1, -0.12, -0.08);
  group.scale.setScalar(0.45);

  const blackMetal = new THREE.MeshStandardMaterial({ color: 0x090b0d, roughness: 0.3, metalness: 0.86 });
  const wornEdge = new THREE.MeshStandardMaterial({ color: 0x424a50, roughness: 0.26, metalness: 0.92 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x030405, roughness: 0.78, metalness: 0.08 });

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.041, 0.3, 28).rotateX(Math.PI / 2), blackMetal);
  barrel.position.z = 0.02;
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.057, 0.045, 0.09, 32).rotateX(Math.PI / 2), blackMetal);
  head.position.z = -0.16;
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.008, 10, 32), wornEdge);
  bezel.position.z = -0.207;
  const lens = new THREE.Mesh(
    new THREE.CircleGeometry(0.043, 28),
    new THREE.MeshStandardMaterial({ color: 0x07111a, emissive: 0x8fc8ff, emissiveIntensity: 0.24, roughness: 0.04, metalness: 0.2 }),
  );
  lens.position.z = -0.211;
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.038, 0.055, 24).rotateX(Math.PI / 2), rubber);
  tail.position.z = 0.19;

  for (const z of [-0.06, -0.015, 0.03, 0.075, 0.12]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.0028, 6, 24), wornEdge);
    ring.position.z = z;
    group.add(ring);
  }

  for (const part of [barrel, head, bezel, lens, tail]) {
    part.castShadow = false;
    part.raycast = () => {};
    group.add(part);
  }
  return group;
}
