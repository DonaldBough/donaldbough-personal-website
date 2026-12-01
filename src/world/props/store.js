import * as THREE from 'three/webgpu';
import { materials, mesh } from '../materials.js';
import { paintedSignTexture, woodPlankTexture } from '../textures.js';
import { content } from '../../content.js';
import { createJar } from './espressoBar.js';

// General-store furnishings: the back bar, a chalkboard menu, stools, a cafe table, a rug and dry goods.
// Each returns the usual prop shape { object, interactables, solid? }.

const wood = () => new THREE.MeshStandardMaterial({ map: woodPlankTexture({ planks: 4, light: 32, hue: 26, seed: 61, repeat: [1, 0.4] }), roughness: 0.65 });

// A low counter against the brick with jars of beans, bags of coffee and stacked cups.
export function createBackBar() {
  const group = new THREE.Group();
  const cabinet = mesh(new THREE.BoxGeometry(3.4, 0.86, 0.55), wood());
  cabinet.position.y = 0.43;
  const top = mesh(new THREE.BoxGeometry(3.5, 0.05, 0.6), materials.frameWood);
  top.position.y = 0.885;
  group.add(cabinet, top);

  const fills = [0x3b2414, 0x5a3a1c, 0x2a180c, 0x6b8f3a, 0x8a5a2a];
  [-1.5, -1.3, -1.1, 1.1, 1.3, 1.5].forEach((x, i) => {
    const jar = createJar(0.07, 0.2 + (i % 2) * 0.05, fills[i % fills.length]);
    jar.position.set(x, 0.91, 0.02);
    group.add(jar);
  });
  const kraft = new THREE.MeshStandardMaterial({ color: 0xa47b4f, roughness: 0.95 });
  [-0.6, -0.35, 0.4, 0.65].forEach((x, i) => {
    const bag = mesh(new THREE.BoxGeometry(0.14, 0.24, 0.08), kraft);
    bag.position.set(x, 1.03, 0.05);
    bag.rotation.y = (i - 1.5) * 0.12;
    group.add(bag);
  });
  const ceramic = new THREE.MeshStandardMaterial({ color: 0xf0ede5, roughness: 0.5 });
  for (let i = 0; i < 4; i++) {
    const cup = mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.055, 20), ceramic);
    cup.position.set(0, 0.94 + i * 0.05, 0.05);
    group.add(cup);
  }
  return { object: group, interactables: [{ object: group, ...content.backBar }], solid: true };
}

export function createChalkboard() {
  const group = new THREE.Group();
  const frame = mesh(new THREE.BoxGeometry(1.1, 0.85, 0.04), materials.frameWood);
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0, 0.75),
    new THREE.MeshStandardMaterial({ roughness: 0.95 }),
  );
  board.position.z = 0.021;
  group.add(frame, board);
  const draw = () => {
    board.material.map = paintedSignTexture([
      { text: 'Menu', size: 120, y: 105 },
      { text: 'Latte', size: 72, y: 240, font: 'Georgia, serif' },
      { text: 'Matcha', size: 72, y: 330, font: 'Georgia, serif' },
      { text: 'Chai', size: 72, y: 420, font: 'Georgia, serif' },
    ], { width: 768, height: 576, background: '#26302a', ink: '#ece8dc', seed: 9 });
    board.material.needsUpdate = true;
  };
  const ready = document.fonts.load('100px "Yellowtail"').then(draw).catch(draw);
  return { object: group, interactables: [{ object: group, ...content.chalkboard }], ready };
}

// Floating shelves with plants and jars.
export function createFloatingShelves() {
  const group = new THREE.Group();
  const pot = new THREE.MeshStandardMaterial({ color: 0xb5643a, roughness: 0.85 });
  const leaf = new THREE.MeshStandardMaterial({ color: 0x4f7a3a, roughness: 0.8, flatShading: true });
  [0, 0.45].forEach((y, level) => {
    const board = mesh(new THREE.BoxGeometry(1.0, 0.04, 0.24), materials.frameWood);
    board.position.set(0, y, 0.12);
    group.add(board);
    for (const x of [-0.35, 0.35]) {
      const bracket = mesh(new THREE.BoxGeometry(0.03, 0.12, 0.2), materials.brass);
      bracket.position.set(x, y - 0.08, 0.1);
      group.add(bracket);
    }
    const plantX = level ? 0.3 : -0.3;
    const planter = mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.12, 16), pot);
    planter.position.set(plantX, y + 0.08, 0.12);
    const foliage = mesh(new THREE.IcosahedronGeometry(0.11, 0), leaf);
    foliage.position.set(plantX, y + 0.2, 0.12);
    foliage.scale.y = 0.8;
    group.add(planter, foliage);
    const jar = createJar(0.05, 0.14, level ? 0x6b8f3a : 0x3b2414);
    jar.position.set(level ? -0.2 : 0.15, y + 0.02, 0.12);
    group.add(jar);
  });
  return { object: group, interactables: [] };
}

