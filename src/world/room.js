import * as THREE from 'three/webgpu';
import { materials, mesh } from './materials.js';
import { concreteTexture, polishedConcreteTexture, neonSignTexture } from './textures.js';
import { NEON } from './neon.js';
import { createNeonSignMaterial } from './neonMaterial.js';
import { createFloorMaterial } from './floorMaterial.js';
import { content } from '../content.js';

// Room dimensions in meters. The origin is the center of the floor.
export const ROOM = { width: 16, depth: 14, height: 11.5 };
const SKYLIGHT = { minX: -3.4, maxX: 3.4, minZ: -4.55, maxZ: 0.7 };

const blackenedSteel = new THREE.MeshStandardMaterial({ color: 0x090b0e, roughness: 0.42, metalness: 0.72 });

export function createRoom() {
  const group = new THREE.Group();
  const { width, depth, height } = ROOM;
  const halfW = width / 2;
  const halfD = depth / 2;

  const concrete = concreteTexture([width / 6.5, height / 8.0]);
  const wallMaterial = new THREE.MeshStandardMaterial({
    map: concrete.map,
    bumpMap: concrete.bumpMap,
    bumpScale: 0.75,
    color: 0x8e969d,
    roughness: 0.86,
    metalness: 0.04,
    shadowSide: THREE.DoubleSide,
  });
  const darkConcrete = concreteTexture([width / 6.0, height / 8.0], { seed: 35, dark: true });
  const pillarMaterial = new THREE.MeshStandardMaterial({
    map: darkConcrete.map,
    bumpMap: darkConcrete.bumpMap,
    bumpScale: 0.9,
    color: 0xb5bec6,
    roughness: 0.9,
    metalness: 0.03,
  });

  const walls = [
    createWall(width, [0, 0, -halfD], 0, wallMaterial, { slots: [-3.8, 0, 3.8] }),
    createWall(width, [0, 0, halfD], Math.PI, wallMaterial, { slots: [-3.2, 3.2] }),
    createWall(depth, [-halfW, 0, 0], Math.PI / 2, wallMaterial, { slots: [-2.8, 2.8] }),
    createWall(depth, [halfW, 0, 0], -Math.PI / 2, wallMaterial, { slots: [-2.8, 2.8] }),
  ];
  group.add(...walls);

  const floorMaterial = createFloorMaterial(polishedConcreteTexture([width / 2.8, depth / 2.8]));
  const floor = mesh(new THREE.PlaneGeometry(width, depth), floorMaterial, { castShadow: false });
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);

  group.add(createCeiling(pillarMaterial), createCeilingSteel(), createPortalFrames(pillarMaterial), createPipes());

  const pillarColliders = [];
  for (const spec of [
    [-5.25, -2.75], [5.25, -2.75], [-5.25, 2.75], [5.25, 2.75],
  ]) {
    const pillar = createAngledPillar(...spec, pillarMaterial);
    group.add(pillar.object);
    pillarColliders.push(pillar.colliderMesh);
  }

  const door = createDoor();
  door.position.set(3.35, 0, halfD - 0.02);
  door.rotation.y = Math.PI;
  group.add(door);

  const sign = createNeonSign('DONALDBOUGH.COM', NEON.orange);
  sign.object.position.set(0.25, 5.18, -halfD + 0.04);
  group.add(sign.object);

  group.updateMatrixWorld(true);
  const colliders = pillarColliders.map((object) => new THREE.Box3().setFromObject(object));

  return {
    object: group,
    interactables: [{ object: door, ...content.door }],
    colliders,
    ready: sign.ready,
    updatePlayerPosition(position) {
      floorMaterial.userData.playerPosition.value.copy(position);
    },
  };
}

function createWall(length, [x, y, z], rotation, material, { slots = [] } = {}) {
  const { height } = ROOM;
  const wall = new THREE.Group();
  wall.position.set(x, y, z);
  wall.rotation.y = rotation;

  const plane = mesh(new THREE.PlaneGeometry(length, height), material, { castShadow: false });
  plane.position.y = height / 2;
  wall.add(plane);

  // Bold board-formed panel seams, scaled to architecture rather than decoration.
  for (const seamX of [-length * 0.32, 0, length * 0.32]) {
    const seam = mesh(new THREE.BoxGeometry(0.028, height, 0.022), blackenedSteel, { castShadow: false });
    seam.position.set(seamX, height / 2, 0.018);
    wall.add(seam);
  }
  for (const seamY of [1.18, 3.72, 6.3, 8.9]) {
    const seam = mesh(new THREE.BoxGeometry(length, 0.03, 0.02), blackenedSteel, { castShadow: false });
    seam.position.set(0, seamY, 0.018);
    wall.add(seam);
  }

  // Recessed red-orange architectural slots: black reveals around a narrow luminous line.
  for (const slotX of slots) {
    const slot = createLightSlot(1.75 + (Math.abs(slotX) % 1.1), NEON.orange);
    slot.position.set(slotX, 2.22 + (Math.abs(slotX) % 0.3), 0.026);
    wall.add(slot);
  }

  const base = mesh(new THREE.BoxGeometry(length, 0.18, 0.055), blackenedSteel);
  base.position.set(0, 0.09, 0.026);
  wall.add(base);
  return wall;
}

