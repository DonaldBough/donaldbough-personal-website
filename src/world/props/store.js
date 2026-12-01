import * as THREE from 'three/webgpu';
import { materials, mesh } from '../materials.js';
import { paintedSignTexture, photoPlaceholderTexture, woodPlankTexture } from '../textures.js';
import { content } from '../../content.js';
import { createJar } from './espressoBar.js';
import { createTrophy, label } from './keepsakes.js';

// General-store furnishings and wall displays.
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

export function createFloatingShelves() {
  const group = new THREE.Group();
  const interactables = [];
  const awards = [
    { title: 'VARSITY XC', inscription: ['CROSS COUNTRY', '5K PB · 17:30'], details: content.crossCountry },
    { title: '2ND IN STATE', inscription: ['JAVA PROGRAMMING', '2ND IN STATE'], silver: true, details: content.javaTrophy },
  ];
  [0, 0.45].forEach((y, level) => {
    const board = mesh(new THREE.BoxGeometry(1.0, 0.04, 0.24), materials.frameWood);
    board.position.set(0, y, 0.12);
    group.add(board);
    for (const x of [-0.35, 0.35]) {
      const bracket = mesh(new THREE.BoxGeometry(0.03, 0.12, 0.2), materials.brass);
      bracket.position.set(x, y - 0.08, 0.1);
      group.add(bracket);
    }
    const award = awards[level];
    const trophy = createTrophy(award);
    trophy.position.set(-0.23, y + 0.02, 0.12);
    group.add(trophy);
    interactables.push({ object: trophy, ...award.details });
  });
  return { object: group, interactables };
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

// A natural café worktable with Purdue memorabilia, rather than a display case.
export function createPurdueCorner() {
  const group = new THREE.Group();
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x2c1a0e, roughness: 0.52 });
  const blackCeramic = new THREE.MeshStandardMaterial({ color: 0x080808, roughness: 0.36 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xcfb991, roughness: 0.42, metalness: 0.18 });

  const top = mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.045, 36), darkWood);
  top.position.y = 0.74;
  const pedestal = mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.72, 16), materials.frameWood);
  pedestal.position.y = 0.37;
  const foot = mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.045, 28), materials.frameWood);
  foot.position.y = 0.025;
  group.add(top, pedestal, foot);

  const leftChair = createBarrelChair();
  leftChair.position.set(-0.68, 0, 0.03);
  leftChair.rotation.y = Math.PI / 2;
  const rightChair = createBarrelChair();
  rightChair.position.set(0.68, 0, -0.02);
  rightChair.rotation.y = -Math.PI / 2;
  group.add(leftChair, rightChair);

  const laptop = createLaptop();
  laptop.position.set(-0.08, 0.765, -0.03);
  laptop.rotation.y = -0.18;
  group.add(laptop);

  const mug = new THREE.Group();
  const cup = mesh(new THREE.CylinderGeometry(0.038, 0.034, 0.082, 22), blackCeramic);
  cup.position.y = 0.041;
  const handle = mesh(new THREE.TorusGeometry(0.028, 0.006, 8, 18), blackCeramic);
  handle.position.set(0.04, 0.043, 0);
  handle.rotation.y = Math.PI / 2;
  const mugMark = label(0.056, 0.026, ['PURDUE'], { background: null, ink: '#cfb991', font: 'bold 82px Georgia' });
  mugMark.position.set(0, 0.044, 0.039);
  mug.add(cup, handle, mugMark);
  mug.position.set(0.22, 0.765, 0.11);
  mug.rotation.y = -0.35;
  group.add(mug);

  const notebook = mesh(new THREE.BoxGeometry(0.19, 0.012, 0.14), new THREE.MeshStandardMaterial({ color: 0xe9dec3, roughness: 0.86 }));
  notebook.position.set(0.1, 0.768, -0.18);
  notebook.rotation.y = 0.28;
  group.add(notebook);

  const loader = new THREE.TextureLoader();
  const hackersTexture = loader.load('assets/brand/purdue-hackers-block-h.png');
  hackersTexture.colorSpace = THREE.SRGBColorSpace;
  const sticker = new THREE.Mesh(new THREE.PlaneGeometry(0.055, 0.055), new THREE.MeshStandardMaterial({ map: hackersTexture, roughness: 0.55 }));
  sticker.position.set(0.075, 0.776, -0.17);
  sticker.rotation.set(-Math.PI / 2, 0, 0.28);
  group.add(sticker);
  const goldSticker = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.003, 20), gold, { castShadow: false });
  goldSticker.position.set(0.15, 0.777, -0.2);
  group.add(goldSticker);

  return {
    object: group,
    interactables: [
      { object: laptop, ...content.purdueHackersTable },
      { object: mug, ...content.purdueMug },
      { object: group, ...content.purdueCafe },
    ],
    solid: true,
  };
}

