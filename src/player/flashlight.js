import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { quality } from '../core/device.js';

const INTENSITY = 152;
const ANGLE = 0.265;
const RANGE = 19;
const MIN_AIM_DISTANCE = 1.1;
const targetWorld = new THREE.Vector3();

// A shadow-casting spotlight held slightly to the right of the camera.
export function createFlashlight(camera) {
  const { body, lens } = createFlashlightBody();
  camera.add(body);

  const light = new THREE.SpotLight(0xffd9b0, INTENSITY, RANGE, ANGLE, 0.73, 1.55);
  light.castShadow = true;
  light.shadow.mapSize.setScalar(quality.shadowMapSize);
  light.shadow.camera.near = 0.1;
  light.shadow.bias = -0.0005;
  camera.add(light, light.target);

  const volume = {
    position: uniform(new THREE.Vector3()),
    direction: uniform(new THREE.Vector3(0, 0, -1)),
    enabled: uniform(1),
    bias: uniform(light.shadow.bias),
    // Pull volume samples slightly toward the light before testing the shadow map.
    // Without this world-space margin, fog immediately in front of lit surfaces aliases
    // against finite-resolution shadow texels.
    shadowBiasDistance: uniform(0.08),
    outerConeCos: Math.cos(ANGLE),
    innerConeCos: Math.cos(ANGLE * (1 - light.penumbra)),
    light,
  };
  let on = true;

  function toggle() {
    on = !on;
    light.intensity = on ? INTENSITY : 0;
    volume.enabled.value = on ? 1 : 0;
    lens.material.emissiveIntensity = on ? 0.75 : 0;
    return on;
  }

  // Keep the hand movement, and converge the offset lens on the crosshair's world hit.
  function update(elapsed, velocity, aimDistance = RANGE) {
    const movement = Math.min(velocity.length() / 2.2, 1);
    const bob = Math.sin(elapsed * 10) * 0.008 * movement;
    // A nearby surface can be behind the lens. Keep the cone pointing forward.
    light.target.position.set(0, 0, -Math.max(MIN_AIM_DISTANCE, aimDistance));
    body.position.set(0.30 * Math.min(1, camera.aspect * 1.15), -0.285 + bob, -0.60);
    body.quaternion.setFromUnitVectors(
      forward, aim.subVectors(light.target.position, body.position).normalize(),
    );
    light.position.copy(front).applyQuaternion(body.quaternion).add(body.position);
    camera.updateMatrixWorld(true);
    light.getWorldPosition(volume.position.value);
    light.target.getWorldPosition(targetWorld);
    volume.direction.value.copy(targetWorld.sub(volume.position.value).normalize());
  }

  return { toggle, update, volume };
}

const forward = new THREE.Vector3(0, 0, -1);
const aim = new THREE.Vector3();
const front = new THREE.Vector3(0, 0, -0.125);

function createFlashlightBody() {
  const body = new THREE.Group();
  const alloy = new THREE.MeshStandardMaterial({ color: 0x424650, metalness: 0.64, roughness: 0.42 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x25292d, roughness: 0.86 });
  const glass = new THREE.MeshStandardMaterial({
    color: 0x5c646b, metalness: 0.25, roughness: 0.14, emissive: 0xffd6aa, emissiveIntensity: 0.75,
  });
  function barrel(frontRadius, backRadius, length, z, material, segments = 28) {
    const part = new THREE.Mesh(new THREE.CylinderGeometry(frontRadius, backRadius, length, segments), material);
    part.rotation.x = -Math.PI / 2;
    part.position.z = z;
    part.raycast = () => {};
    body.add(part);
    return part;
  }

  barrel(0.045, 0.046, 0.28, 0.107, rubber);
  barrel(0.059, 0.044, 0.054, -0.018, alloy);
  barrel(0.069, 0.06, 0.072, -0.067, alloy);
  barrel(0.074, 0.074, 0.019, -0.106, rubber, 16);
  const lens = barrel(0.057, 0.057, 0.004, -0.116, glass);
  for (const z of [-0.088, -0.042, 0.025, 0.055, 0.085, 0.115, 0.145, 0.175, 0.205]) {
    const radius = z < 0 ? (z < -0.05 ? 0.0705 : 0.063) : 0.047;
    barrel(radius, radius, 0.004, z, z < 0 ? rubber : alloy);
  }
  barrel(0.049, 0.048, 0.022, 0.245, alloy, 16);
  return { body, lens };
}
