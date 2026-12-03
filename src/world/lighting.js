import * as THREE from 'three/webgpu';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { NEON, PIER, PROJECTOR_Z, ROOM, SHAFTS, WORKSTATION_Z } from './layout.js';

export function createLighting(scene, renderer) {
  scene.background = new THREE.Color(0x08090f);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = new RoomEnvironment();
  scene.environment = pmrem.fromScene(environment, 0.06).texture;
  environment.dispose();
  pmrem.dispose();
  scene.environmentIntensity = 0.095;
  scene.add(new THREE.HemisphereLight(0x828fa9, 0x4d3d44, 0.155));

  for (const { source, target, width, spread, intensity } of SHAFTS) {
    const distance = new THREE.Vector3(...source).distanceTo(new THREE.Vector3(...target));
    addSpot(scene, source, target, NEON.cobalt, 415 * intensity,
      Math.atan((width + spread) / distance) * 1.4, distance + 14);
  }

  // Neutral raking light separates the concrete from the localized cobalt pools.
  addSpot(scene, [0, 12.0, -2.8], [0, 18, -10], 0xc9c6c3, 105, 0.88, 23);
  for (const side of [-1, 1]) {
    addSpot(scene, [side * 11, 11.5, PIER.z + 9], [side * 12.5, 7, PIER.z + 0.8],
      0xded0c6, 150, 0.89, 24);
    addPoint(scene, [side * 12.05, 15.4, PIER.z + 3.4], 0xbdb7ac, 38, 13);
    addPoint(scene, [side * 11.9, 2.05, PIER.z + 1.85], 0xff5932, 2.2, 4.2);
  }
  addSpot(scene, [0, 5.45, WORKSTATION_Z + 3.2], [0, 0.82, WORKSTATION_Z],
    0xe8d5c3, 50, 0.74);
  addSpot(scene, [0, 4.8, PROJECTOR_Z - 2.4], [0, 0.86, WORKSTATION_Z],
    0x598dff, 25, 0.55);

  const inset = ROOM.width / 2 - 1.15;
  addPoint(scene, [0, 4.3, PROJECTOR_Z + 0.48], NEON.cyan, 10.5, 7.0);
  addPoint(scene, [-inset, 2.05, 2.1], 0xcbd8ff, 3.8, 4);
  addPoint(scene, [-inset, 2.05, -4.2], 0xcbd8ff, 3.3, 5);
  addPoint(scene, [inset, 2.05, -3.2], 0xd8c6b3, 3.8, 5);
  addPoint(scene, [inset, 2.0, -8.1], 0xd4d8f5, 4.5, 4.5);
  addPoint(scene, [inset, 2.2, -12.0], 0xb2bfee, 3.7, 4);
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
