import * as THREE from 'three/webgpu';
import { materials, mesh } from './materials.js';
import { concreteTexture, polishedConcreteTexture, neonSignTexture, starfieldTexture, ringedPlanetTexture } from './textures.js';
import { NEON } from './neon.js';
import { createNeonBrightness, createNeonSignMaterial, createNeonTubeMaterial } from './neonMaterial.js';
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

  const concrete = concreteTexture([1, 1]);
  const wallMaterial = new THREE.MeshStandardMaterial({
    map: concrete.map,
    bumpMap: concrete.bumpMap,
    bumpScale: 0.75,
    color: 0xb4bec7,
    roughness: 0.86,
    metalness: 0.04,
    shadowSide: THREE.DoubleSide,
  });
  const darkConcrete = concreteTexture([1, 1], { seed: 35, dark: true });
  const pillarMaterial = new THREE.MeshStandardMaterial({
    map: darkConcrete.map,
    bumpMap: darkConcrete.bumpMap,
    bumpScale: 0.9,
    color: 0xd0d6dc,
    roughness: 0.9,
    metalness: 0.03,
  });

  const walls = [
    createObservationWall(width, [0, 0, -halfD], wallMaterial),
    createWall(width, [0, 0, halfD], Math.PI, wallMaterial, { slots: [-3.2, 3.2] }),
    createWall(depth, [-halfW, 0, 0], Math.PI / 2, wallMaterial, { slots: [-2.8, 2.8] }),
    createWall(depth, [halfW, 0, 0], -Math.PI / 2, wallMaterial, { slots: [-2.8, 2.8] }),
  ];
  group.add(...walls);

  const floorMaterial = createFloorMaterial(polishedConcreteTexture([2, 2]));
  const floor = mesh(new THREE.PlaneGeometry(width, depth), floorMaterial, { castShadow: false });
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);

  group.add(createCeiling(pillarMaterial), createPipes(), createSpaceVista());

  const pillarColliders = [];
  for (const side of [-1, 1]) {
    const support = createVSupport(side, pillarMaterial);
    group.add(support.object);
    pillarColliders.push(support.colliderMesh);
  }

  const door = createDoor();
  door.position.set(3.35, 0, halfD - 0.02);
  door.rotation.y = Math.PI;
  group.add(door);

  const sign = createNeonSign('Donaldbough.com', NEON.magenta);
  sign.object.position.set(0.15, 7.28, -halfD + 0.08);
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


function createObservationWall(width, [x, y, z], material) {
  const wall = new THREE.Group();
  wall.position.set(x, y, z);
  const { height } = ROOM;
  const openingWidth = 12.7;
  const bottom = 1.05;
  const top = 6.35;
  const sideWidth = (width - openingWidth) / 2;

  function panel(w, h, px, py) {
    const piece = mesh(new THREE.BoxGeometry(w, h, 0.18), material);
    piece.position.set(px, py, 0);
    wall.add(piece);
  }
  panel(sideWidth, height, -(openingWidth / 2 + sideWidth / 2), height / 2);
  panel(sideWidth, height, openingWidth / 2 + sideWidth / 2, height / 2);
  panel(openingWidth, bottom, 0, bottom / 2);
  panel(openingWidth, height - top, 0, (height + top) / 2);

  // Deep black steel frame and five tall window bays.
  const frameDepth = 0.16;
  for (const py of [bottom, top]) {
    const rail = mesh(new THREE.BoxGeometry(openingWidth + 0.18, 0.16, frameDepth), blackenedSteel, { castShadow: false });
    rail.position.set(0, py, 0.11);
    wall.add(rail);
  }
  for (const px of [-openingWidth / 2, openingWidth / 2]) {
    const jamb = mesh(new THREE.BoxGeometry(0.16, top - bottom, frameDepth), blackenedSteel, { castShadow: false });
    jamb.position.set(px, (top + bottom) / 2, 0.11);
    wall.add(jamb);
  }
  for (const px of [-3.8, -1.27, 1.27, 3.8]) {
    const mullion = mesh(new THREE.BoxGeometry(0.105, top - bottom, frameDepth), blackenedSteel, { castShadow: false });
    mullion.position.set(px, (top + bottom) / 2, 0.12);
    wall.add(mullion);
  }

  // A nearly invisible blue-tinted pane catches reflections without obscuring the planet.
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(openingWidth - 0.12, top - bottom - 0.12),
    new THREE.MeshStandardMaterial({
      color: 0x8ebdff,
      roughness: 0.05,
      metalness: 0.28,
      transparent: true,
      opacity: 0.09,
      depthWrite: false,
    }),
  );
  glass.position.set(0, (top + bottom) / 2, 0.045);
  glass.castShadow = false;
  glass.raycast = () => {};
  wall.add(glass);
  return wall;
}

