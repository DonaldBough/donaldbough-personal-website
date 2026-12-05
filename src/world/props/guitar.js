import * as THREE from 'three/webgpu';
import { materials, mesh } from '../materials.js';
import { content } from '../../content.js';
import { label } from './keepsakes.js';

// An acoustic guitar on a stand next to a small amp. Interacting strums a chord.
export function createGuitarCorner() {
  const group = new THREE.Group();

  const guitar = createGuitar();
  guitar.position.set(0, 0.32, 0);
  guitar.rotation.x = -0.22;
  group.add(guitar, createStand());

  const amp = createAmp();
  amp.position.set(-0.63, 0, 0.02);
  amp.rotation.y = 0.10;
  group.add(amp);

  const interactables = [
    { object: guitar, ...content.guitar, onInteract: strum },
    { object: amp, ...content.amp },
  ];
  return { object: group, interactables, solid: true };
}

function createGuitar() {
  const group = new THREE.Group();

  // Half of the body outline (x >= 0), mirrored to make the full figure-eight shape.
  const half = [
    [0.12, -0.235], [0.18, -0.17], [0.19, -0.1], [0.17, -0.01], [0.125, 0.06],
    [0.13, 0.11], [0.145, 0.17], [0.12, 0.225], [0.06, 0.25],
  ];
  const outline = [
    new THREE.Vector2(0, -0.25),
    ...half.map(([x, y]) => new THREE.Vector2(x, y)),
    new THREE.Vector2(0, 0.255),
    ...half.reverse().map(([x, y]) => new THREE.Vector2(-x, y)),
  ];
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.25);
  shape.splineThru(outline.slice(1).concat([new THREE.Vector2(0, -0.25)]));

  const bodyGeometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.09, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 3, curveSegments: 48,
  });
  bodyGeometry.translate(0, 0, -0.045);
  const spruce = new THREE.MeshStandardMaterial({ color: 0xc8813a, roughness: 0.3, metalness: 0.05 });
  const body = mesh(bodyGeometry, spruce);
  body.position.y = 0.25;
  group.add(body);

  const soundHole = new THREE.Mesh(new THREE.CircleGeometry(0.045, 32), materials.blackPlastic);
  soundHole.position.set(0, 0.33, 0.054);
  group.add(soundHole);

  const bridge = mesh(new THREE.BoxGeometry(0.1, 0.018, 0.01), materials.blackPlastic);
  bridge.position.set(0, 0.17, 0.056);
  group.add(bridge);

  const neck = mesh(new THREE.BoxGeometry(0.048, 0.46, 0.025), materials.wood);
  neck.position.set(0, 0.72, 0.035);
  const headstock = mesh(new THREE.BoxGeometry(0.075, 0.17, 0.02), materials.blackPlastic);
  headstock.position.set(0, 1.03, 0.03);
  headstock.rotation.x = -0.2;
  const wordmark = label(0.067, 0.04, ['C. F. Martin'], { background: null, font: 'italic bold 94px Georgia' });
  wordmark.position.set(0, 0.046, 0.0105);
  headstock.add(wordmark);
  group.add(neck, headstock);

  // Six strings as simple line segments from the bridge to the nut.
  const points = [];
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 0.007;
    points.push(new THREE.Vector3(x * 1.6, 0.17, 0.062), new THREE.Vector3(x, 0.945, 0.049));
  }
  const strings = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color: 0x8c8c86 }),
  );
  group.add(strings);

  return group;
}

function createStand() {
  const group = new THREE.Group();
  const legGeometry = new THREE.CylinderGeometry(0.01, 0.01, 0.55, 8);
  for (const [x, rz] of [[-0.12, 0.35], [0.12, -0.35]]) {
    const leg = mesh(legGeometry, materials.darkMetal);
    leg.position.set(x, 0.26, 0.04);
    leg.rotation.z = rz;
    group.add(leg);
  }
  const back = mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.75, 8), materials.darkMetal);
  back.position.set(0, 0.36, -0.12);
  back.rotation.x = -0.25;
  const cradle = mesh(new THREE.BoxGeometry(0.34, 0.03, 0.08), materials.blackPlastic);
  cradle.position.set(0, 0.31, 0.04);
  group.add(back, cradle);
  return group;
}