function createLightSlot(width, color) {
  const group = new THREE.Group();
  const recess = mesh(new THREE.BoxGeometry(width + 0.16, 0.22, 0.035), blackenedSteel, { castShadow: false });
  const tube = new THREE.Mesh(
    new THREE.PlaneGeometry(width, 0.052),
    new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: 4.8, toneMapped: false }),
  );
  tube.position.z = 0.022;
  tube.raycast = () => {};
  group.add(recess, tube);
  return group;
}

function createCeiling(material) {
  const group = new THREE.Group();
  const { width, depth, height } = ROOM;
  const halfW = width / 2;
  const halfD = depth / 2;
  const thickness = 0.18;
  const slabs = [
    [0, (-halfD + SKYLIGHT.minZ) / 2, width, SKYLIGHT.minZ + halfD],
    [0, (SKYLIGHT.maxZ + halfD) / 2, width, halfD - SKYLIGHT.maxZ],
    [(-halfW + SKYLIGHT.minX) / 2, (SKYLIGHT.minZ + SKYLIGHT.maxZ) / 2, SKYLIGHT.minX + halfW, SKYLIGHT.maxZ - SKYLIGHT.minZ],
    [(SKYLIGHT.maxX + halfW) / 2, (SKYLIGHT.minZ + SKYLIGHT.maxZ) / 2, halfW - SKYLIGHT.maxX, SKYLIGHT.maxZ - SKYLIGHT.minZ],
  ];
  for (const [x, z, w, d] of slabs) {
    const slab = mesh(new THREE.BoxGeometry(w, thickness, d), material);
    slab.position.set(x, height + thickness / 2, z);
    group.add(slab);
  }

  // Deep recess and cyan-blue glazing around the skylight aperture.
  const frameMaterial = blackenedSteel;
  const frameY = height - 0.02;
  const frameZ = (SKYLIGHT.minZ + SKYLIGHT.maxZ) / 2;
  const frameXWidth = SKYLIGHT.maxX - SKYLIGHT.minX + 0.28;
  const frameZWidth = SKYLIGHT.maxZ - SKYLIGHT.minZ + 0.28;
  for (const z of [SKYLIGHT.minZ - 0.07, SKYLIGHT.maxZ + 0.07]) {
    const rail = mesh(new THREE.BoxGeometry(frameXWidth, 0.18, 0.14), frameMaterial);
    rail.position.set(0, frameY, z);
    group.add(rail);
  }
  for (const x of [SKYLIGHT.minX - 0.07, SKYLIGHT.maxX + 0.07]) {
    const rail = mesh(new THREE.BoxGeometry(0.14, 0.18, frameZWidth), frameMaterial);
    rail.position.set(x, frameY, frameZ);
    group.add(rail);
  }

  // Interior mullions break the skylight into separate directional shafts instead of one broad wash.
  for (const x of [-1.7, 0, 1.7]) {
    const mullion = mesh(new THREE.BoxGeometry(0.11, 0.2, frameZWidth), frameMaterial);
    mullion.position.set(x, frameY, frameZ);
    group.add(mullion);
  }

  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(SKYLIGHT.maxX - SKYLIGHT.minX, SKYLIGHT.maxZ - SKYLIGHT.minZ),
    new THREE.MeshStandardMaterial({
      color: 0x10265f,
      emissive: 0x163eff,
      emissiveIntensity: 0.09,
      roughness: 0.08,
      metalness: 0.2,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
    }),
  );
  glass.rotation.x = Math.PI / 2;
  glass.position.set(0, height + 0.01, frameZ);
  glass.castShadow = false;
  glass.raycast = () => {};
  group.add(glass);
  return group;
}

function createCeilingSteel() {
  const group = new THREE.Group();
  const { width, depth, height } = ROOM;
  for (const z of [-5.45, -2.05, 1.45, 5.0]) {
    const beam = mesh(new THREE.BoxGeometry(width, 0.18, 0.2), blackenedSteel);
    beam.position.set(0, height - 0.28, z);
    group.add(beam);
  }
  for (const x of [-5.4, 0, 5.4]) {
    const beam = mesh(new THREE.BoxGeometry(0.18, 0.16, depth), blackenedSteel);
    beam.position.set(x, height - 0.42, 0);
    group.add(beam);
  }
  return group;
}

function createPortalFrames(material) {
  const group = new THREE.Group();
  const { height } = ROOM;
  for (const z of [-2.75, 2.75]) {
    const beam = mesh(new THREE.BoxGeometry(10.7, 0.48, 0.82), material);
    beam.position.set(0, height - 0.36, z);
    group.add(beam);

    const recess = mesh(new THREE.BoxGeometry(9.9, 0.07, 0.1), blackenedSteel, { castShadow: false });
    recess.position.set(0, height - 0.62, z + 0.28);
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(9.65, 0.045),
      new THREE.MeshStandardMaterial({ color: 0x000000, emissive: NEON.orange, emissiveIntensity: 4.0, toneMapped: false }),
    );
    strip.position.set(0, height - 0.665, z + 0.335);
    strip.rotation.x = Math.PI / 2;
    strip.raycast = () => {};
    group.add(recess, strip);
  }
  return group;
}

