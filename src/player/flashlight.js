import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { quality } from '../core/device.js';

const INTENSITY = 40;
const targetWorld = new THREE.Vector3();

// A shadow-casting spotlight held slightly to the right of the camera.
export function createFlashlight(camera) {
  const light = new THREE.SpotLight(0xe8f4ff, INTENSITY, 18, 0.38, 0.45, 1.5);
  light.position.set(0.25, -0.2, 0.1);
  light.target.position.set(0, 0, -5);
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