function createSpaceVista() {
  const group = new THREE.Group();

  const stars = new THREE.Mesh(
    new THREE.PlaneGeometry(62, 31),
    new THREE.MeshBasicMaterial({ map: starfieldTexture(), fog: false }),
  );
  stars.position.set(0, 6.2, -32);
  stars.raycast = () => {};
  group.add(stars);

  const planetCenter = new THREE.Vector3(7.1, 4.15, -19.5);
  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(5.25, 72, 36),
    new THREE.MeshBasicMaterial({ map: ringedPlanetTexture(), color: 0xffffff, fog: false }),
  );
  planet.position.copy(planetCenter);
  planet.rotation.y = -0.55;
  planet.rotation.z = -0.08;
  planet.raycast = () => {};
  group.add(planet);

  // Nested translucent rings read as a Saturn-like system and are naturally depth-occluded by the planet.
  for (const [inner, outer, color, opacity] of [
    [6.0, 9.7, 0xaeb9bd, 0.25],
    [6.55, 7.35, 0x765f47, 0.25],
    [8.0, 9.25, 0xd4c7a8, 0.15],
  ]) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(inner, outer, 160),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, fog: false }),
    );
    ring.position.copy(planetCenter);
    ring.rotation.x = 1.42;
    ring.rotation.z = -0.17;
    ring.raycast = () => {};
    group.add(ring);
  }

  // Thin cool atmosphere rim.
  const rim = new THREE.Mesh(
    new THREE.SphereGeometry(5.34, 72, 36),
    new THREE.MeshBasicMaterial({ color: 0x6aa8ff, transparent: true, opacity: 0.075, side: THREE.BackSide, depthWrite: false, fog: false }),
  );
  rim.position.copy(planetCenter);
  rim.raycast = () => {};
  group.add(rim);
  return group;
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

  // Recessed magenta architectural slots: black reveals around a narrow luminous line.
  for (const slotX of slots) {
    const slot = createLightSlot(1.75 + (Math.abs(slotX) % 1.1), NEON.magenta);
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

  // The ceiling slab is deliberately punctured by three rectangular wells instead of using flat luminous decals.
  function slab(x, z, w, d) {
    const piece = mesh(new THREE.BoxGeometry(w, 0.16, d), material);
    piece.position.set(x, height + 0.08, z);
    group.add(piece);
  }
  slab(0, -6.275, width, 1.45);
  slab(0, 2.85, width, 8.3);
  slab(-6.825, -3.425, 2.35, 4.15);
  slab(6.825, -3.425, 2.35, 4.15);
  slab(-2.3375, -3.425, 1.525, 4.15);
  slab(2.3375, -3.425, 1.525, 4.15);
  // Narrow returns match the shallower side wells while leaving the center well fully open.
  for (const x of [-4.35, 4.35]) {
    slab(x, -5.3475, 2.5, 0.405);
    slab(x, -1.4975, 2.5, 0.395);
  }

  // Deep rectangular coffers. Their spacing leaves three large structural bays open over the central axis.
  for (const z of [-5.65, -1.25, 2.95, 5.75]) {
    const beam = mesh(new THREE.BoxGeometry(width, 0.52, 0.32), material);
    beam.position.set(0, height - 0.26, z);
    group.add(beam);
  }
  for (const x of [-6.35, -2.25, 2.25, 6.35]) {
    const beam = mesh(new THREE.BoxGeometry(0.34, 0.52, depth), material);
    beam.position.set(x, height - 0.26, 0);
    group.add(beam);
  }

  const wellMaterial = new THREE.MeshStandardMaterial({
    color: 0x02040a,
    emissive: 0x071326,
    emissiveIntensity: 0.16,
    roughness: 0.18,
    metalness: 0.05,
    toneMapped: false,
  });
  for (const [x, w, d] of [[-4.35, 2.5, 3.45], [0, 3.15, 4.1], [4.35, 2.5, 3.45]]) {
    group.add(createLightWell(x, w, d, wellMaterial));
  }
  return group;
}

