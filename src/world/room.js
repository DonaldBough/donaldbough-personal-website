import * as THREE from 'three/webgpu';
import { mesh } from './materials.js';
import { woodPlankTexture, brickTextures, plasterTexture, beadboardTexture, neonSignTexture, SIGN_FONT } from './textures.js';
import { NEON } from './neon.js';
import { createNeonSignMaterial } from './neonMaterial.js';
import { content } from '../content.js';

// Room dimensions in meters. The origin is the center of the floor.
export const ROOM = { width: 12, depth: 10, height: 3.2, wainscotHeight: 0.95 };

// Three tall windows along the west wall look out over the cornfield. Centers are world z.
export const WINDOWS = { centers: [-3, 0, 3], width: 2.0, bottom: 1.0, top: 2.75 };

const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x4a2c17, roughness: 0.6 });
const sashMaterial = new THREE.MeshStandardMaterial({ color: 0xe8dcc2, roughness: 0.55 });

export function createRoom() {
  const group = new THREE.Group();
  const { width, depth, height } = ROOM;

  const brick = brickTextures([1 / 1.3, 1 / 1.3]);
  const plaster = plasterTexture([1 / 2.5, 1 / 2.5]);
  const beadboard = beadboardTexture([1 / 1.1, 1 / ROOM.wainscotHeight]);
  const brickMaterial = wallMaterial({ map: brick.map, bumpMap: brick.bumpMap, bumpScale: 2.5, roughness: 0.9 });
  const plasterMaterial = wallMaterial({ map: plaster, roughness: 0.92 });
  const beadboardMaterial = wallMaterial({ map: beadboard, roughness: 0.65 });

  // North wall: exposed brick behind the espresso bar. The others are cream plaster over beadboard.
  const westHoles = WINDOWS.centers.map((z) => ({ x: -z, width: WINDOWS.width, bottom: WINDOWS.bottom, top: WINDOWS.top }));
  group.add(
    createWall(width, [0, 0, -depth / 2], 0, { upper: brickMaterial, lower: brickMaterial, wainscot: false }),
    createWall(width, [0, 0, depth / 2], Math.PI, { upper: plasterMaterial, lower: beadboardMaterial }),
    createWall(depth, [-width / 2, 0, 0], Math.PI / 2, { upper: plasterMaterial, lower: beadboardMaterial, holes: westHoles }),
    createWall(depth, [width / 2, 0, 0], -Math.PI / 2, { upper: plasterMaterial, lower: beadboardMaterial }),
  );

  const floor = mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshStandardMaterial({ map: woodPlankTexture({ repeat: [width / 1.6, depth / 1.6], planks: 7, light: 27, seed: 2 }), roughness: 0.62 }),
    { castShadow: false },
  );
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);

  const ceiling = mesh(
    new THREE.PlaneGeometry(width, depth),
    wallMaterial({ map: woodPlankTexture({ repeat: [width / 2, depth / 2], planks: 10, light: 52, hue: 34, seed: 9 }), color: 0xd9cbb4, roughness: 0.85 }),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = height;
  group.add(ceiling, createBeams());

  WINDOWS.centers.forEach((z) => {
    const frame = createWindow();
    frame.position.set(-width / 2, 0, z);
    frame.rotation.y = Math.PI / 2;
    group.add(frame);
  });

  const door = createDoor();
  door.position.set(3, 0, depth / 2);
  door.rotation.y = Math.PI;
  group.add(door);

  const sign = createNeonSign('DonaldBough.com', NEON.amber);
  sign.object.position.set(0.3, 2.72, -depth / 2 + 0.04);
  group.add(sign.object);

  return {
    object: group,
    interactables: [{ object: door, ...content.door }],
    ready: sign.ready,
  };
}

// Walls block the low sun, so only the windows let light in.
function wallMaterial(parameters) {
  return new THREE.MeshStandardMaterial({ ...parameters, shadowSide: THREE.DoubleSide });
}

// A wall facing +z in local space, cut from 2D shapes so window openings are real holes.
// ShapeGeometry UVs are in meters, so texture repeat is "tiles per meter".
function createWall(length, [x, y, z], rotation, { upper, lower, wainscot = true, holes = [] }) {
  const { height, wainscotHeight } = ROOM;
  const wall = new THREE.Group();
  wall.position.set(x, y, z);
  wall.rotation.y = rotation;

  const split = wainscot ? wainscotHeight : 0;
  const rect = (x0, y0, x1, y1) => new THREE.Shape().moveTo(x0, y0).lineTo(x1, y0).lineTo(x1, y1).lineTo(x0, y1).closePath();
  const upperShape = rect(-length / 2, split, length / 2, height);
  for (const hole of holes) {
    upperShape.holes.push(rect(hole.x - hole.width / 2, hole.bottom, hole.x + hole.width / 2, hole.top));
  }
  wall.add(mesh(new THREE.ShapeGeometry(upperShape), upper));

  if (wainscot) {
    wall.add(mesh(new THREE.ShapeGeometry(rect(-length / 2, 0, length / 2, split)), lower));
    const cap = mesh(new THREE.BoxGeometry(length, 0.05, 0.04), trimMaterial);
    cap.position.set(0, split, 0.02);
    wall.add(cap);
  }
  const baseboard = mesh(new THREE.BoxGeometry(length, 0.14, 0.025), trimMaterial);
  baseboard.position.set(0, 0.07, 0.0125);
  const crown = mesh(new THREE.BoxGeometry(length, 0.1, 0.05), trimMaterial);
  crown.position.set(0, height - 0.05, 0.025);
  wall.add(baseboard, crown);
  return wall;
}

