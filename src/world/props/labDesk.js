import * as THREE from 'three/webgpu';
import { materials, mesh } from '../materials.js';
import { createScreenTexture } from '../textures.js';
import { createOpenVesselGeometry } from './coffeeEquipment.js';
import { NEON } from '../neon.js';
import { content } from '../../content.js';

// The central research island: a heavy concrete-and-steel table with diagnostic CRTs,
// control surfaces, glassware and a small coffee corner. Local +z faces the visitor.
export function createLabDesk() {
  const group = new THREE.Group();
  const concrete = new THREE.MeshStandardMaterial({ color: 0x4a535a, roughness: 0.82, metalness: 0.04 });
  const edgeSteel = new THREE.MeshStandardMaterial({ color: 0x11161b, roughness: 0.36, metalness: 0.78 });

  const base = mesh(createTrapezoidPrismGeometry(4.1, 3.35, 0.78, 0.92), concrete);
  const top = mesh(new THREE.BoxGeometry(4.45, 0.075, 1.18), edgeSteel);
  top.position.y = 0.84;
  const rearLip = mesh(new THREE.BoxGeometry(4.36, 0.12, 0.08), edgeSteel);
  rearLip.position.set(0, 0.93, -0.52);
  group.add(base, top, rearLip);

  // Sloping end cheeks make the island read as one carved brutalist mass.
  for (const side of [-1, 1]) {
    const cheek = mesh(new THREE.BoxGeometry(0.18, 0.78, 0.96), concrete);
    cheek.position.set(side * 2.09, 0.39, 0.02);
    cheek.rotation.z = -side * 0.11;
    group.add(cheek);
  }

  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(3.25, 0.032, 0.018),
    new THREE.MeshStandardMaterial({ color: 0x000000, emissive: NEON.orange, emissiveIntensity: 3.8, toneMapped: false }),
  );
  strip.position.set(0, 0.77, 0.475);
  strip.raycast = () => {};
  group.add(strip);

  const diagnostics = [
    { x: -1.08, color: '#19e6ff', lines: ['BIO-SCAN', 'signal .... 98.2%', 'phase ..... LOCK'] },
    { x: 0.0, color: '#ff5a24', lines: ['LAB 07', 'core ....... LIVE', 'renderer ... GPU'] },
    { x: 1.08, color: '#19e6ff', lines: ['SPECTRAL', 'cobalt .... 450nm', 'orange .... 620nm'] },
  ];
  diagnostics.forEach((entry, i) => {
    const monitor = createDiagnosticMonitor(entry.lines, entry.color);
    monitor.position.set(entry.x, 0.885, -0.28);
    monitor.rotation.y = (1 - i) * 0.1;
    group.add(monitor);
  });

  group.add(createControlConsole());
  group.add(createGlassware());

  // A quiet nod to the coffee ritual without turning the room back into a café.
  const ceramic = new THREE.MeshStandardMaterial({ color: 0xe8ecec, roughness: 0.44, side: THREE.DoubleSide });
  for (const [x, z] of [[1.25, 0.24], [1.39, 0.24]]) {
    const cup = mesh(createOpenVesselGeometry(0.04, 0.032, 0.065, 24), ceramic, { castShadow: false });
    cup.position.set(x, 0.92, z);
    group.add(cup);
  }

  return { object: group, interactables: [{ object: group, ...content.labDesk }], solid: true };
}



function createTrapezoidPrismGeometry(bottomWidth, topWidth, height, depth) {
  const shape = new THREE.Shape();
  shape.moveTo(-bottomWidth / 2, 0);
  shape.lineTo(bottomWidth / 2, 0);
  shape.lineTo(topWidth / 2, height);
  shape.lineTo(-topWidth / 2, height);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geometry.translate(0, 0, -depth / 2);
  geometry.computeVertexNormals();
  return geometry;
}

function createDiagnosticMonitor(lines, color) {
  const group = new THREE.Group();
  const shell = mesh(new THREE.BoxGeometry(0.52, 0.38, 0.34), materials.gunmetal);
  shell.position.set(0, 0.19, -0.06);
  const bezel = mesh(new THREE.BoxGeometry(0.45, 0.29, 0.025), materials.blackPlastic);
  bezel.position.set(0, 0.2, 0.122);
  const stand = mesh(new THREE.BoxGeometry(0.28, 0.04, 0.24), materials.gunmetal);
  stand.position.set(0, 0.02, -0.02);

  const { texture, draw } = createScreenTexture({ color, background: '#010508', width: 512, height: 384 });
  draw(lines, true);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.39, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: 1.45, roughness: 0.14 }),
  );
  screen.position.set(0, 0.205, 0.136);
  screen.raycast = () => {};
  group.add(shell, bezel, stand, screen);
  return group;
}

function createControlConsole() {
  const group = new THREE.Group();
  group.position.set(0.18, 0.89, 0.28);
  group.rotation.x = -0.12;

  const panel = mesh(new THREE.BoxGeometry(1.05, 0.035, 0.34), materials.blackPlastic);
  group.add(panel);
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 8; column++) {
      const hot = (row + column) % 5 === 0;
      const button = new THREE.Mesh(
        new THREE.BoxGeometry(0.045, 0.012, 0.032),
        new THREE.MeshStandardMaterial({
          color: hot ? 0x240801 : 0x031318,
          emissive: hot ? NEON.orange : NEON.cyan,
          emissiveIntensity: hot ? 1.6 : 0.65,
          roughness: 0.32,
        }),
      );
      button.position.set(-0.42 + column * 0.12, 0.025, -0.1 + row * 0.09);
      button.raycast = () => {};
      group.add(button);
    }
  }
  return group;
}

function createGlassware() {
  const group = new THREE.Group();
  group.position.set(-1.18, 0.885, 0.22);
  const colors = [0x19e6ff, 0xff3f12, 0x245dff];
  colors.forEach((color, i) => {
    const liquidMaterial = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.75,
      roughness: 0.18,
      transparent: true,
      opacity: 0.82,
    });
    const vessel = mesh(createOpenVesselGeometry(0.045, 0.035, 0.13, 24), materials.glass, { castShadow: false });
    vessel.position.set(i * 0.13, 0.065, (i % 2) * 0.05);
    const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.03, 0.055, 20), liquidMaterial);
    liquid.position.set(i * 0.13, 0.035, (i % 2) * 0.05);
    group.add(vessel, liquid);
  });
  return group;
}
