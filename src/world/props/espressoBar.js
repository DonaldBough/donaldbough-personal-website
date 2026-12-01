import * as THREE from 'three/webgpu';
import { materials, mesh } from '../materials.js';
import { woodPlankTexture } from '../textures.js';
import { NEON } from '../neon.js';
import { createNeonBrightness, createNeonTubeMaterial } from '../neonMaterial.js';
import { content } from '../../content.js';
import { createEspressoMachine, createCoffeeGrinder, createCoffeeAccessories } from './coffeeEquipment.js';

// A reclaimed-wood espresso bar with a butcher-block top and a brass foot rail.
// Local +z faces the customers; Arnold works on the -z side.
export function createEspressoBar() {
  const group = new THREE.Group();
  const width = 2.4;

  const reclaimed = new THREE.MeshStandardMaterial({ map: woodPlankTexture({ planks: 12, light: 26, hue: 24, seed: 41, vertical: true, repeat: [2, 1] }), roughness: 0.75 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2e1d10, roughness: 0.7 });
  const butcherBlock = new THREE.MeshStandardMaterial({ map: woodPlankTexture({ planks: 16, light: 46, hue: 32, seed: 43, repeat: [1, 1] }), roughness: 0.45 });

  // BoxGeometry face order: +x, -x, +y, -y, +z, -z.
  const cabinet = mesh(new THREE.BoxGeometry(width, 0.78, 0.8), [dark, dark, dark, dark, reclaimed, dark]);
  cabinet.position.y = 0.48;
  const toeKick = mesh(new THREE.BoxGeometry(width - 0.08, 0.1, 0.7), dark);
  toeKick.position.y = 0.05;
  const top = mesh(new THREE.BoxGeometry(width + 0.15, 0.06, 0.98), butcherBlock);
  top.position.y = 0.89;
  group.add(cabinet, toeKick, top);

  const tubeLength = width - 0.42;
  const channel = mesh(new THREE.BoxGeometry(tubeLength + 0.14, 0.035, 0.035), dark);
  channel.position.set(0, 0.825, 0.435);
  const brightness = createNeonBrightness(7, { damaged: true });
  const tubeGeometry = new THREE.CylinderGeometry(0.008, 0.008, tubeLength, 12).rotateZ(-Math.PI / 2);
  const tube = mesh(tubeGeometry, createNeonTubeMaterial(NEON.amber, tubeLength, brightness), { castShadow: false });
  tube.name = 'bar-neon-tube';
  tube.position.set(0, 0.825, 0.462);
  group.add(channel, tube);
  for (const x of [-1, 1]) {
    const socket = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.045, 12).rotateZ(-Math.PI / 2), materials.brass);
    socket.position.set(x * (tubeLength / 2 + 0.015), 0.825, 0.462);
    group.add(socket);
  }

  // Timber posts frame the front panel.
  for (const x of [-width / 2, -width / 6, width / 6, width / 2]) {
    const post = mesh(new THREE.BoxGeometry(0.09, 0.78, 0.04), materials.frameWood);
    post.position.set(x, 0.48, 0.41);
    group.add(post);
  }

  const rail = mesh(new THREE.CylinderGeometry(0.022, 0.022, width - 0.1, 16), materials.brass);
  rail.rotation.z = Math.PI / 2;
  rail.position.set(0, 0.22, 0.56);
  group.add(rail);
  for (const x of [-1, 0, 1]) {
    const bracket = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8), materials.brass);
    bracket.rotation.x = Math.PI / 2;
    bracket.position.set(x * (width / 2 - 0.15), 0.22, 0.49);
    group.add(bracket);
  }

  const grinder = createCoffeeGrinder();
  grinder.position.set(-0.32, 0.92, -0.03);
  grinder.rotation.y = Math.PI;
  const machine = createEspressoMachine();
  machine.position.set(0.32, 0.92, -0.03);
  machine.rotation.y = Math.PI;
  const accessories = createCoffeeAccessories();
  accessories.position.set(-0.15, 0.92, 0.06);
  const register = createCashRegister();
  register.position.set(-0.98, 0.92, 0.12);
  register.rotation.y = 0.25;
  const tipJar = createJar(0.06, 0.13);
  tipJar.position.set(0.98, 0.92, 0.3);
  group.add(grinder, machine, accessories, register, tipJar);

  return {
    object: group,
    interactables: [
      { object: machine, ...content.coffeeMachine },
      { object: grinder, ...content.coffeeGrinder },
      { object: register, ...content.register },
      { object: group, ...content.espressoBar },
    ],
    solid: true,
  };
}

// An old brass cash register with round typewriter keys.
function createCashRegister() {
  const group = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: 0x8a6a33, roughness: 0.35, metalness: 0.85 });
  const keyMaterial = new THREE.MeshStandardMaterial({ color: 0xf0e6d0, roughness: 0.4 });
  const base = mesh(new THREE.BoxGeometry(0.36, 0.08, 0.32), materials.frameWood);
  base.position.y = 0.04;
  const cabinet = mesh(new THREE.BoxGeometry(0.32, 0.16, 0.24), body);
  cabinet.position.set(0, 0.16, -0.03);
  const keyboard = mesh(new THREE.BoxGeometry(0.32, 0.03, 0.14), body);
  keyboard.position.set(0, 0.11, 0.1);
  keyboard.rotation.x = 0.45;
  const crest = mesh(new THREE.BoxGeometry(0.22, 0.08, 0.03), body);
  crest.position.set(0, 0.28, -0.06);
  const display = mesh(new THREE.PlaneGeometry(0.16, 0.05), new THREE.MeshStandardMaterial({ color: 0xf3ead0, roughness: 0.6 }));
  display.position.set(0, 0.28, -0.044);
  group.add(base, cabinet, keyboard, crest, display);
  const keyGeometry = new THREE.CylinderGeometry(0.011, 0.011, 0.012, 12);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 7; col++) {
      const key = mesh(keyGeometry, keyMaterial, { castShadow: false });
      key.position.set(-0.12 + col * 0.04, 0.122 + row * 0.018, 0.14 - row * 0.04);
      key.rotation.x = 0.45;
      group.add(key);
    }
  }
  const crank = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 8), body);
  crank.rotation.z = Math.PI / 2;
  crank.position.set(0.21, 0.16, 0);
  group.add(crank);
  return group;
}

// A mason jar. Exported so the back bar can line them up.
export function createJar(radius, height, fill = null) {
  const group = new THREE.Group();
  const jar = mesh(new THREE.CylinderGeometry(radius, radius, height, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xdfe9e2, roughness: 0.05, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }), { castShadow: false });
  jar.position.y = height / 2;
  const lid = mesh(new THREE.CylinderGeometry(radius * 0.85, radius * 0.85, 0.018, 20), materials.brass);
  lid.position.y = height + 0.009;
  group.add(jar, lid);
  if (fill) {
    const contents = mesh(new THREE.CylinderGeometry(radius * 0.94, radius * 0.94, height * 0.75, 16), new THREE.MeshStandardMaterial({ color: fill, roughness: 0.9 }));
    contents.position.y = height * 0.375;
    group.add(contents);
  }
  return group;
}
