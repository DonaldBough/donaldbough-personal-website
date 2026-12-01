import * as THREE from 'three/webgpu';
import { materials, mesh } from '../materials.js';
import { woodPlankTexture } from '../textures.js';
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
  const softServe = createSoftServeStand();
  softServe.position.set(-0.99, 0.92, 0.1);
  softServe.rotation.y = 0.12;
  const tipJar = createJar(0.06, 0.13);
  tipJar.position.set(0.98, 0.92, 0.3);
  group.add(grinder, machine, accessories, softServe, tipJar);

  return {
    object: group,
    interactables: [
      { object: machine, ...content.coffeeMachine },
      { object: grinder, ...content.coffeeGrinder },
      { object: softServe, ...content.softServe },
      { object: group, ...content.espressoBar },
    ],
    solid: true,
  };
}

function createSoftServeStand() {
  const group = new THREE.Group();
  const enamel = new THREE.MeshStandardMaterial({ color: 0x8ea693, roughness: 0.39 });
  const cream = new THREE.MeshStandardMaterial({ color: 0xffeee0, roughness: 0.74 });
  const wafer = new THREE.MeshStandardMaterial({ color: 0xa86731, roughness: 0.92 });
  const cabinet = mesh(new THREE.BoxGeometry(0.32, 0.42, 0.24), enamel);
  cabinet.position.set(0, 0.21, -0.056);
  const hood = mesh(new THREE.BoxGeometry(0.33, 0.115, 0.085), enamel);
  hood.position.set(0, 0.363, 0.09);
  const badge = label(0.283, 0.076, ['SOFT SERVE'], { background: '#efe3ce', ink: '#55352b', font: 'bold 60px Georgia' });
  badge.position.set(0, 0.367, 0.133);
  const tray = mesh(new THREE.BoxGeometry(0.32, 0.027, 0.18), materials.brushedSteel);
  tray.position.set(0, 0.026, 0.133);
  const nozzle = mesh(new THREE.CylinderGeometry(0.031, 0.021, 0.034, 16), materials.brushedSteel);
  nozzle.position.set(-0.06, 0.294, 0.113);
  const lever = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.078, 12), materials.darkMetal);
  lever.rotation.x = 0.58;
  lever.position.set(-0.06, 0.31, 0.154);
  group.add(cabinet, hood, badge, tray, nozzle, lever);

  const cone = mesh(new THREE.CylinderGeometry(0.041, 0.006, 0.111, 20), wafer);
  cone.position.set(0.061, 0.095, 0.16);
  group.add(cone);
  const swirl = new THREE.CatmullRomCurve3(Array.from({ length: 55 }, (_, i) => {
    const t = i / 54;
    const angle = t * Math.PI * 5.1;
    const radius = 0.029 * (1 - t);
    return new THREE.Vector3(0.061 + Math.cos(angle) * radius, 0.15 + t * 0.092, 0.16 + Math.sin(angle) * radius);
  }));
  const scoop = mesh(new THREE.TubeGeometry(swirl, 54, 0.02, 10, false), cream);
  const tip = mesh(new THREE.SphereGeometry(0.021, 12, 8), cream);
  tip.position.copy(swirl.getPoint(1));
  tip.scale.y = 1.35;
  group.add(scoop, tip);
  for (const x of [-0.132, 0.132]) {
    const trim = mesh(new THREE.BoxGeometry(0.01, 0.2, 0.003), materials.brass);
    trim.position.set(x, 0.16, 0.066);
    group.add(trim);
  }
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
