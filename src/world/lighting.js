import * as THREE from 'three/webgpu';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { NEON, SHAFTS } from './layout.js';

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
    addSpot(scene, source, target, NEON.cobalt, 145 * intensity, Math.atan((width + spread) / distance) * 1.45);
  }

  // Narrow accents bring out the piers and the workbench between pools of darkness.
  addSpot(scene, [-3.0, 5.95, -1.2], [-4.5, 2.35, -3.22], 0x467aff, 34, 0.43);
  addSpot(scene, [6.65, 4.60, 1.15], [5.15, 2.50, 0.2], 0xff471a, 33, 0.52);
  addSpot(scene, [1.2, 4.2, -3.1], [-0.6, 0, 1.69], 0x356dff, 8, 0.49);
  addSpot(scene, [-4.9, 6.45, 2.7], [-7.7, 4.7, -6], 0xa86552, 19, 0.43);
  addSpot(scene, [-0.8, 3.0, -8.8], [-2.53, 2.5, -10.5], 0x98afff, 6, 0.46);
  addSpot(scene, [-1.2, 3.8, -0.70], [-0.62, 0.76, -2.70], 0xffd2bb, 23, 0.56);
  addSpot(scene, [2.25, 3.45, -4.46], [1.48, 0.86, -2.98], 0x589cff, 26, 0.51);
  addSpot(scene, [-4.64, 2.75, 4.94], [-4.49, 0.45, 4.18], 0xffbf92, 2.5, 0.54);

  addPoint(scene, [1.91, 1.37, -3.92], NEON.cyan, 5.8, 2.25);
  addPoint(scene, [-7.16, 2.05, -0.75], 0xcbd8ff, 3.8, 4.8);
  addPoint(scene, [7.16, 2.05, -4.1], 0xa4aefe, 4.5, 4.8);
  addPoint(scene, [7.14, 2.0, -7.25], 0xd4d8f5, 5.0, 4.2);
  addPoint(scene, [0.78, 2.2, -9.25], 0xb2bfee, 4.9, 4.1);
  addPoint(scene, [-5.6, 2.15, -9.7], 0xff7845, 3.3, 3.5);
}

function addSpot(scene, position, target, color, intensity, angle) {
  const light = new THREE.SpotLight(color, intensity, 17, angle, 0.72, 1.7);
  light.position.set(...position);
  light.target.position.set(...target);
  scene.add(light, light.target);
}

function addPoint(scene, position, color, intensity, distance) {
  const light = new THREE.PointLight(color, intensity, distance, 1.8);
  light.position.set(...position);
  scene.add(light);
}
