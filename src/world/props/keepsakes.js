import * as THREE from 'three/webgpu';
import { materials, mesh } from '../materials.js';
import { content } from '../../content.js';

export function label(width, height, lines, { background = '#241b15', ink = '#efd59b', font = 'bold 44px Georgia' } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = Math.max(48, Math.round(512 * height / width));
  const ctx = canvas.getContext('2d');
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.fillStyle = ink;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => ctx.fillText(line, 256, canvas.height * (i + 1) / (lines.length + 1), 480));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({
    map, roughness: 0.7, transparent: !background, depthWrite: Boolean(background),
  }));
}

function part(group, geometry, material, x, y, z) {
  const object = mesh(geometry, material);
  object.position.set(x, y, z);
  group.add(object);
  return object;
}

export function createTrophy({ title, inscription, silver = false }) {
  const group = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: silver ? 0xd6d8da : 0xe2a83c, metalness: 0.51, roughness: 0.3 });
  part(group, new THREE.BoxGeometry(0.22, 0.055, 0.14), materials.frameWood, 0, 0.0275, 0);
  part(group, new THREE.CylinderGeometry(0.024, 0.047, 0.072, 16), metal, 0, 0.09, 0);
  const cup = [[0, 0], [0.03, 0], [0.052, 0.027], [0.068, 0.082], [0.071, 0.086], [0.062, 0.086], [0.046, 0.033], [0, 0.018]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  part(group, new THREE.LatheGeometry(cup, 24), metal, 0, 0.124, 0);
  for (const x of [-0.068, 0.068]) {
    const handle = part(group, new THREE.TorusGeometry(0.03, 0.005, 8, 20), metal, x, 0.171, 0);
    handle.scale.x = 0.7;
  }
  const plaque = label(0.2, 0.047, [title], { font: 'bold 54px Georgia' });
  plaque.position.set(0, 0.026, 0.071);
  const card = label(0.32, 0.105, inscription, { background: '#eee0bc', ink: '#392712', font: 'bold 49px Georgia' });
  card.position.set(0.28, 0.06, 0.058);
  group.add(plaque, card);
  return group;
}

export function createHealthTechDisplay() {
  const group = new THREE.Group();
  part(group, new THREE.BoxGeometry(0.82, 0.026, 0.29), materials.frameWood, 0, 0.013, 0);
  const pump = new THREE.Group();
  pump.position.set(-0.25, 0.12, -0.01);
  pump.rotation.x = -0.18;
  part(pump, new THREE.BoxGeometry(0.165, 0.175, 0.054), materials.darkMetal, 0, 0, 0);
  const panel = label(0.133, 0.102, ['INSULIN', 'PUMP'], { background: '#263f3c', ink: '#c0e8d0', font: 'bold 65px monospace' });
  panel.position.set(0, 0.026, 0.028);
  part(pump, new THREE.BoxGeometry(0.05, 0.018, 0.003), materials.brushedSteel, 0, -0.051, 0.028);
  pump.add(panel);
  const sensor = new THREE.Group();
  sensor.position.set(-0.018, 0.091, 0.016);
  sensor.rotation.x = Math.PI * 0.36;
  const white = new THREE.MeshStandardMaterial({ color: 0xe9e8df, roughness: 0.6 });
  part(sensor, new THREE.CylinderGeometry(0.068, 0.076, 0.02, 24), white, 0, 0, 0);
  const mark = label(0.097, 0.048, ['CGM'], { background: '#e9e8df', ink: '#354440', font: 'bold 120px sans-serif' });
  mark.rotation.x = -Math.PI / 2;
  mark.position.y = 0.011;
  sensor.add(mark);
  const clear = new THREE.MeshStandardMaterial({ color: 0xd9e4df, roughness: 0.18, transparent: true, opacity: 0.5, depthWrite: false });
  const cap = new THREE.MeshStandardMaterial({ color: 0x467e74, roughness: 0.5 });
  for (const [x, z] of [[0.17, 0.025], [0.27, -0.023], [0.34, 0.04]]) {
    part(group, new THREE.CylinderGeometry(0.029, 0.033, 0.109, 20), clear, x, 0.08, z);
    part(group, new THREE.CylinderGeometry(0.023, 0.027, 0.022, 16), cap, x, 0.143, z);
    const vialLabel = label(0.056, 0.03, ['INSULIN'], { background: '#f3ecd9', ink: '#243732', font: 'bold 75px sans-serif' });
    vialLabel.position.set(x, 0.079, z + 0.034);
    group.add(vialLabel);
  }
  group.add(pump, sensor);
  return group;
}

export function createHackersDisplay() {
  const group = new THREE.Group();
  part(group, new THREE.BoxGeometry(0.56, 0.25, 0.03), materials.frameWood, 0, 0.15, -0.035);
  const plaque = label(0.52, 0.21, ['> PURDUE HACKERS_', 'PRESIDENT / 2017'], {
    background: '#151e1b', ink: '#b9deac', font: 'bold 43px monospace',
  });
  plaque.position.set(0, 0.15, -0.019);
  part(group, new THREE.BoxGeometry(0.42, 0.032, 0.16), materials.frameWood, 0, 0.016, -0.02);
  group.add(plaque);
  return group;
}

export function createWeightPlates() {
  const group = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: 0x292d2c, metalness: 0.35, roughness: 0.86 });
  for (const [x, z, radius, weight] of [[-0.17, 0, 0.22, '45 LB'], [0.12, 0.08, 0.17, '25 LB'], [0.29, 0.14, 0.11, '10 LB']]) {
    const plate = new THREE.Group();
    plate.rotation.x = -0.18;
    plate.position.set(x, radius * Math.cos(plate.rotation.x) + 0.005, z);
    const ring = new THREE.Shape();
    ring.absarc(0, 0, radius, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.026, 0, Math.PI * 2, true);
    ring.holes.push(hole);
    part(plate, new THREE.ExtrudeGeometry(ring, { depth: 0.033, bevelEnabled: false, curveSegments: 24 }), iron, 0, 0, -0.0165);
    part(plate, new THREE.TorusGeometry(radius - 0.009, 0.008, 8, 40), iron, 0, 0, 0.017);
    const badge = label(radius * 1.12, radius * 0.35, [weight], { background: null, ink: '#b7b2a2', font: 'bold 89px sans-serif' });
    badge.position.set(0, radius * 0.48, 0.026);
    plate.add(badge);
    group.add(plate);
  }
  return { object: group, interactables: [{ object: group, ...content.weightPlates }], solid: true };
}
