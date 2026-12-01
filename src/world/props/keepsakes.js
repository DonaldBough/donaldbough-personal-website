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

export function createTrackDisplay() {
  const group = new THREE.Group();
  part(group, new THREE.BoxGeometry(0.58, 0.03, 0.22), materials.frameWood, 0, 0.015, 0);

  const iron = new THREE.MeshStandardMaterial({ color: 0x55524c, metalness: 0.72, roughness: 0.32 });
  const discusWood = new THREE.MeshStandardMaterial({ color: 0x6c3f24, roughness: 0.55 });
  const rim = new THREE.MeshStandardMaterial({ color: 0xc5c9ca, metalness: 0.68, roughness: 0.28 });

  const shot = part(group, new THREE.SphereGeometry(0.072, 24, 16), iron, -0.17, 0.102, 0.02);
  shot.scale.y = 0.96;

  const discus = new THREE.Group();
  discus.position.set(0.15, 0.13, 0.0);
  discus.rotation.x = Math.PI / 2 - 0.22;
  const center = mesh(new THREE.CylinderGeometry(0.096, 0.096, 0.025, 32), discusWood);
  const edge = mesh(new THREE.TorusGeometry(0.095, 0.011, 10, 32), rim);
  edge.rotation.x = Math.PI / 2;
  discus.add(center, edge);
  group.add(discus);

  const plaque = label(0.32, 0.052, ['SHOT PUT · DISCUS'], { background: '#3b2414', ink: '#d8b465', font: 'bold 56px Georgia' });
  plaque.position.set(0, 0.034, 0.112);
  group.add(plaque);
  return group;
}
