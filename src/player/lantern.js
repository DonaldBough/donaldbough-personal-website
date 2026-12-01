import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';

const INTENSITY = 2.2;
const LANTERN_COLOR = new THREE.Color(0xff9a3c);

// A brass hurricane lantern held low in the right hand: a warm, flickering point light
// that replaces the old flashlight while keeping the survival-horror first-person feel.
export function createLantern(camera) {
  const holder = new THREE.Group();
  holder.name = 'held-lantern';
  holder.position.z = -0.42;
  camera.add(holder);

  const { object, flameMaterial, flameOffset } = createLanternModel();
  holder.add(object);

  const light = new THREE.PointLight(LANTERN_COLOR, INTENSITY, 7, 1.6);
  light.position.copy(flameOffset);
  holder.add(light);

  const volume = {
    position: uniform(new THREE.Vector3()),
    color: uniform(LANTERN_COLOR.clone()),
    intensity: uniform(1),
  };
  let on = true;

  function toggle() {
    on = !on;
    object.visible = on;
  }

  function update(dt, elapsed) {
    const halfHeight = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * -holder.position.z;
    holder.position.x = Math.min(0.26, halfHeight * camera.aspect - 0.06);
    holder.position.y = -halfHeight + 0.065;

    // Layered sines make a candle-like flicker without per-frame randomness.
    const flicker = 0.86 + Math.sin(elapsed * 9.1) * 0.05 + Math.sin(elapsed * 23.7) * 0.04 + Math.sin(elapsed * 3.3) * 0.05;
    const level = on ? flicker : 0;
    light.intensity = INTENSITY * level;
    flameMaterial.emissiveIntensity = 5 * level;
    volume.intensity.value = level;

    // A gentle swing so it feels carried rather than bolted to the camera.
    holder.rotation.z = Math.sin(elapsed * 1.4) * 0.04;
    holder.rotation.x = Math.sin(elapsed * 2.2) * 0.03;
    holder.updateMatrixWorld(true);
    light.getWorldPosition(volume.position.value);
  }

  return { toggle, update, volume };
}

function createLanternModel() {
  const group = new THREE.Group();
  group.scale.setScalar(0.4);
  const brass = new THREE.MeshStandardMaterial({ color: 0xb8893f, roughness: 0.35, metalness: 0.9 });
  const darkBrass = new THREE.MeshStandardMaterial({ color: 0x5a3f1c, roughness: 0.5, metalness: 0.8 });
  const glass = new THREE.MeshStandardMaterial({ color: 0xfff1d6, roughness: 0.05, transparent: true, opacity: 0.2, depthWrite: false });
  const flameMaterial = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffa040, emissiveIntensity: 5 });

  const add = (geometry, material, y) => {
    const part = new THREE.Mesh(geometry, material);
    part.position.y = y;
    part.castShadow = false;
    part.raycast = () => {};
    group.add(part);
    return part;
  };
  add(new THREE.CylinderGeometry(0.07, 0.08, 0.05, 20), brass, 0);
  add(new THREE.CylinderGeometry(0.05, 0.07, 0.03, 20), darkBrass, 0.04);
  const globe = add(new THREE.SphereGeometry(0.065, 20, 14), glass, 0.12);
  globe.scale.y = 1.35;
  add(new THREE.ConeGeometry(0.018, 0.05, 10), flameMaterial, 0.115);
  add(new THREE.CylinderGeometry(0.035, 0.06, 0.05, 20), brass, 0.22);
  add(new THREE.CylinderGeometry(0.02, 0.035, 0.03, 16), darkBrass, 0.26);
  for (const side of [-1, 1]) {
    const rod = add(new THREE.CylinderGeometry(0.004, 0.004, 0.24, 6), darkBrass, 0.12);
    rod.position.x = side * 0.075;
  }
  const bail = add(new THREE.TorusGeometry(0.075, 0.004, 6, 24, Math.PI), darkBrass, 0.27);
  bail.rotation.y = Math.PI / 2;

  return { object: group, flameMaterial, flameOffset: new THREE.Vector3(0, 0.07, 0) };
}
