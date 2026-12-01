import * as THREE from 'three/webgpu';
import { materials, mesh } from '../materials.js';
import { paintedSignTexture, woodPlankTexture } from '../textures.js';
import { NEON } from '../neon.js';
import { createNeonBrightness, createNeonTubeMaterial } from '../neonMaterial.js';
import { content } from '../../content.js';
import { createEspressoMachine, createCoffeeGrinder, createCoffeeAccessories } from './coffeeEquipment.js';
import { label } from './keepsakes.js';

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
  register.position.set(-0.99, 0.92, 0.08);
  register.rotation.y = 0.1;
  const affogato = createAffogato();
  affogato.position.set(-0.68, 0.92, 0.27);
  affogato.scale.setScalar(1.18);
  const tipJar = createJar(0.06, 0.13);
  tipJar.position.set(0.98, 0.92, 0.3);
  group.add(grinder, machine, accessories, register, affogato, tipJar);

  return {
    object: group,
    interactables: [
      { object: machine, ...content.coffeeMachine },
      { object: grinder, ...content.coffeeGrinder },
      { object: register, ...content.cashRegister },
      { object: affogato, ...content.affogato },
      { object: group, ...content.espressoBar },
    ],
    solid: true,
  };
}

function createCashRegister() {
  const group = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ color: 0xd0a34a, metalness: 0.68, roughness: 0.32 });
  const darkBrass = new THREE.MeshStandardMaterial({ color: 0x5f3f1d, metalness: 0.65, roughness: 0.43 });
  const ivory = new THREE.MeshStandardMaterial({ color: 0xf0e5c9, roughness: 0.62 });

  const profile = new THREE.Shape();
  profile.moveTo(-0.16, 0);
  profile.lineTo(0.16, 0);
  profile.lineTo(0.16, 0.2);
  profile.quadraticCurveTo(0.16, 0.31, 0.07, 0.32);
  profile.lineTo(-0.07, 0.32);
  profile.quadraticCurveTo(-0.16, 0.31, -0.16, 0.2);
  profile.lineTo(-0.16, 0);
  const bodyGeometry = new THREE.ExtrudeGeometry(profile, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
  bodyGeometry.translate(0, 0.04, -0.11);
  const body = mesh(bodyGeometry, brass);
  group.add(body);

  const drawer = mesh(new THREE.BoxGeometry(0.29, 0.09, 0.018), darkBrass);
  drawer.position.set(0, 0.095, 0.122);
  const plaque = label(0.18, 0.052, ['HOMETOWN', 'HIRING'], { background: '#3b2414', ink: '#d8b465', font: 'bold 64px Georgia' });
  plaque.position.set(0, 0.096, 0.132);
  const display = label(0.12, 0.052, ['37.50'], { background: '#221709', ink: '#f0d48a', font: 'bold 90px monospace' });
  display.position.set(0, 0.306, 0.116);
  group.add(drawer, plaque, display);

  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const key = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 12), ivory);
      key.rotation.x = Math.PI / 2;
      key.position.set(-0.072 + col * 0.048, 0.17 + row * 0.033, 0.124 + row * 0.004);
      group.add(key);
    }
  }

  const crank = new THREE.Group();
  crank.position.set(0.18, 0.19, 0.01);
  const axle = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.055, 12), darkBrass);
  axle.rotation.z = Math.PI / 2;
  const arm = mesh(new THREE.BoxGeometry(0.012, 0.13, 0.012), darkBrass);
  arm.position.set(0.028, -0.03, 0);
  arm.rotation.z = -0.45;
  const knob = mesh(new THREE.SphereGeometry(0.022, 12, 8), ivory);
  knob.position.set(0.052, -0.09, 0);
  crank.add(axle, arm, knob);
  group.add(crank);

  const receipt = mesh(new THREE.BoxGeometry(0.075, 0.16, 0.006), ivory, { castShadow: false });
  receipt.position.set(-0.055, 0.38, -0.015);
  receipt.rotation.x = -0.16;
  group.add(receipt);
  return group;
}

function createAffogato() {
  const group = new THREE.Group();
  const glassMaterial = new THREE.MeshStandardMaterial({ color: 0xd8eef2, roughness: 0.04, transparent: true, opacity: 0.32, depthWrite: false });
  const blueIceCream = new THREE.MeshStandardMaterial({ color: 0x4c9fc2, roughness: 0.78 });
  const espresso = new THREE.MeshStandardMaterial({ color: 0x2b1308, roughness: 0.3 });
  const cookie = new THREE.MeshStandardMaterial({ color: 0x2b1a10, roughness: 0.9 });

  const bowl = mesh(new THREE.CylinderGeometry(0.072, 0.052, 0.085, 24, 1, true), glassMaterial, { castShadow: false });
  bowl.position.y = 0.105;
  const stem = mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.055, 16), glassMaterial, { castShadow: false });
  stem.position.y = 0.045;
  const foot = mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.01, 24), glassMaterial, { castShadow: false });
  foot.position.y = 0.01;
  const scoop = mesh(new THREE.SphereGeometry(0.057, 20, 14), blueIceCream);
  scoop.position.y = 0.13;
  scoop.scale.y = 0.78;
  const pour = mesh(new THREE.SphereGeometry(0.045, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), espresso);
  pour.position.set(0.008, 0.155, 0.004);
  pour.scale.set(0.82, 0.28, 0.82);
  group.add(bowl, stem, foot, scoop, pour);
  for (const [x, z, s] of [[-0.02, 0.015, 0.012], [0.025, -0.012, 0.01], [0.002, 0.03, 0.008]]) {
    const chunk = mesh(new THREE.BoxGeometry(s, s * 0.55, s), cookie);
    chunk.position.set(x, 0.185, z);
    chunk.rotation.set(0.4, x * 12, 0.2);
    group.add(chunk);
  }
  return group;
}

// A small vintage sign and handwritten dessert card for the brick wall behind the bar.
export function createLibbysSign() {
  const group = new THREE.Group();
  const frame = mesh(new THREE.BoxGeometry(0.9, 0.62, 0.035), materials.frameWood);
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(0.82, 0.54),
    new THREE.MeshStandardMaterial({
      map: paintedSignTexture([
        { text: "LIBBY'S", size: 118, y: 120 },
        { text: 'HOMEMADE ICE CREAM', size: 45, y: 205, font: 'Georgia, serif' },
        { text: 'affogato', size: 68, y: 310, font: 'Georgia, serif' },
        { text: 'Cookie Monster · all year', size: 39, y: 385, font: 'Georgia, serif' },
      ], { width: 768, height: 512, background: '#ead9b8', ink: '#315d75', seed: 18 }),
      roughness: 0.82,
    }),
  );
  board.position.z = 0.019;
  group.add(frame, board);
  return { object: group, interactables: [{ object: group, ...content.libbysSign }] };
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