function createBarrelChair() {
  const chair = new THREE.Group();
  const staves = new THREE.MeshStandardMaterial({ map: woodPlankTexture({ planks: 10, light: 31, hue: 24, seed: 74, vertical: true, repeat: [1.4, 0.7] }), roughness: 0.72 });
  const cushionMaterial = new THREE.MeshStandardMaterial({ color: 0x5b2419, roughness: 0.86 });
  const barrel = mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.48, 28), staves);
  barrel.position.y = 0.25;
  const seat = mesh(new THREE.CylinderGeometry(0.255, 0.265, 0.07, 28), cushionMaterial);
  seat.position.y = 0.51;
  chair.add(barrel, seat);
  for (const y of [0.08, 0.43]) {
    const hoop = mesh(new THREE.TorusGeometry(0.282, 0.009, 6, 32), materials.darkMetal);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = y;
    chair.add(hoop);
  }
  return chair;
}

function createLaptop() {
  const laptop = new THREE.Group();
  const aluminum = new THREE.MeshStandardMaterial({ color: 0x34383b, metalness: 0.55, roughness: 0.35 });
  const base = mesh(new THREE.BoxGeometry(0.34, 0.018, 0.23), aluminum);
  base.position.y = 0.009;
  const screenBack = mesh(new THREE.BoxGeometry(0.34, 0.22, 0.012), aluminum);
  screenBack.position.set(0, 0.12, -0.105);
  screenBack.rotation.x = -0.18;
  const screen = label(0.29, 0.16, ['PURDUE HACKERS', '> ship something'], { background: '#101512', ink: '#f4d94f', font: 'bold 64px monospace' });
  screen.material.emissive = new THREE.Color(0x1c2208);
  screen.material.emissiveIntensity = 0.7;
  screen.position.set(0, 0.122, -0.091);
  screen.rotation.x = -0.18;
  laptop.add(base, screenBack, screen);
  return laptop;
}

export function createPurduePennant() {
  const flag = new THREE.Shape();
  flag.moveTo(0, -0.15);
  flag.lineTo(0.78, 0);
  flag.lineTo(0, 0.15);
  flag.closePath();
  const pennant = mesh(new THREE.ShapeGeometry(flag), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 1 }));
  const seam = mesh(new THREE.BoxGeometry(0.022, 0.3, 0.007), new THREE.MeshStandardMaterial({ color: 0xcfb991, roughness: 0.8 }));
  seam.position.z = 0.004;
  const wordmark = label(0.43, 0.105, ['BOILER UP'], { background: null, ink: '#cfb991', font: 'bold 80px Georgia' });
  wordmark.position.set(0.31, 0, 0.006);
  const pMark = label(0.09, 0.09, ['P'], { background: null, ink: '#cfb991', font: 'bold italic 130px Georgia' });
  pMark.position.set(0.64, 0, 0.006);
  const smoke = new THREE.MeshStandardMaterial({ color: 0xe8e4dc, roughness: 0.9 });
  for (const [x, y, r] of [[0.075, 0.035, 0.026], [0.105, 0.062, 0.021], [0.132, 0.03, 0.018]]) {
    const puff = mesh(new THREE.SphereGeometry(r, 10, 8), smoke, { castShadow: false });
    puff.position.set(x, y, 0.008);
    puff.scale.z = 0.2;
    pennant.add(puff);
  }
  const boiler = mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.012, 20), new THREE.MeshStandardMaterial({ color: 0x242424, roughness: 0.7 }));
  boiler.rotation.x = Math.PI / 2;
  boiler.position.set(0.095, -0.045, 0.008);
  pennant.add(seam, wordmark, pMark, boiler);
  return { object: pennant, interactables: [{ object: pennant, ...content.purdue }] };
}

