import * as THREE from 'three/webgpu';
import { materialColor } from 'three/tsl';
import { beveledBox } from '../beveledBox.js';
import { materials, mesh } from '../materials.js';
import { content } from '../../content.js';
import { createTrophy, label } from './keepsakes.js';

export function createAwardsDisplay() {
  const object = new THREE.Group();
  object.name = 'Trophy case';
  const housing = new THREE.MeshStandardMaterial({ color: 0x323640, metalness: 0.45, roughness: 0.53 });
  const lens = new THREE.MeshStandardMaterial({ color: 0x343228, emissive: 0xffcf9a, emissiveIntensity: 0.85 });
  const parts = [
    [[1.37, 0.52, 0.045], [0, 0.26, 0.035], housing],
    [[1.37, 0.05, 0.36], [0, 0.025, 0.18], housing],
    [[1.37, 0.05, 0.33], [0, 0.50, 0.165], housing],
    [[1.18, 0.009, 0.037], [0, 0.47, 0.208], lens],
  ];
  for (const [dimensions, position, material] of parts) {
    const panel = mesh(new THREE.BoxGeometry(...dimensions), material);
    panel.position.set(...position);
    object.add(panel);
  }
  const awards = [
    { title: 'VARSITY XC', inscription: ['CROSS COUNTRY', '5K PB · 17:30'], details: content.crossCountry },
    { title: '2ND IN STATE', inscription: ['JAVA PROGRAMMING', '2ND IN STATE'], silver: true, details: content.javaTrophy },
  ];
  const interactables = awards.map((award, i) => {
    const trophy = createTrophy(award);
    trophy.position.set(-0.53 + i * 0.65, 0.05, 0.197);
    object.add(trophy);
    return { object: trophy, ...award.details };
  });
  const light = new THREE.PointLight(0xffc89a, 0.28, 0.73, 2);
  light.position.set(0, 0.45, 0.29);
  object.add(light);
  return { object, interactables };
}

export function createRug(width, depth, occlusion) {
  const group = new THREE.Group();
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const stripes = ['#412129', '#3a2129', '#35252c', '#49272d', '#3d232a'];
  for (let y = 0; y < 512; y += 16) {
    ctx.fillStyle = stripes[(y / 16) % stripes.length];
    ctx.fillRect(0, y, 512, 16);
  }
  for (let i = 0; i < 6000; i++) {
    ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 1);
  }
  ctx.strokeStyle = '#674344';
  ctx.lineWidth = 4;
  ctx.strokeRect(9, 12, 494, 488);
  ctx.strokeStyle = '#251821';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 23, 480, 466);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const fabric = new THREE.MeshStandardNodeMaterial({ map: texture, roughness: 1 });
  fabric.aoNode = occlusion;
  fabric.colorNode = materialColor.mul(occlusion.mul(0.64).add(0.36));
  const rug = mesh(new THREE.PlaneGeometry(width, depth), fabric, { castShadow: false });
  rug.rotation.x = -Math.PI / 2;
  rug.position.y = 0.004;
  group.add(rug);
  return { object: group, interactables: [] };
}

export function createPurdueLaptop() {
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
  return { object: laptop, interactables: [{ object: laptop, ...content.purdueHackersTable }] };
}

function createPurduePennant() {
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

// A compact wall arrangement with frames facing local +z.
export function createPurdueWall() {
  const group = new THREE.Group();
  group.name = 'Purdue display';
  const interactables = [];
  const back = mesh(beveledBox([1.50, 1.09, 0.045], 0.008), materials.paintedMetal);
  back.position.z = -0.024;
  group.add(back);

  const pennant = createPurduePennant().object;
  pennant.position.set(-0.55, 0.34, 0.012);
  pennant.scale.setScalar(0.86);
  group.add(pennant);
  interactables.push({ object: pennant, ...content.purdue });

  const degree = createDocumentFrame(0.58, 0.4, ['PURDUE UNIVERSITY', 'Bachelor of Science'], 0);
  degree.position.set(-0.38, -0.12, 0.018);
  const certificate = createDocumentFrame(0.45, 0.32, ['CERTIFICATE', 'Entrepreneurship', '& Innovation'], 1);
  certificate.position.set(0.43, 0.2, 0.018);
  group.add(degree, certificate);
  interactables.push({ object: degree, ...content.purdueDegree }, { object: certificate, ...content.purdueCertificate });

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
  const frame = mesh(new THREE.BoxGeometry(width, height, 0.035), materials.gunmetal);
  frame.position.z = 0;
  const paper = label(width - 0.09, height - 0.08, lines, { background: '#eee2c5', ink: '#3b2c1a', font: `bold ${48 - seed * 5}px Georgia` });
  paper.position.z = 0.021;
  group.add(frame, paper);
  return group;
}
