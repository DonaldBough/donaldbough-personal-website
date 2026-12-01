import * as THREE from 'three/webgpu';
import { materials, mesh } from '../materials.js';
import { woodPlankTexture } from '../textures.js';
import { content } from '../../content.js';
import { label } from './keepsakes.js';

function corkTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#9b6841';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < 8000; i++) {
    const light = Math.random() > 0.5;
    ctx.fillStyle = light ? 'rgba(230,177,119,0.12)' : 'rgba(63,34,17,0.12)';
    ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function paper(width, height, lines, { ink = '#3d3022', background = '#eee4cd', font = 'bold 42px Georgia' } = {}) {
  return label(width, height, lines, { background, ink, font });
}

function pushpin(x, y, color = 0xa63225) {
  const pin = mesh(new THREE.SphereGeometry(0.012, 10, 8), new THREE.MeshStandardMaterial({ color, roughness: 0.32 }), { castShadow: false });
  pin.position.set(x, y, 0.052);
  pin.scale.z = 0.45;
  return pin;
}

// A wood-framed cork board with static representative small-town job and community postings.
// Local +z faces into the room.
export function createBulletinBoard() {
  const group = new THREE.Group();
  const width = 1.34;
  const height = 1.02;
  const frameMaterial = new THREE.MeshStandardMaterial({ map: woodPlankTexture({ planks: 5, light: 28, hue: 25, seed: 92, repeat: [1.4, 0.5] }), roughness: 0.68 });

  const backing = mesh(new THREE.BoxGeometry(width, height, 0.045), new THREE.MeshStandardMaterial({ color: 0x4d2c18, roughness: 0.8 }));
  const cork = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.11, height - 0.11), new THREE.MeshStandardMaterial({ map: corkTexture(), roughness: 0.96 }));
  cork.position.z = 0.026;
  group.add(backing, cork);

  for (const [w, h, x, y] of [
    [width + 0.06, 0.07, 0, height / 2 + 0.02],
    [width + 0.06, 0.07, 0, -height / 2 - 0.02],
    [0.07, height + 0.06, -width / 2 - 0.02, 0],
    [0.07, height + 0.06, width / 2 + 0.02, 0],
  ]) {
    const rail = mesh(new THREE.BoxGeometry(w, h, 0.06), frameMaterial);
    rail.position.set(x, y, 0.018);
    group.add(rail);
  }

  const header = paper(0.72, 0.15, ['HOMETOWN HIRING', 'community jobs board'], {
    background: '#2f4a35', ink: '#f3e6c4', font: 'bold 58px Georgia',
  });
  header.position.set(-0.17, 0.39, 0.045);
  group.add(header, pushpin(-0.49, 0.44), pushpin(0.15, 0.44));

  const postings = [
    { x: -0.46, y: 0.12, r: -0.05, lines: ['JASPER ENGINES', 'CDL Driver', 'Dubois County'] },
    { x: -0.05, y: 0.12, r: 0.04, lines: ['KIMBALL', 'CNC Operator', 'Jasper'] },
    { x: 0.36, y: 0.13, r: -0.03, lines: ['MEMORIAL HOSP.', 'RN · Night Shift', 'Dubois County'] },
    { x: -0.43, y: -0.19, r: 0.035, lines: ['GM BEDFORD', 'Production', 'Lawrence County'] },
    { x: -0.02, y: -0.18, r: -0.025, lines: ['OFS', 'Cabinet Builder', 'Huntingburg'] },
    { x: 0.39, y: -0.17, r: 0.05, lines: ['MASTERBRAND', 'Maintenance', 'Jasper'] },
  ];
  for (const [i, posting] of postings.entries()) {
    const card = paper(0.31, 0.22, posting.lines, { font: 'bold 42px Georgia' });
    card.position.set(posting.x, posting.y, 0.047 + i * 0.0005);
    card.rotation.z = posting.r;
    group.add(card, pushpin(posting.x, posting.y + 0.085, i % 2 ? 0x304d7a : 0xa63225));
  }

  const noticeA = paper(0.23, 0.14, ['FARMERS MARKET', 'Sat · 8–Noon'], { background: '#e8d7a8', font: 'bold 44px Georgia' });
  noticeA.position.set(-0.48, -0.39, 0.049);
  noticeA.rotation.z = -0.08;
  const noticeB = paper(0.25, 0.14, ['LOCAL EMPLOYERS', 'post openings here'], { background: '#dfd2bd', font: 'bold 38px Georgia' });
  noticeB.position.set(0.05, -0.39, 0.049);
  noticeB.rotation.z = 0.06;
  group.add(noticeA, noticeB, pushpin(-0.48, -0.34, 0x3d6d46), pushpin(0.05, -0.34, 0xa63225));

  const cardMaterial = new THREE.MeshStandardMaterial({ color: 0xf2ead8, roughness: 0.88 });
  for (const [x, r] of [[0.38, -0.11], [0.5, 0.09]]) {
    const card = mesh(new THREE.BoxGeometry(0.13, 0.075, 0.006), cardMaterial, { castShadow: false });
    card.position.set(x, -0.39, 0.047);
    card.rotation.z = r;
    group.add(card, pushpin(x, -0.365, 0x304d7a));
  }

  return { object: group, interactables: [{ object: group, ...content.communityBoard }] };
}

