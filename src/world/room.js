import * as THREE from 'three/webgpu';
import { materials, mesh } from './materials.js';
import { floorTexture, floorGlowTexture, wallTexture, wainscotTexture, ceilingTexture, neonSignTexture } from './textures.js';
import { NEON, neonStrip, halo } from './neon.js';
import { createNeonSignMaterial } from './neonMaterial.js';
import { NeonSpillMaterial } from './neonSpill.js';
import { content } from '../content.js';

// Room dimensions in meters. The origin is the center of the floor.
export const ROOM = { width: 12, depth: 10, height: 3.2, wainscotHeight: 1.2 };

export function createRoom() {
  const group = new THREE.Group();
  const { width, depth, height } = ROOM;

  // Four walls facing the room's interior.
  const walls = [
    [width, new THREE.Vector3(0, 0, -depth / 2), 0], // north
    [width, new THREE.Vector3(0, 0, depth / 2), Math.PI, { stutteringCeiling: true }], // south
    [depth, new THREE.Vector3(-width / 2, 0, 0), Math.PI / 2], // west
    [depth, new THREE.Vector3(width / 2, 0, 0), -Math.PI / 2], // east
  ].map((args) => createWall(...args));

  const floor = mesh(
    new THREE.PlaneGeometry(width, depth),
    new NeonSpillMaterial({
      map: floorTexture([width / 2, depth / 2]),
      emissive: 0xffffff,
      emissiveMap: floorGlowTexture([width / 2, depth / 2]),
      emissiveIntensity: 0.25,
      roughness: 0.15,
      metalness: 0.5,
    }, ...walls.map(({ floorSpill }) => floorSpill)),
    { castShadow: false },
  );
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);

  const ceiling = mesh(
    new THREE.PlaneGeometry(width, depth),
    new NeonSpillMaterial(
      { map: ceilingTexture([width / 1.2, depth / 1.2]), roughness: 0.7 },
      ...walls.map(({ ceilingSpill }) => ceilingSpill),
    ),
    { castShadow: false },
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = height;
  group.add(ceiling);

  group.add(...walls.map(({ object }) => object), createPipes());

  const { object: door, spill: doorSpill } = createDoor();
  door.position.set(3, 0, depth / 2);
  door.rotation.y = Math.PI;
  group.add(door);
  walls[1].addSpill(...doorSpill);

  const sign = createNeonSign('DONALDBOUGH.COM', NEON.magenta);
  sign.position.set(3, 2.8, depth / 2 - 0.02);
  sign.rotation.y = Math.PI;
  group.add(sign);

  return {
    object: group,
    interactables: [{ object: door, ...content.door }],
    addFloorSpill: (...sources) => floor.material.addSpill(...sources),
  };
}

function createWall(length, position, rotation, { stutteringCeiling = false } = {}) {
  const { height, wainscotHeight } = ROOM;
  const wall = new THREE.Group();
  wall.position.copy(position);
  wall.rotation.y = rotation;

  const { object: floorNeon, spill: floorSpill } = neonStrip(length, NEON.cyan);
  floorNeon.position.y = 0.135;
  const { object: ceilingNeon, spill: ceilingSpill } = neonStrip(length, NEON.magenta, { stuttering: stutteringCeiling });
  ceilingNeon.position.y = height - 0.04;

  const upperHeight = height - wainscotHeight;
  const upper = mesh(
    new THREE.PlaneGeometry(length, upperHeight),
    new NeonSpillMaterial({ map: wallTexture([length / 2, upperHeight / 2]), roughness: 0.5, metalness: 0.5 }, ceilingSpill),
    { castShadow: false },
  );
  upper.position.y = wainscotHeight + upperHeight / 2;

  const lower = mesh(
    new THREE.PlaneGeometry(length, wainscotHeight),
    new NeonSpillMaterial({ map: wainscotTexture([length / 1.2, 1]), roughness: 0.4, metalness: 0.6 }, floorSpill),
    { castShadow: false },
  );
  lower.position.y = wainscotHeight / 2;

  // Trim strip between the panels, a baseboard, and neon along the floor and ceiling edges.
  const trim = mesh(new THREE.BoxGeometry(length, 0.05, 0.03), materials.darkMetal);
  trim.position.set(0, wainscotHeight, 0.015);
  const baseboard = mesh(new THREE.BoxGeometry(length, 0.12, 0.03), materials.blackPlastic);
  baseboard.position.set(0, 0.06, 0.015);

  wall.add(upper, lower, trim, baseboard, floorNeon, ceilingNeon);
  return {
    object: wall,
    floorSpill,
    ceilingSpill,
    addSpill: (...sources) => {
      upper.material.addSpill(...sources);
      lower.material.addSpill(...sources);
    },
  };
}

function createPipes() {
  const group = new THREE.Group();
  const { width, depth, height } = ROOM;
  const pipeGeometry = new THREE.CylinderGeometry(0.06, 0.06, width, 16);
  for (const [offset, radiusScale] of [[0.15, 1], [0.35, 0.6]]) {
    const pipe = mesh(pipeGeometry, materials.paintedMetal);
    pipe.scale.set(radiusScale, 1, radiusScale);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(0, height - 0.18, -depth / 2 + offset);
    group.add(pipe);

    // Brackets holding the pipe to the ceiling.
    for (let x = -width / 2 + 1; x < width / 2; x += 2) {
      const bracket = mesh(new THREE.BoxGeometry(0.04, 0.18, 0.04), materials.darkMetal);
      bracket.position.set(x, height - 0.09, -depth / 2 + offset);
      group.add(bracket);
    }
  }
  return group;
}

function createDoor() {
  const group = new THREE.Group();
  // Neon outline around the frame.
  const { object: top, spill: topSpill } = neonStrip(1.42, NEON.cyan, { haloHeight: 0.25 });
  top.position.set(0, 2.41, 0.06);
  group.add(top);
  const spill = [topSpill];
  for (const side of [-1, 1]) {
    const { object: edge, spill: edgeSpill } = neonStrip(2.4, NEON.cyan, { haloHeight: 0.25 });
    edge.rotation.z = Math.PI / 2;
    edge.position.set(side * 0.71, 1.2, 0.06);
    group.add(edge);
    spill.push(edgeSpill);
  }

  const frame = mesh(new THREE.BoxGeometry(1.4, 2.4, 0.12), materials.darkMetal);
  frame.position.set(0, 1.2, 0);
  const { color, roughness, metalness } = materials.paintedMetal;
  const slab = mesh(new THREE.BoxGeometry(1.2, 2.25, 0.08), new NeonSpillMaterial({ color, roughness, metalness }, ...spill));
  slab.position.set(0, 1.125, 0.05);
  const doorWindow = mesh(
    new THREE.PlaneGeometry(0.35, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x05080c, emissive: NEON.cyan, emissiveIntensity: 0.15, roughness: 0.1, metalness: 0.5 }),
  );
  doorWindow.position.set(0, 1.6, 0.095);
  const handle = mesh(new THREE.BoxGeometry(0.2, 0.04, 0.06), materials.brushedSteel);
  handle.position.set(0.42, 1.05, 0.12);

  group.add(frame, slab, doorWindow, handle);
  return { object: group, spill };
}

// Glowing lettering with a halo that flickers now and then.
function createNeonSign(text, color) {
  const group = new THREE.Group();
  const texture = neonSignTexture(text, color);
  const material = createNeonSignMaterial(texture);
  const letters = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.31), material);
  letters.position.z = 0.01;
  const glow = halo(2.6, 0.7, color, { shape: 'spot', opacity: 0.35 });
  group.add(glow, letters);

  return group;
}
