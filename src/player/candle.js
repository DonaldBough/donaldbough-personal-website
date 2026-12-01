import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';

const INTENSITY = 1.45;
const CANDLE_COLOR = new THREE.Color(0xffa34e);

export function createCandle(camera) {
  const holder = new THREE.Group();
  holder.name = 'held-candle';
  holder.position.z = -0.42;
  camera.add(holder);

  const { object, flame, flameMaterial } = createCandleModel();
  holder.add(object);

  const light = new THREE.PointLight(CANDLE_COLOR, INTENSITY, 5, 1.6);
  light.position.copy(flame.position);
  light.position.y += 0.02;
  holder.add(light);

  const volume = {
    position: uniform(new THREE.Vector3()),
    color: uniform(CANDLE_COLOR.clone()),
    intensity: uniform(1),
  };
  let on = true;

  function toggle() {
    on = !on;
    object.visible = on;
    return on;
  }

  function update(dt, elapsed) {
    const halfHeight = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * -holder.position.z;
    holder.position.x = Math.min(0.26, halfHeight * camera.aspect - 0.09);
    holder.position.y = -halfHeight + 0.065;

    // Layered sines make a candle-like flicker without per-frame randomness.
    const flicker = 0.86 + Math.sin(elapsed * 9.1) * 0.05 + Math.sin(elapsed * 23.7) * 0.04 + Math.sin(elapsed * 3.3) * 0.05;
    const level = on ? flicker : 0;
    light.intensity = INTENSITY * level;
    flameMaterial.emissiveIntensity = 3.8 * level;
    flame.scale.y = flicker + 0.13;
    flame.rotation.z = 0.11 + Math.sin(elapsed * 6.8) * 0.12;
    volume.intensity.value = level;

    // A gentle swing so it feels carried rather than bolted to the camera.
    holder.rotation.z = Math.sin(elapsed * 1.4) * 0.04;
    holder.rotation.x = Math.sin(elapsed * 2.2) * 0.03;
    holder.updateMatrixWorld(true);
    light.getWorldPosition(volume.position.value);
  }

  return { toggle, update, volume };
}

function createCandleModel() {
  const group = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ color: 0xa97537, roughness: 0.39, metalness: 0.68 });
  const wax = new THREE.MeshStandardMaterial({ color: 0xf1deb5, roughness: 0.76 });
  const wick = new THREE.MeshStandardMaterial({ color: 0x271710, roughness: 0.9 });
  const flameMaterial = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffad40, emissiveIntensity: 3.8 });

  const add = (geometry, material, y) => {
    const part = new THREE.Mesh(geometry, material);
    part.position.y = y;
    part.raycast = () => {};
    group.add(part);
    return part;
  };
  add(new THREE.CylinderGeometry(0.058, 0.046, 0.012, 32), brass, 0);
  add(new THREE.TorusGeometry(0.056, 0.004, 8, 32).rotateX(Math.PI / 2), brass, 0.006);
  const ring = add(new THREE.TorusGeometry(0.02, 0.004, 8, 24), brass, 0.018);
  ring.position.x = 0.062;

  const profile = [[0, 0], [0.028, 0], [0.031, 0.014], [0.027, 0.094], [0.029, 0.106], [0.023, 0.105], [0.017, 0.096], [0, 0.096]];
  add(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 32), wax, 0.006);
  for (const [angle, y, length] of [[0.7, 0.081, 0.045], [2.6, 0.092, 0.03], [4.5, 0.074, 0.055]]) {
    const drip = add(new THREE.SphereGeometry(0.0055, 10, 8), wax, y);
    drip.position.x = Math.cos(angle) * 0.026;
    drip.position.z = Math.sin(angle) * 0.026;
    drip.scale.y = length / 0.011;
  }
  add(new THREE.CylinderGeometry(0.0015, 0.002, 0.013, 8), wick, 0.108).rotation.z = 0.18;
  const shape = [[0, 0], [0.006, 0.004], [0.009, 0.012], [0.007, 0.022], [0.003, 0.034], [0, 0.04]];
  const flame = add(new THREE.LatheGeometry(shape.map(([x, y]) => new THREE.Vector2(x, y)), 20), flameMaterial, 0.113);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffedb1, toneMapped: false }));
  core.position.y = 0.01;
  core.scale.y = 1.7;
  core.raycast = () => {};
  flame.add(core);
  return { object: group, flame, flameMaterial };
}
