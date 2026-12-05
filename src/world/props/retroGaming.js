import * as THREE from 'three/webgpu';
import { materials, mesh } from '../materials.js';
import { content } from '../../content.js';
import { label } from './keepsakes.js';

// The CRT sits on the worktop, with the N64 and accessories on the lower shelf.
export function createRetroGaming(worktopY, shelfY) {
  const group = new THREE.Group();

  const crt = createCrt();
  crt.position.set(0, worktopY, 0.02);
  group.add(crt);

  const consoleObject = createN64Console();
  consoleObject.position.set(-0.18, shelfY, 0.16);
  group.add(consoleObject);

  const controller = createN64Controller();
  controller.position.set(0.04, shelfY, 0.23);
  controller.rotation.set(-0.08, -0.3, 0);
  group.add(controller);

  const cartridge = createGoldenEyeCartridge();
  cartridge.position.set(0.24, shelfY, 0.25);
  cartridge.rotation.set(-0.12, -0.42, 0.04);
  group.add(cartridge);

  const glow = new THREE.PointLight(0x86a8ff, 0.32, 1.6, 2);
  glow.position.set(0, worktopY + 0.34, 0.48);
  group.add(glow);

  return {
    object: group,
    interactables: [
      { object: crt, ...content.retroGaming },
      { object: consoleObject, ...content.n64Console },
      { object: cartridge, ...content.goldenEyeCartridge },
    ],
  };
}

function curvedScreenGeometry(width, height) {
  const geometry = new THREE.PlaneGeometry(width, height, 18, 12);
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i) / (width / 2);
    const y = positions.getY(i) / (height / 2);
    positions.setZ(i, 0.018 * (1 - 0.55 * x * x - 0.35 * y * y));
  }
  geometry.computeVertexNormals();
  return geometry;
}

function createCrt() {
  const group = new THREE.Group();
  const plastic = new THREE.MeshStandardMaterial({ color: 0x272522, roughness: 0.68 });
  const darkPlastic = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.58 });

  const body = mesh(new THREE.BoxGeometry(0.76, 0.55, 0.54), plastic);
  body.position.set(0, 0.3, -0.09);
  const bezel = mesh(new THREE.BoxGeometry(0.66, 0.46, 0.035), darkPlastic);
  bezel.position.set(0, 0.32, 0.2);
  const base = mesh(new THREE.BoxGeometry(0.46, 0.06, 0.36), plastic);
  base.position.y = 0.03;
  group.add(body, bezel, base);

  const video = document.createElement('video');
  video.src = 'assets/video/goldeneye-bunker-loop.mp4';
  video.loop = true;
  video.muted = true;
  video.playsInline = true;
  video.autoplay = true;
  video.play().catch(() => {});
  const texture = new THREE.VideoTexture(video);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  const screen = new THREE.Mesh(
    curvedScreenGeometry(0.55, 0.36),
    new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: 1.05, roughness: 0.18 }),
  );
  screen.position.set(0, 0.33, 0.222);
  group.add(screen);

  for (const x of [0.25, 0.3]) {
    const knob = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.016, 14), materials.brass);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(x, 0.105, 0.213);
    group.add(knob);
  }
  return group;
}

function createN64Console() {
  const group = new THREE.Group();
  const plastic = new THREE.MeshStandardMaterial({ color: 0x171719, roughness: 0.46 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x070708, roughness: 0.54 });
  const body = mesh(new THREE.BoxGeometry(0.34, 0.075, 0.27), plastic);
  body.position.y = 0.04;
  const raised = mesh(new THREE.BoxGeometry(0.18, 0.035, 0.12), plastic);
  raised.position.set(-0.035, 0.092, -0.02);
  const slot = mesh(new THREE.BoxGeometry(0.13, 0.008, 0.025), dark);
  slot.position.set(-0.035, 0.113, -0.02);
  const power = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.008, 18), dark);
  power.position.set(0.11, 0.087, 0.075);
  const reset = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.008, 18), new THREE.MeshStandardMaterial({ color: 0x273d77, roughness: 0.45 }));
  reset.position.set(0.11, 0.087, 0.025);
  const mark = label(0.11, 0.032, ['NINTENDO 64'], { background: null, ink: '#c4c4c4', font: 'bold 54px sans-serif' });
  mark.position.set(0, 0.048, 0.138);
  group.add(body, raised, slot, power, reset, mark);
  return group;
}

function createN64Controller() {
  const group = new THREE.Group();
  const plastic = new THREE.MeshStandardMaterial({ color: 0x77746c, roughness: 0.55 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.5 });
  const base = mesh(new THREE.BoxGeometry(0.22, 0.035, 0.15), plastic);
  base.position.y = 0.018;
  const stick = mesh(new THREE.CylinderGeometry(0.011, 0.014, 0.075, 12), dark);
  stick.position.set(0, 0.073, 0.015);
  stick.rotation.x = 0.1;
  const ball = mesh(new THREE.SphereGeometry(0.023, 14, 10), dark);
  ball.position.set(0, 0.112, 0.019);
  const aButton = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.008, 14), new THREE.MeshStandardMaterial({ color: 0x2d5da8, roughness: 0.38 }));
  aButton.position.set(0.066, 0.04, -0.026);
  const bButton = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 14), new THREE.MeshStandardMaterial({ color: 0x2d8a4d, roughness: 0.38 }));
  bButton.position.set(0.038, 0.04, -0.043);
  group.add(base, stick, ball, aButton, bButton);
  return group;
}

function createGoldenEyeCartridge() {
  const group = new THREE.Group();
  const plastic = new THREE.MeshStandardMaterial({ color: 0x242424, roughness: 0.58 });
  const body = mesh(new THREE.BoxGeometry(0.13, 0.1, 0.025), plastic);
  body.position.y = 0.05;
  const title = label(0.105, 0.065, ['GOLDENEYE', '007'], { background: '#a46f22', ink: '#101010', font: 'bold 64px serif' });
  title.position.set(0, 0.055, 0.014);
  group.add(body, title);
  return group;
}
