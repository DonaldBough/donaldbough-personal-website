import * as THREE from 'three/webgpu';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { NEON, PIER, PROJECTOR_Z, ROOM, WINDOW_LIGHT } from './layout.js';

export function createLighting(scene, renderer) {
  scene.background = new THREE.Color(0x08090f);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = new RoomEnvironment();
  scene.environment = pmrem.fromScene(environment, 0.06).texture;
  environment.dispose();
  pmrem.dispose();
  scene.environmentIntensity = 0.075;
  scene.add(new THREE.HemisphereLight(0x828fa9, 0x4d3d44, 0.11));

  const windowLight = new THREE.DirectionalLight(NEON.cobalt, 0.78);
  windowLight.name = 'Observation window directional light';
  windowLight.position.set(...WINDOW_LIGHT.position);
  windowLight.target.position.set(...WINDOW_LIGHT.target);
  windowLight.castShadow = true;
  windowLight.shadow.mapSize.set(2048, 2048);
  Object.assign(windowLight.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 0.5, far: 40 });
  windowLight.shadow.camera.updateProjectionMatrix();
  windowLight.shadow.bias = -0.00018;
  windowLight.shadow.normalBias = 0.035;
  scene.add(windowLight, windowLight.target);

  // Neutral raking light separates the concrete from the localized cobalt pools.
  addSpot(scene, [0, 3.6, 0], [0, ROOM.height, -3.5], 0xd1a8c1, 8, 0.88, 8);
  for (const side of [-1, 1]) {
    addSpot(scene, [side * 4.2, 4.2, PIER.z + 2.8], [side * PIER.x, 2.7, PIER.z + 0.3],
      0xb7b4c8, 7, 0.89, 8);
    addPoint(scene, [side * 4.7, 4.9, PIER.z + 1], 0xc78aae, 0.9, 3.5);
    addPoint(scene, [side * PIER.x, 1.1, PIER.z + 0.6], NEON.magenta, 0.45, 2.4);
  }
  addPoint(scene, [0, 1.25, PROJECTOR_Z + 0.25], NEON.cyan, 3.5, 4.0);

  const inset = ROOM.width / 2 - 1.37;
  // Warm coffee light, cooler equipment light, and soft pools at the displays.
  addPoint(scene, [-inset, 1.5, -1.30], 0xf0d3ae, 3.2, 3.0);
  addPoint(scene, [-4.07, 0.85, 0.37], 0xe2c4a7, 1.0, 1.9);
  addPoint(scene, [inset, 1.78, -1.04], 0xc3c9f0, 3.4, 3.1);
  addPoint(scene, [inset, 0.82, 0.22], 0xcbd8ff, 0.9, 2.0);
  addPoint(scene, [-inset, 2.47, 2.27], 0xf3ded0, 2.5, 2.8);
  addPoint(scene, [-inset, 1.91, 3.91], 0xe1e5ff, 2.1, 2.4);
  addPoint(scene, [inset, 2.33, 2.23], 0xe9e6dd, 2.6, 2.7);
  addPoint(scene, [3.62, 2.05, 4.42], 0xc5d8ec, 1.35, 2.7);
  return windowLight;
}

function addSpot(scene, position, target, color, intensity, angle, range = 17) {
  const light = new THREE.SpotLight(color, intensity, range, angle, 0.72, 1.7);
  light.position.set(...position);
  light.target.position.set(...target);
  scene.add(light, light.target);
}

function addPoint(scene, position, color, intensity, distance) {
  const light = new THREE.PointLight(color, intensity, distance, 1.8);
  light.position.set(...position);
  scene.add(light);
}