function createAmp() {
  const group = new THREE.Group();
  const vinyl = new THREE.MeshStandardMaterial({ color: 0x171716, roughness: 0.86 });
  const add = (geometry, material, x, y, z) => {
    const object = mesh(geometry, material);
    object.position.set(x, y, z);
    group.add(object);
    return object;
  };
  for (const x of [-0.275, 0.275]) {
    add(new THREE.BoxGeometry(0.028, 0.46, 0.26), vinyl, x, 0.25, 0);
    for (const z of [-0.087, 0.087]) {
      add(new THREE.CylinderGeometry(0.021, 0.022, 0.02, 12), materials.blackPlastic, x * 0.9, 0.01, z);
    }
  }
  for (const y of [0.034, 0.466]) {
    add(new THREE.BoxGeometry(0.55, 0.028, 0.26), vinyl, 0, y, 0);
  }
  add(new THREE.BoxGeometry(0.53, 0.066, 0.025), vinyl, 0, 0.075, -0.116);
  add(new THREE.BoxGeometry(0.53, 0.082, 0.1), materials.brushedSteel, 0, 0.416, -0.052);
  add(new THREE.BoxGeometry(0.55, 0.42, 0.025), vinyl, 0, 0.25, 0.107);
  const cloth = mesh(new THREE.PlaneGeometry(0.52, 0.394), new THREE.MeshStandardMaterial({ map: grilleTexture(), roughness: 1 }));
  cloth.position.set(0, 0.25, 0.121);
  const badge = label(0.242, 0.072, ['Fender', 'HOT ROD TUBE AMP'], { font: 'italic bold 54px Georgia', background: '#232323', ink: '#e5e2d7' });
  badge.position.set(-0.121, 0.388, 0.123);
  group.add(cloth, badge);

  const panel = add(new THREE.PlaneGeometry(0.49, 0.087), materials.brushedSteel, 0, 0.481, -0.064);
  panel.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 8; i++) {
    const x = -0.17 + i * 0.051;
    add(new THREE.CylinderGeometry(0.009, 0.013, 0.011, 14), materials.blackPlastic, x, 0.487, -0.069);
  }
  const pilot = new THREE.MeshStandardMaterial({ color: 0x961b14, emissive: 0xe33412, emissiveIntensity: 0.8 });
  add(new THREE.SphereGeometry(0.007, 12, 8), pilot, -0.22, 0.485, -0.07);
  add(new THREE.TorusGeometry(0.075, 0.009, 8, 24, Math.PI), vinyl, 0, 0.472, 0.012).scale.y = 0.28;

  const tubeGlass = new THREE.MeshStandardMaterial({ color: 0xc6b197, roughness: 0.12, transparent: true, opacity: 0.36, depthWrite: false });
  const heater = new THREE.MeshStandardMaterial({ color: 0x954014, emissive: 0xff6819, emissiveIntensity: 1.7 });
  add(new THREE.CylinderGeometry(0.13, 0.06, 0.073, 28).rotateX(Math.PI / 2), materials.darkMetal, 0, 0.254, 0.038);
  for (const x of [-0.135, 0.135]) {
    add(new THREE.CylinderGeometry(0.023, 0.022, 0.018, 16), materials.blackPlastic, x, 0.365, -0.065);
    add(new THREE.CapsuleGeometry(0.019, 0.047, 7, 14), tubeGlass, x, 0.316, -0.065);
    add(new THREE.CylinderGeometry(0.005, 0.005, 0.043, 10), heater, x, 0.319, -0.065);
  }
  return group;
}

function grilleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#777772';
  ctx.fillRect(0, 0, 512, 384);
  for (let y = 0; y < 384; y += 4) {
    ctx.fillStyle = y % 8 ? '#a1a09a' : '#8c8b85';
    for (let x = y % 8 ? 0 : 3; x < 512; x += 6) ctx.fillRect(x, y, 4, 2);
  }
  const shadow = ctx.createRadialGradient(256, 218, 75, 256, 218, 154);
  shadow.addColorStop(0, 'rgba(0,0,0,0.33)');
  shadow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shadow;
  ctx.fillRect(0, 0, 512, 384);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// ---------- Sound: Karplus-Strong plucked-string synthesis ----------

let audioContext = null;

function pluck(ctx, frequency, duration = 3) {
  const sampleRate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, Math.floor(sampleRate * duration), sampleRate);
  const data = buffer.getChannelData(0);
  const ring = new Float32Array(Math.round(sampleRate / frequency)).map(() => Math.random() * 2 - 1);

  for (let i = 0; i < data.length; i++) {
    const j = i % ring.length;
    data[i] = ring[j];
    ring[j] = 0.996 * 0.5 * (ring[j] + ring[(j + 1) % ring.length]);
  }
  return buffer;
}

function strum() {
  // iOS Safari can mute audio in silent mode; playback opts in, and resume wakes an interrupted context.
  if (navigator.audioSession) navigator.audioSession.type = 'playback';
  audioContext ??= new AudioContext();
  const ctx = audioContext;
  if (ctx.state !== 'running') ctx.resume();
  const chord = [82.41, 123.47, 164.81, 207.65, 246.94, 329.63]; // E major
  const gain = ctx.createGain();
  gain.gain.value = 0.25;
  gain.connect(ctx.destination);

  chord.forEach((frequency, i) => {
    const source = ctx.createBufferSource();
    source.buffer = pluck(ctx, frequency);
    source.connect(gain);
    source.start(ctx.currentTime + i * 0.03);
  });
}
