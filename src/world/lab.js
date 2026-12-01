import * as THREE from 'three/webgpu';
import { createRoom, ROOM } from './room.js';
import { createLighting } from './lighting.js';
import { createOutdoors } from './outdoors.js';
import { createGuitarCorner } from './props/guitar.js';
import { createPhotoWall } from './props/photos.js';
import { createEspressoBar } from './props/espressoBar.js';
import { createTerminal } from './props/terminal.js';
import { createBackBar, createCafeTable, createChalkboard, createFloatingShelves, createPurdueCorner, createPurduePennant, createRug, createStools } from './props/store.js';
import { createWeightPlates } from './props/keepsakes.js';
import { createShelf } from './props/shelf.js';
import { createOscar } from './props/oscar.js';
import { createHologram } from './props/hologram.js';
import { createArnold } from './props/arnold.js';
import { createMusicWall } from './props/musicWall.js';

// Assembles the coffee studio: the room, the view outside, its lighting, and where each prop sits.
// Every prop returns { object, interactables, update?, solid? }.
export function createLab(scene, renderer, { backend }) {
  const room = createRoom();
  scene.add(room.object);
  const lighting = createLighting(scene, renderer);
  const outdoors = createOutdoors();
  scene.add(outdoors.object);

  const halfW = ROOM.width / 2;
  const halfD = ROOM.depth / 2;

  const hologram = place(createHologram(), [2.1, 0, -1.5], 0);
  const props = [
    place(createPhotoWall(), [0, 1.75, -halfD + 0.005], 0),
    place(createEspressoBar(), [0.3, 0, -1.4], 0),
    place(createBackBar(), [0.3, 0, -halfD + 0.3], 0),
    place(createChalkboard(), [-3.2, 1.65, -halfD + 0.03], 0),
    place(createFloatingShelves(), [3.3, 1.35, -halfD + 0.005], 0),
    place(createStools(), [0, 0, -0.6], 0),
    place(createTerminal({ backend }), [halfW - 0.45, 0, 0], -Math.PI / 2),
    place(createCafeTable(), [-4.7, 0, -3.1], 0),
    place(createPurdueCorner(), [-5.3, 0, 4.2], 2.1),
    place(createPurduePennant(), [-4.85, 1.52, halfD - 0.022], Math.PI),
    place(createWeightPlates(), [-3.85, 0, halfD - 0.11], Math.PI),
    place(createRug(2.4, 1.6), [-2.2, 0, 1.6], 0.6),
    hologram,
    place(createArnold(), [0.3, 0, -2.15], 0),
    place(createGuitarCorner(), [halfW - 0.7, 0, 2.6], -Math.PI / 2 - 0.4),
    place(createShelf(), [halfW - 0.3, 0, -2.6], -Math.PI / 2),
    place(createOscar(), [-2.2, 0, 1.6], 0.6),
    place(createMusicWall(), [-1.7, 1.75, halfD - 0.005], Math.PI),
  ];
  props.forEach((prop) => scene.add(prop.object));

  const spawn = { position: new THREE.Vector3(0.5, 0, 3.8), lookAt: new THREE.Vector3(0.3, 1.4, -2) };
  scene.updateMatrixWorld(true);

  // Solid props block the player using their world-space bounding boxes.
  const colliders = props.filter((p) => p.solid).map((p) => new THREE.Box3().setFromObject(p.object));

  const interactables = [...room.interactables, ...props.flatMap((p) => p.interactables)];
  const updatable = props.filter((p) => p.update);

  function update(dt, elapsed, context) {
    lighting.update(dt, elapsed);
    updatable.forEach((p) => p.update(dt, elapsed, context));
  }

  return {
    colliders,
    interactables,
    update,
    loading: Promise.allSettled([room.ready, outdoors.ready, ...props.map((p) => p.ready)].filter(Boolean)),
    fogLights: { sun: lighting.sun, pendants: lighting.pendants },
    bounds: { minX: -halfW, maxX: halfW, minZ: -halfD, maxZ: halfD },
    spawn,
  };
}

function place(prop, [x, y, z], rotationY) {
  prop.object.position.set(x, y, z);
  prop.object.rotation.y = rotationY;
  return prop;
}