// Three bar stools along the customer side. Not solid so they never trap the player.
export function createStools() {
  const group = new THREE.Group();
  const seatMaterial = new THREE.MeshStandardMaterial({ color: 0x6a2c1a, roughness: 0.6 });
  for (const x of [-0.8, 0.3, 1.4]) {
    const stool = new THREE.Group();
    stool.position.x = x;
    const seat = mesh(new THREE.CylinderGeometry(0.18, 0.17, 0.06, 24), seatMaterial);
    seat.position.y = 0.72;
    const ring = mesh(new THREE.TorusGeometry(0.16, 0.012, 8, 24), materials.brass);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.28;
    stool.add(seat, ring);
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.72, 8), materials.frameWood);
      leg.position.set(Math.cos(angle) * 0.13, 0.36, Math.sin(angle) * 0.13);
      leg.rotation.set(Math.sin(angle) * 0.12, 0, -Math.cos(angle) * 0.12);
      stool.add(leg);
    }
    group.add(stool);
  }
  return { object: group, interactables: [] };
}

// A small round table and two chairs by the window.
export function createCafeTable() {
  const group = new THREE.Group();
  const top = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 32), wood());
  top.position.y = 0.74;
  const pedestal = mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.72, 12), materials.frameWood);
  pedestal.position.y = 0.36;
  const foot = mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.04, 24), materials.frameWood);
  foot.position.y = 0.02;
  group.add(top, pedestal, foot);
  for (const side of [-1, 1]) {
    const chair = createChair();
    chair.position.set(side * 0.65, 0, 0);
    chair.rotation.y = side * Math.PI / 2;
    group.add(chair);
  }
  const ceramic = new THREE.MeshStandardMaterial({ color: 0xf0ede5, roughness: 0.5 });
  const mug = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.09, 16), ceramic);
  mug.position.set(0.1, 0.805, 0.05);
  group.add(mug);
  return { object: group, interactables: [{ object: group, ...content.cafeTable }], solid: true };
}

function createChair() {
  const chair = new THREE.Group();
  const seat = mesh(new THREE.BoxGeometry(0.42, 0.04, 0.42), materials.frameWood);
  seat.position.y = 0.45;
  chair.add(seat);
  for (const x of [-0.18, 0.18]) {
    for (const z of [-0.18, 0.18]) {
      const leg = mesh(new THREE.BoxGeometry(0.035, 0.45, 0.035), materials.frameWood);
      leg.position.set(x, 0.225, z);
      chair.add(leg);
    }
    const post = mesh(new THREE.BoxGeometry(0.035, 0.5, 0.035), materials.frameWood);
    post.position.set(x, 0.72, 0.19);
    chair.add(post);
  }
  for (const y of [0.65, 0.8, 0.95]) {
    const slat = mesh(new THREE.BoxGeometry(0.4, 0.05, 0.02), materials.frameWood);
    slat.position.set(0, y, 0.19);
    chair.add(slat);
  }
  return chair;
}

// A woven rag rug.
export function createRug(width, depth) {
  const group = new THREE.Group();
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const stripes = ['#7a2a1e', '#e6d6b8', '#3a4a5c', '#c08a3e', '#e6d6b8'];
  for (let y = 0; y < 512; y += 16) {
    ctx.fillStyle = stripes[(y / 16) % stripes.length];
    ctx.fillRect(0, y, 512, 16);
  }
  for (let i = 0; i < 6000; i++) {
    ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 1);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const rug = mesh(new THREE.PlaneGeometry(width, depth), new THREE.MeshStandardMaterial({ map: texture, roughness: 1 }), { castShadow: false });
  rug.rotation.x = -Math.PI / 2;
  rug.position.y = 0.004;
  group.add(rug);
  return { object: group, interactables: [] };
}

// A barrel, burlap sacks of feed corn and a crate of apples.
export function createDryGoods() {
  const group = new THREE.Group();
  const staves = new THREE.MeshStandardMaterial({ map: woodPlankTexture({ planks: 10, light: 30, hue: 24, seed: 71, vertical: true, repeat: [2, 1] }), roughness: 0.8 });
  const barrel = mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.8, 24), staves);
  barrel.position.y = 0.4;
  group.add(barrel);
  for (const y of [0.12, 0.68]) {
    const hoop = mesh(new THREE.TorusGeometry(0.262, 0.012, 6, 28), materials.darkMetal);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = y;
    group.add(hoop);
  }
  const burlap = new THREE.MeshStandardMaterial({ color: 0xb59468, roughness: 1 });
  [[0.55, 0.1], [0.5, 0.6]].forEach(([x, z], i) => {
    const sack = mesh(new THREE.SphereGeometry(0.25, 16, 12), burlap);
    sack.scale.set(1, 1.3 - i * 0.2, 0.8);
    sack.position.set(x, 0.3, z);
    group.add(sack);
  });
  const crate = mesh(new THREE.BoxGeometry(0.5, 0.3, 0.38), wood());
  crate.position.set(-0.05, 0.15, 0.6);
  const apples = new THREE.MeshStandardMaterial({ color: 0x9c2018, roughness: 0.5 });
  group.add(crate);
  for (let i = 0; i < 12; i++) {
    const apple = mesh(new THREE.SphereGeometry(0.04, 10, 8), apples, { castShadow: false });
    apple.position.set(-0.25 + (i % 4) * 0.13, 0.32, 0.5 + Math.floor(i / 4) * 0.1);
    group.add(apple);
  }
  return { object: group, interactables: [{ object: group, ...content.dryGoods }], solid: true };
}