// A compact wall arrangement above the Purdue café table. Frames are flush with the wall in local +z.
export function createPurdueWall() {
  const group = new THREE.Group();
  const interactables = [];

  const pennant = createPurduePennant().object;
  pennant.position.set(-0.55, 0.34, 0.012);
  pennant.scale.setScalar(0.86);
  group.add(pennant);

  const degree = createDocumentFrame(0.58, 0.4, ['PURDUE UNIVERSITY', 'Bachelor of Science'], 0);
  degree.position.set(-0.38, -0.12, 0.018);
  const certificate = createDocumentFrame(0.45, 0.32, ['CERTIFICATE', 'Entrepreneurship', '& Innovation'], 1);
  certificate.position.set(0.43, 0.2, 0.018);
  group.add(degree, certificate);
  interactables.push({ object: degree, ...content.purdueDegree }, { object: certificate, ...content.purdueCertificate });

  const photoA = createSmallPhotoFrame(photoPlaceholderTexture(8), 0.26, 0.22);
  photoA.position.set(0.28, -0.2, 0.018);
  const photoB = createSmallPhotoFrame(photoPlaceholderTexture(9), 0.23, 0.2);
  photoB.position.set(0.62, -0.16, 0.018);
  group.add(photoA, photoB);
  interactables.push({ object: photoA, ...content.purduePhotoPlaceholders });

  const loader = new THREE.TextureLoader();
  const hackersTexture = loader.load('assets/brand/purdue-hackers-block-h.png');
  hackersTexture.colorSpace = THREE.SRGBColorSpace;
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.15), new THREE.MeshStandardMaterial({ map: hackersTexture, roughness: 0.55 }));
  badge.position.set(0.1, -0.44, 0.022);
  group.add(badge);
  const president = label(0.45, 0.095, ['PURDUE HACKERS', 'PRESIDENT · 2017'], { background: '#151512', ink: '#f0cf4d', font: 'bold 55px monospace' });
  president.position.set(0.42, -0.44, 0.02);
  group.add(president);
  interactables.push({ object: president, ...content.purdueHackers });

  return { object: group, interactables };
}

function createDocumentFrame(width, height, lines, seed) {
  const group = new THREE.Group();
  const frame = mesh(new THREE.BoxGeometry(width, height, 0.035), materials.frameWood);
  frame.position.z = 0;
  const paper = label(width - 0.09, height - 0.08, lines, { background: '#eee2c5', ink: '#3b2c1a', font: `bold ${48 - seed * 5}px Georgia` });
  paper.position.z = 0.021;
  group.add(frame, paper);
  return group;
}

function createSmallPhotoFrame(texture, width, height) {
  const group = new THREE.Group();
  const frame = mesh(new THREE.BoxGeometry(width, height, 0.03), materials.frameWood);
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.045, height - 0.045), new THREE.MeshStandardMaterial({ color: 0xefe4cc, roughness: 0.88 }));
  mat.position.z = 0.017;
  const photo = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.075, height - 0.075), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.55 }));
  photo.position.z = 0.019;
  group.add(frame, mat, photo);
  return group;
}
