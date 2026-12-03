import * as THREE from 'three/webgpu';
import { createRoom, ROOM } from './room.js';
import { createLighting } from './lighting.js';
import { createGuitarCorner } from './props/guitar.js';
import { createPersonalPhotoWall, createPhotoWall } from './props/photos.js';
import { createTerminal } from './props/terminal.js';
import { createFloatingShelves, createPurdueWall } from './props/store.js';
import { createBulletinBoard } from './props/entrance.js';
import { createRetroGaming } from './props/retroGaming.js';
import { createShelf } from './props/shelf.js';
import { createOscar } from './props/oscar.js';
import { createHologram } from './props/hologram.js';
import { createMusicCorner } from './props/musicCorner.js';
import { createCoffeeStation } from './props/coffeeStation.js';

// Assembles the brutalist space observatory: one high concrete chamber, cinematic colored light,
// and personal artifacts arranged around the open floor rather than as café décor.
export function createLab(scene, renderer, { backend, onDrinkCollected, hasHeldDrink, isHeldDrinkFilling }) {
  const room = createRoom();
  scene.add(room.object);
  const lighting = createLighting(scene, renderer);

  const halfW = ROOM.width / 2;
  const halfD = ROOM.depth / 2;

  const props = [
    place(createHologram(), [0, 0, -3.65], 0),
    place(createCoffeeStation({ onDrinkCollected, hasHeldDrink, isHeldDrinkFilling }), [-halfW + 0.48, 0, -0.8], Math.PI / 2),
    place(createTerminal({ backend }), [halfW - 0.48, 0, -1.15], -Math.PI / 2),
    place(createRetroGaming(), [-halfW + 0.55, 0, -3.55], Math.PI / 2),
    place(createPurdueWall(), [halfW - 0.025, 2.18, -4.1], -Math.PI / 2),
    place(createFloatingShelves(), [-halfW + 0.025, 2.35, -4.35], Math.PI / 2),
    place(createPhotoWall(), [-1.35, 2.72, halfD - 0.025], Math.PI),
    place(createPersonalPhotoWall(), [-halfW + 0.025, 2.15, 1.8], Math.PI / 2),
    place(createBulletinBoard(), [4.85, 2.15, halfD - 0.035], Math.PI),
    place(createMusicCorner(), [halfW - 0.34, 0, 1.05], -Math.PI / 2),
    place(createGuitarCorner(), [halfW - 1.8, 0, -0.45], -Math.PI / 2 - 0.4),
    place(createShelf(), [halfW - 0.31, 0, -3.0], -Math.PI / 2),
    place(createOscar(), [-3.25, 0, 2.15], 0.6),
  ];
  props.forEach((prop) => scene.add(prop.object));

  const spawn = { position: new THREE.Vector3(0.55, 0, 5.65), lookAt: new THREE.Vector3(0, 2.9, -4.8) };
  scene.updateMatrixWorld(true);

  // Solid props and the slanted architectural plinths block the player using world-space boxes.
  const colliders = [
    ...room.colliders,
    ...props.filter((p) => p.solid).map((p) => new THREE.Box3().setFromObject(p.object)),
  ];

  const interactables = [...room.interactables, ...props.flatMap((p) => p.interactables)];
  const updatable = props.filter((p) => p.update);

  function update(dt, elapsed, context) {
    lighting.update(dt, elapsed);
    room.updatePlayerPosition(context.playerPosition);
    updatable.forEach((p) => p.update(dt, elapsed, context));
  }

  return {
    colliders,
    interactables,
    update,
    loading: Promise.allSettled([room.ready, ...props.map((p) => p.ready)].filter(Boolean)),
    fogLights: { sun: lighting.sun, pendants: lighting.pendants, cyan: lighting.cyan },
    bounds: { minX: -halfW, maxX: halfW, minZ: -halfD, maxZ: halfD },
    spawn,
  };
}

function place(prop, [x, y, z], rotationY) {
  prop.object.position.set(x, y, z);
  prop.object.rotation.y = rotationY;
  return prop;
}
