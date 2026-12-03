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
  Object.assign(windowLight.shadow.camera, { left: -27, right: 27, top: 25, bottom: -25, near: 0.5, far: 90 });
  windowLight.shadow.camera.updateProjectionMatrix();
  windowLight.shadow.bias = -0.00018;
  windowLight.shadow.normalBias = 0.035;
  scene.add(windowLight, windowLight.target);

  // Neutral raking light separates the concrete from the localized cobalt pools.
  addSpot(scene, [0, 12.0, -2.8], [0, 18, -10], 0xd1a8c1, 48, 0.88, 23);
  for (const side of [-1, 1]) {
    addSpot(scene, [side * 11, 11.5, PIER.z + 9], [side * 12.5, 7, PIER.z + 0.8],
      0xb7b4c8, 65, 0.89, 24);
    addPoint(scene, [side * 12.05, 15.4, PIER.z + 3.4], 0xc78aae, 16, 13);
    addPoint(scene, [side * 11.9, 2.05, PIER.z + 1.85], NEON.magenta, 2.2, 4.2);
  }
  addPoint(scene, [-3.7, 2.05, 2.5], 0xf0d3ae, 5.5, 4.5);
  addPoint(scene, [-2.5, 0.8, 4.0], 0xe2c4a7, 1.0, 2.5);
  addPoint(scene, [3.8, 2.1, 1.6], 0xc3c9f0, 4.2, 4.5);
  const inset = ROOM.width / 2 - 1.15;
  addPoint(scene, [0, 1.25, PROJECTOR_Z + 0.25], NEON.cyan, 3.5, 4.0);
  addPoint(scene, [-inset, 2.05, 2.1], 0xcbd8ff, 3.8, 4);
  addPoint(scene, [-inset, 2.05, -4.2], 0xcbd8ff, 3.3, 5);
  addPoint(scene, [inset, 2.05, -3.2], 0xd8c6b3, 3.8, 5);
  addPoint(scene, [inset, 2.0, -8.1], 0xd4d8f5, 4.5, 4.5);
  addPoint(scene, [inset, 2.2, -12.0], 0xb2bfee, 3.7, 4);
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