function createPipes() {
  const group = new THREE.Group();
  const { width, height } = ROOM;
  const pipeMaterial = materials.gunmetal;
  for (const [z, radius] of [[-6.58, 0.065], [-6.38, 0.038]]) {
    const pipe = mesh(new THREE.CylinderGeometry(radius, radius, width - 0.7, 16), pipeMaterial);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(0, height - 0.55, z);
    group.add(pipe);
  }
  return group;
}

function createAngledPillar(x, z, material) {
  const group = new THREE.Group();
  const height = ROOM.height;
  const width = 1.46;
  const depth = 1.28;
  const inwardX = -Math.sign(x) * 2.35;
  const inwardZ = -Math.sign(z) * 0.58;

  const shaft = mesh(shearedBoxGeometry(width, height, depth, inwardX, inwardZ), material);
  shaft.position.set(x, 0, z);
  group.add(shaft);

  const base = mesh(new THREE.BoxGeometry(width + 0.58, 0.42, depth + 0.58), material);
  base.position.set(x, 0.21, z);
  group.add(base);

  // A narrow orange slit recessed into the room-facing arris of each monolith.
  const stripHeight = height * 0.76;
  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, stripHeight, 0.045),
    new THREE.MeshStandardMaterial({ color: 0x000000, emissive: NEON.orange, emissiveIntensity: 4.2, toneMapped: false }),
  );
  strip.position.set(x - Math.sign(x) * (width / 2 + 0.035), height * 0.5, z - Math.sign(z) * 0.08);
  strip.rotation.z = Math.sign(x) * 0.13;
  strip.castShadow = false;
  strip.raycast = () => {};
  group.add(strip);

  const faceStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.065, stripHeight * 0.86, 0.045),
    strip.material,
  );
  faceStrip.position.set(x - Math.sign(x) * 0.24, height * 0.48, z - Math.sign(z) * (depth / 2 + 0.035));
  faceStrip.castShadow = false;
  faceStrip.raycast = () => {};
  group.add(faceStrip);


  return { object: group, colliderMesh: base };
}

function shearedBoxGeometry(width, height, depth, topX, topZ) {
  const geometry = new THREE.BoxGeometry(width, height, depth);
  geometry.translate(0, height / 2, 0);
  const positions = geometry.getAttribute('position');
  for (let i = 0; i < positions.count; i++) {
    if (positions.getY(i) > height * 0.99) {
      positions.setX(i, positions.getX(i) + topX);
      positions.setZ(i, positions.getZ(i) + topZ);
    }
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

function createDoor() {
  const group = new THREE.Group();
  const frame = mesh(new THREE.BoxGeometry(1.55, 2.65, 0.16), blackenedSteel);
  frame.position.set(0, 1.325, 0);
  const slab = mesh(new THREE.BoxGeometry(1.28, 2.42, 0.09), materials.gunmetal);
  slab.position.set(0, 1.21, 0.065);
  const seam = mesh(new THREE.BoxGeometry(0.025, 2.25, 0.018), materials.darkMetal);
  seam.position.set(0.28, 1.18, 0.118);
  const handle = mesh(new THREE.BoxGeometry(0.24, 0.045, 0.07), materials.brushedSteel);
  handle.position.set(0.43, 1.08, 0.15);

  const outlineMaterial = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: NEON.orange, emissiveIntensity: 2.6, toneMapped: false });
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.035, 0.025), outlineMaterial);
  top.position.set(0, 2.66, 0.1);
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.035, 2.65, 0.025), outlineMaterial);
  left.position.set(-0.775, 1.325, 0.1);
  const right = left.clone();
  right.position.x = 0.775;
  group.add(frame, slab, seam, handle, top, left, right);
  return group;
}

function createNeonSign(text, color) {
  const group = new THREE.Group();
  const { texture, draw } = neonSignTexture(text, `#${color.toString(16).padStart(6, '0')}`, {
    width: 3072,
    font: '"Courier New", monospace',
  });
  const letters = new THREE.Mesh(new THREE.PlaneGeometry(3.65, 0.58), createNeonSignMaterial(texture));
  letters.position.z = 0.026;
  letters.raycast = () => {};
  const backing = mesh(new THREE.BoxGeometry(3.9, 0.72, 0.035), blackenedSteel, { castShadow: false });
  backing.position.z = 0.004;
  const wash = new THREE.PointLight(color, 1.2, 4.5, 2);
  wash.position.set(0, 0, 0.55);
  group.add(backing, letters, wash);

  const ready = document.fonts.load('100px "Courier New"').then(draw).catch(() => {});
  return { object: group, ready };
}