// A small bench and gym bag near the door: a lived-in lifting reference without becoming a gym display.
export function createEntranceBench() {
  const group = new THREE.Group();
  const benchWood = new THREE.MeshStandardMaterial({ map: woodPlankTexture({ planks: 4, light: 32, hue: 26, seed: 96, repeat: [1.8, 0.4] }), roughness: 0.62 });
  const canvasMaterial = new THREE.MeshStandardMaterial({ color: 0x5b5442, roughness: 0.95 });
  const darkCanvas = new THREE.MeshStandardMaterial({ color: 0x342f25, roughness: 0.92 });

  const top = mesh(new THREE.BoxGeometry(1.22, 0.075, 0.36), benchWood);
  top.position.y = 0.43;
  group.add(top);
  for (const x of [-0.5, 0.5]) {
    const leg = mesh(new THREE.BoxGeometry(0.075, 0.42, 0.3), materials.frameWood);
    leg.position.set(x, 0.21, 0);
    group.add(leg);
  }
  const stretcher = mesh(new THREE.BoxGeometry(1.0, 0.055, 0.055), materials.frameWood);
  stretcher.position.y = 0.21;
  group.add(stretcher);

  const duffel = new THREE.Group();
  const body = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.52, 22), canvasMaterial);
  body.rotation.z = Math.PI / 2;
  body.scale.z = 0.78;
  const leftCap = mesh(new THREE.SphereGeometry(0.13, 18, 10), canvasMaterial);
  leftCap.position.x = -0.26;
  leftCap.scale.set(0.45, 1, 0.78);
  const rightCap = leftCap.clone();
  rightCap.position.x = 0.26;
  duffel.add(body, leftCap, rightCap);
  for (const z of [-0.045, 0.045]) {
    const handle = mesh(new THREE.TorusGeometry(0.105, 0.009, 8, 20, Math.PI), darkCanvas);
    handle.position.set(0, 0.055, z);
    duffel.add(handle);
  }
  const grip = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.15, 10), darkCanvas);
  grip.rotation.z = Math.PI / 2;
  grip.position.y = 0.15;
  duffel.add(grip);
  duffel.position.set(-0.22, 0.56, 0.01);
  duffel.rotation.y = -0.18;
  group.add(duffel);

  const bottleMaterial = new THREE.MeshStandardMaterial({ color: 0x496f82, metalness: 0.35, roughness: 0.28 });
  const bottle = mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.19, 18), bottleMaterial);
  bottle.position.set(0.42, 0.565, 0.06);
  const bottleCap = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.025, 16), materials.darkMetal);
  bottleCap.position.set(0.42, 0.67, 0.06);
  group.add(bottle, bottleCap);

  const towelMaterial = new THREE.MeshStandardMaterial({ color: 0xd8d1c0, roughness: 0.98 });
  const towel = mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.32, 20), towelMaterial);
  towel.rotation.z = Math.PI / 2;
  towel.position.set(0.16, 0.075, 0.02);
  group.add(towel);
  for (const x of [0.02, 0.3]) {
    const end = mesh(new THREE.TorusGeometry(0.042, 0.006, 8, 20), new THREE.MeshStandardMaterial({ color: 0xb9b09e, roughness: 1 }));
    end.position.set(x, 0.075, 0.02);
    end.rotation.y = Math.PI / 2;
    group.add(end);
  }

  return { object: group, interactables: [], solid: true };
}
