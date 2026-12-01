import * as THREE from 'three/webgpu';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ROOM } from './room.js';
import { mesh } from './materials.js';
import { quality } from '../core/device.js';

// Low sunset sun in the west, about 19 degrees above the horizon. Points toward the sun.
export const SUN_DIRECTION = new THREE.Vector3(-1, 0.36, 0.22).normalize();
export const SUN_COLOR = new THREE.Color(0xffa45c);
export const PENDANT_COLOR = 0xffb062;

export function createLighting(scene, renderer) {
  // PMREM prefilters RoomEnvironment into blurred levels for roughness: glossy surfaces reflect sharply, rough ones blur.
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.12;

  scene.background = new THREE.Color(0xe39a63);
  // Distance haze tints the far cornfield toward the sunset; it barely touches the room.
  scene.fog = new THREE.FogExp2(0xd9946a, 0.008);

  scene.add(new THREE.HemisphereLight(0xffd2a1, 0x4a2c18, 0.55));

  const sun = new THREE.DirectionalLight(SUN_COLOR, 5.5);
  sun.position.copy(SUN_DIRECTION).multiplyScalar(18);
  sun.target.position.set(0, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(quality.shadowMapSize * 2);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 4, far: 34 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  // Edison-bulb pendants: three over the bar, two over the room.
  const pendants = [
    [-0.5, -1.4, 0.65], [0.3, -1.4, 0.65], [1.1, -1.4, 0.65],
    [-3, 2.2, 1.0], [3.2, 1.6, 1.0],
  ].map(([x, z, drop]) => createPendant(scene, x, z, drop));

  // One bulb still stutters now and then, a quiet nod to the old horror lab.
  const flickering = pendants[4];
  let flickerTimer = 0;

  function update(dt) {
    flickerTimer -= dt;
    if (flickerTimer <= 0) {
      const off = Math.random() < 0.35;
      flickering.setOn(off ? 0.15 + Math.random() * 0.2 : 1);
      flickerTimer = off ? Math.random() * 0.1 : 2 + Math.random() * 9;
    }
  }

  return { update, sun, pendants: pendants.map((p) => p.position) };
}

const cordMaterial = new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 0.6 });
const shadeMaterial = new THREE.MeshStandardMaterial({ color: 0x2f3b2c, roughness: 0.45, metalness: 0.6, side: THREE.DoubleSide });
const brassMaterial = new THREE.MeshStandardMaterial({ color: 0xc89a4b, roughness: 0.3, metalness: 0.9 });

function createPendant(scene, x, z, drop) {
  const { height } = ROOM;
  const group = new THREE.Group();
  group.position.set(x, height, z);

  const cord = mesh(new THREE.CylinderGeometry(0.006, 0.006, drop, 6), cordMaterial, { castShadow: false });
  cord.position.y = -drop / 2;
  const cap = mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.06, 16), brassMaterial, { castShadow: false });
  cap.position.y = -drop - 0.03;
  const shade = mesh(new THREE.CylinderGeometry(0.05, 0.19, 0.16, 24, 1, true), shadeMaterial, { castShadow: false });
  shade.position.y = -drop - 0.12;

  const bulbMaterial = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffb45a, emissiveIntensity: 4 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), bulbMaterial);
  bulb.scale.y = 1.3;
  bulb.position.y = -drop - 0.2;
  group.add(cord, cap, shade, bulb);

  const intensity = 2.6;
  const light = new THREE.PointLight(PENDANT_COLOR, intensity, 6, 1.8);
  light.position.y = -drop - 0.24;
  group.add(light);
  scene.add(group);

  return {
    position: new THREE.Vector3(x, height - drop - 0.24, z),
    setOn(level) {
      light.intensity = intensity * level;
      bulbMaterial.emissiveIntensity = 4 * level;
    },
  };
}
