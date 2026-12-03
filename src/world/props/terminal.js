import * as THREE from 'three/webgpu';
import { materials, mesh } from '../materials.js';
import { createScreenTexture } from '../textures.js';
import { content } from '../../content.js';

// A tabletop CRT, facing +Z.
export function createTerminal({ backend }) {
  const group = new THREE.Group();
  const casing = new THREE.MeshStandardMaterial({ color: 0x3f454d, roughness: 0.61, metalness: 0.18 });
  const bezelMaterial = new THREE.MeshStandardMaterial({ color: 0x555d62, roughness: 0.72 });

  const crt = new THREE.Group();
  crt.position.z = -0.06;
  const cabinet = mesh(new THREE.BoxGeometry(0.86, 0.66, 0.5), casing);
  cabinet.position.y = 0.37;
  const tube = mesh(new THREE.BoxGeometry(0.6, 0.48, 0.3), casing);
  tube.position.set(0, 0.37, -0.38);
  const bezel = mesh(new THREE.BoxGeometry(0.74, 0.54, 0.02), bezelMaterial);
  bezel.position.set(0, 0.39, 0.255);
  const plinth = mesh(new THREE.BoxGeometry(0.6, 0.04, 0.4), materials.darkMetal);
  plinth.position.y = 0.02;
  crt.add(cabinet, tube, bezel, plinth);

  const { texture, draw } = createScreenTexture({ width: 1024, height: 768 });
  const lines = content.terminal.screen.map((line) => line.replace('{backend}', backend));
  draw(lines, true);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.64, 0.46),
    new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: 1.3, roughness: 0.12 }),
  );
  screen.position.set(0, 0.39, 0.267);
  for (const x of [0.28, 0.34]) {
    const knob = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 16), materials.darkMetal);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(x, 0.09, 0.26);
    crt.add(knob);
  }
  crt.add(screen);
  group.add(crt);

  const keyboard = mesh(new THREE.BoxGeometry(0.62, 0.04, 0.2), bezelMaterial);
  keyboard.position.set(0, 0.024, 0.32);
  keyboard.rotation.x = 0.08;
  group.add(keyboard);

  const glow = new THREE.PointLight(0x70f8da, 0.55, 1.7, 2);
  glow.position.set(0, 0.42, 0.41);
  group.add(glow);

  let blinkTimer = 0;
  let cursorVisible = true;
  function update(dt) {
    blinkTimer += dt;
    if (blinkTimer > 0.5) {
      blinkTimer = 0;
      cursorVisible = !cursorVisible;
      draw(lines, cursorVisible);
    }
  }

  const { title, body, buildNotes } = content.terminal;
  return {
    object: group,
    interactables: [{ object: crt, title, body, actions: [{ label: 'How the lab was built', href: buildNotes }] }],
    update,
  };
}