function createLightWell(x, width, depth, wellMaterial) {
  const group = new THREE.Group();
  group.position.set(x, ROOM.height - 0.18, -3.42);

  const recessMaterial = new THREE.MeshStandardMaterial({
    color: 0x03060d,
    roughness: 0.94,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const depthRise = 0.74;
  const bottomX = width / 2;
  const bottomZ = depth / 2;
  const topX = width * 0.34;
  const topZ = depth * 0.34;
  const sides = [
    [[-bottomX, 0, -bottomZ], [bottomX, 0, -bottomZ], [topX, depthRise, -topZ], [-topX, depthRise, -topZ]],
    [[bottomX, 0, bottomZ], [-bottomX, 0, bottomZ], [-topX, depthRise, topZ], [topX, depthRise, topZ]],
    [[-bottomX, 0, bottomZ], [-bottomX, 0, -bottomZ], [-topX, depthRise, -topZ], [-topX, depthRise, topZ]],
    [[bottomX, 0, -bottomZ], [bottomX, 0, bottomZ], [topX, depthRise, topZ], [topX, depthRise, -topZ]],
  ];
  for (const corners of sides) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    geometry.computeVertexNormals();
    const wall = mesh(geometry, recessMaterial, { castShadow: false });
    group.add(wall);
  }

  // The source is smaller and higher than the ceiling mouth, creating a deep blue shaft rather than a painted rectangle.
  const source = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.68, depth * 0.68), wellMaterial);
  source.rotation.x = Math.PI / 2;
  source.position.y = depthRise + 0.015;
  source.castShadow = false;
  source.raycast = () => {};
  group.add(source);

  // Heavy black lip at the ceiling plane makes the recess legible from the spawn view.
  for (const z of [-bottomZ, bottomZ]) {
    const lip = mesh(new THREE.BoxGeometry(width + 0.26, 0.16, 0.13), blackenedSteel, { castShadow: false });
    lip.position.set(0, -0.015, z);
    group.add(lip);
  }
  for (const xOffset of [-bottomX, bottomX]) {
    const lip = mesh(new THREE.BoxGeometry(0.13, 0.16, depth + 0.26), blackenedSteel, { castShadow: false });
    lip.position.set(xOffset, -0.015, 0);
    group.add(lip);
  }
  return group;
}

function createVSupport(side, material) {
  const group = new THREE.Group();
  const apex = new THREE.Vector3(side * 3.75, 0.12, -0.75);
  const rearTop = new THREE.Vector3(side * 2.35, ROOM.height - 0.18, -6.05);
  const frontTop = new THREE.Vector3(side * 7.05, ROOM.height - 0.18, 5.95);
  const beams = [
    beamBetween(apex, rearTop, 0.88, 0.98, material),
    beamBetween(apex, frontTop, 0.88, 0.98, material),
  ];
  group.add(...beams);

  const foot = mesh(new THREE.BoxGeometry(1.55, 0.42, 1.35), material);
  foot.position.set(apex.x, 0.21, apex.z);
  group.add(foot);

  const neonMaterial = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: NEON.magenta, emissiveIntensity: 1.5, toneMapped: false });
  const inward = new THREE.Vector3(-side * 0.468, 0, 0);
  const recessOffset = new THREE.Vector3(-side * 0.452, 0, 0);
  for (const top of [rearTop, frontTop]) {
    const recess = beamBetween(
      apex.clone().add(recessOffset).add(new THREE.Vector3(0, 0.16, 0)),
      top.clone().add(recessOffset).add(new THREE.Vector3(0, -0.08, 0)),
      0.09, 0.026, blackenedSteel,
    );
    recess.castShadow = false;
    group.add(recess);
    const strip = beamBetween(
      apex.clone().add(inward).add(new THREE.Vector3(0, 0.16, 0)),
      top.clone().add(inward).add(new THREE.Vector3(0, -0.08, 0)),
      0.034, 0.038, neonMaterial,
    );
    strip.castShadow = false;
    strip.raycast = () => {};
    group.add(strip);
  }
  return { object: group, colliderMesh: foot };
}

function beamBetween(start, end, width, depth, material) {
  const direction = end.clone().sub(start);
  const length = direction.length();
  const beam = mesh(new THREE.BoxGeometry(width, length, depth), material);
  beam.position.copy(start).add(end).multiplyScalar(0.5);
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  return beam;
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

  const outlineMaterial = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: NEON.magenta, emissiveIntensity: 2.6, toneMapped: false });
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
  const { texture, draw } = neonSignTexture(text, `#${color.toString(16).padStart(6, '0')}`);
  const letters = new THREE.Mesh(new THREE.PlaneGeometry(6.25, 1.04), createNeonSignMaterial(texture));
  letters.position.z = 0.032;
  letters.raycast = () => {};
  const backing = mesh(new THREE.BoxGeometry(6.55, 1.18, 0.035), blackenedSteel, { castShadow: false });
  backing.position.z = 0.002;

  // Real curved neon tube geometry supplies a physical cursive flourish beneath the shader-lit script letters.
  const flourishCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.05, -0.48, 0.05),
    new THREE.Vector3(-2.35, -0.67, 0.05),
    new THREE.Vector3(-0.8, -0.55, 0.05),
    new THREE.Vector3(0.65, -0.66, 0.05),
    new THREE.Vector3(2.15, -0.58, 0.05),
    new THREE.Vector3(3.02, -0.42, 0.05),
  ]);
  const flourish = new THREE.Mesh(
    new THREE.TubeGeometry(flourishCurve, 80, 0.018, 10, false),
    createNeonTubeMaterial(color, 6.1, createNeonBrightness(23)),
  );
  flourish.raycast = () => {};

  const wash = new THREE.PointLight(color, 2.4, 6.5, 2);
  wash.position.set(0, -0.05, 0.75);
  group.add(backing, letters, flourish, wash);

  const ready = document.fonts.load('100px "Yellowtail"').then(draw).catch(draw);
  return { object: group, ready };
}