// Rough-sawn timber beams across the ceiling.
function createBeams() {
  const group = new THREE.Group();
  const { width, depth, height } = ROOM;
  const material = new THREE.MeshStandardMaterial({ map: woodPlankTexture({ planks: 2, light: 20, hue: 24, seed: 4, repeat: [3, 0.5] }), roughness: 0.85 });
  for (let x = -width / 2 + 1.5; x < width / 2; x += 3) {
    const beam = mesh(new THREE.BoxGeometry(0.22, 0.26, depth), material);
    beam.position.set(x, height - 0.13, 0);
    group.add(beam);
  }
  return group;
}

// A cream sash window with divided lights. Local +z faces into the room; the opening is centered on x.
function createWindow() {
  const group = new THREE.Group();
  const { width, bottom, top } = WINDOWS;
  const h = top - bottom;
  const midY = (top + bottom) / 2;
  const depth = 0.24;

  // Jambs line the opening's thickness so the wall reads as solid.
  const jamb = (w, hh, px, py) => {
    const piece = mesh(new THREE.BoxGeometry(w, hh, depth), sashMaterial);
    piece.position.set(px, py, -depth / 2);
    group.add(piece);
  };
  jamb(0.04, h, -width / 2 - 0.02, midY);
  jamb(0.04, h, width / 2 + 0.02, midY);
  jamb(width + 0.08, 0.04, 0, top + 0.02);

  const sill = mesh(new THREE.BoxGeometry(width + 0.3, 0.05, depth + 0.12), trimMaterial);
  sill.position.set(0, bottom - 0.025, -depth / 2 + 0.06);
  const apron = mesh(new THREE.BoxGeometry(width + 0.2, 0.12, 0.03), trimMaterial);
  apron.position.set(0, bottom - 0.11, 0.015);
  group.add(sill, apron);

  // Interior casing.
  for (const side of [-1, 1]) {
    const casing = mesh(new THREE.BoxGeometry(0.1, h + 0.1, 0.03), trimMaterial);
    casing.position.set(side * (width / 2 + 0.05), midY + 0.05, 0.015);
    group.add(casing);
  }
  const head = mesh(new THREE.BoxGeometry(width + 0.3, 0.14, 0.05), trimMaterial);
  head.position.set(0, top + 0.07, 0.025);
  group.add(head);

  // Sash rails and muntins: a 3 x 4 grid of panes, set back in the opening.
  const sashZ = -depth * 0.55;
  const bar = (w, hh, px, py) => {
    const piece = mesh(new THREE.BoxGeometry(w, hh, 0.04), sashMaterial);
    piece.position.set(px, py, sashZ);
    group.add(piece);
  };
  bar(width, 0.07, 0, midY);
  for (let i = 1; i < 3; i++) bar(0.03, h, -width / 2 + (width * i) / 3, midY);
  for (const y of [bottom + h * 0.25, top - h * 0.25]) bar(width, 0.03, 0, y);

  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(width, h),
    new THREE.MeshStandardMaterial({ color: 0xffe2c0, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.08, depthWrite: false }),
  );
  glass.position.set(0, midY, sashZ - 0.01);
  glass.raycast = () => {};
  group.add(glass);
  return group;
}

// A painted plank door with a small window and a brass knob.
function createDoor() {
  const group = new THREE.Group();
  const planks = new THREE.MeshStandardMaterial({ map: woodPlankTexture({ planks: 5, light: 34, hue: 150, seed: 13, vertical: true }), color: 0x7f9c8a, roughness: 0.7 });
  const frame = mesh(new THREE.BoxGeometry(1.4, 2.4, 0.1), trimMaterial);
  frame.position.set(0, 1.2, 0);
  const slab = mesh(new THREE.BoxGeometry(1.2, 2.25, 0.06), planks);
  slab.position.set(0, 1.125, 0.05);
  const pane = mesh(
    new THREE.PlaneGeometry(0.5, 0.55),
    new THREE.MeshStandardMaterial({ color: 0x3a2412, emissive: 0xffa25a, emissiveIntensity: 0.35, roughness: 0.1 }),
  );
  pane.position.set(0, 1.65, 0.082);
  const brass = new THREE.MeshStandardMaterial({ color: 0xc89a4b, roughness: 0.3, metalness: 0.9 });
  const knob = mesh(new THREE.SphereGeometry(0.035, 16, 12), brass);
  knob.position.set(0.45, 1.05, 0.11);
  group.add(frame, slab, pane, knob);
  return group;
}

// Cursive amber neon on the brick, hung from two small standoffs.
function createNeonSign(text, color) {
  const group = new THREE.Group();
  const { texture, draw } = neonSignTexture(text, `#${color.toString(16).padStart(6, '0')}`);
  const letters = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), createNeonSignMaterial(texture));
  letters.position.z = 0.03;
  letters.raycast = () => {};

  // The amber glow washes over the brick around the sign.
  const wash = new THREE.PointLight(color, 0.92, 3.5, 2);
  wash.position.set(0, 0, 0.45);
  group.add(letters, wash);

  // Canvas text needs the web font loaded first; redraw once it is ready.
  const ready = document.fonts.load(`100px "${SIGN_FONT}"`).then(draw).catch(() => {});
  return { object: group, ready };
}
