import * as THREE from 'three/webgpu';
import { materials, mesh } from '../materials.js';
import { createScreenTexture } from '../textures.js';
import { content } from '../../content.js';

// One large blackened-steel terminal on a narrow research side desk.
// Local +z is in front of the screen.
export function createTerminal({ backend }) {
  const group = new THREE.Group();
  const walnut = new THREE.MeshStandardMaterial({ color: 0x171d23, roughness: 0.42, metalness: 0.72 });
  const cream = new THREE.MeshStandardMaterial({ color: 0x26313a, roughness: 0.5, metalness: 0.42 });

  const desk = mesh(new THREE.BoxGeometry(1.7, 0.06, 0.8), walnut);
  desk.position.y = 0.76;
  group.add(desk);
  for (const x of [-0.78, 0.78]) {
    for (const z of [-0.33, 0.33]) {
      const leg = mesh(new THREE.BoxGeometry(0.06, 0.73, 0.06), materials.darkMetal);
      leg.position.set(x, 0.365, z);
      group.add(leg);
    }
  }
  const drawers = mesh(new THREE.BoxGeometry(0.45, 0.22, 0.7), walnut);
  drawers.position.set(0.6, 0.62, 0);
  group.add(drawers);

  // CRT in a blackened-steel cabinet with a graphite bezel.
  const crt = new THREE.Group();
  crt.position.set(-0.1, 0.79, -0.08);
  const cabinet = mesh(new THREE.BoxGeometry(0.86, 0.66, 0.5), walnut);
  cabinet.position.y = 0.37;
  const tube = mesh(new THREE.BoxGeometry(0.6, 0.48, 0.3), walnut);
  tube.position.set(0, 0.37, -0.38);
  const bezel = mesh(new THREE.BoxGeometry(0.74, 0.54, 0.02), cream);
  bezel.position.set(0, 0.39, 0.255);
  const plinth = mesh(new THREE.BoxGeometry(0.6, 0.04, 0.4), materials.darkMetal);
  plinth.position.y = 0.02;
  crt.add(cabinet, tube, bezel, plinth);

  const { texture, draw } = createScreenTexture({ color: '#19e6ff', background: '#01070c', width: 1024, height: 768 });
  const lines = content.terminal.screen.map((line) => line.replace('{backend}', backend));
  draw(lines, true);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.64, 0.46),
    new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: 1.3, roughness: 0.12 }),
  );
  screen.position.set(0, 0.39, 0.267);
  for (const x of [0.28, 0.34]) {
    const knob = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 16), materials.brass);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(x, 0.09, 0.26);
    crt.add(knob);
  }
  crt.add(screen);
  group.add(crt);

  const keyboard = mesh(new THREE.BoxGeometry(0.62, 0.04, 0.2), cream);
  keyboard.position.set(-0.1, 0.81, 0.27);
  keyboard.rotation.x = 0.08;
  group.add(keyboard);

  const glow = new THREE.PointLight(0x19e6ff, 0.8, 2.5, 2);
  glow.position.set(-0.1, 1.2, 0.5);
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
    solid: true,
  };
}
