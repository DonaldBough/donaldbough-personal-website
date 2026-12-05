import * as THREE from 'three/webgpu';
import { createRoom } from './room.js';
import { createFloor } from './concrete.js';
import { createFloorOcclusion } from './floorOcclusion.js';
import { PROJECTOR_Z, ROOM } from './layout.js';
import { createLighting } from './lighting.js';
import { createWindowDust } from './windowDust.js';
import { createGuitarCorner } from './props/guitar.js';
import { createPersonalPhotoWall } from './props/photos.js';
import { createTerminal } from './props/terminal.js';
import { createAwardsDisplay, createPurdueLaptop, createPurdueWall, createRug } from './props/keepsakeDisplays.js';
import { createBulletinBoard, createEntranceBench } from './props/entrance.js';
import { createShelf } from './props/shelf.js';
import { createOscar } from './props/oscar.js';
import { createHologram } from './props/hologram.js';
import { createMusicCorner } from './props/musicCorner.js';
import { createLabDesk, createCoffeeStation, createPerimeterCounter, createProjectorStand, DESK_TOP } from './props/labDesk.js';

export function createLab(scene, renderer, { backend }) {
  const room = createRoom();
  scene.add(room.object);
  const windowLight = createLighting(scene, renderer);
  const dust = createWindowDust();
  scene.add(dust.object);
  const halfW = ROOM.width / 2;
  const halfD = ROOM.depth / 2;
  const sideCounter = createPerimeterCounter();
  const laptop = place(createPurdueLaptop(), [0, DESK_TOP, 0.04], 0.13);
  sideCounter.object.add(laptop.object);
  sideCounter.interactables.push(...laptop.interactables);
  const oscarPosition = [-4.25, 0, 0.18];

  const workbench = createLabDesk();
  const terminal = place(createTerminal({ backend }), [-1.15, DESK_TOP, -0.05], 0.07);
  workbench.object.add(terminal.object);
  workbench.interactables.push(...terminal.interactables);
  workbench.update = terminal.update;
  const westWall = Math.PI / 2;
  const eastWall = -Math.PI / 2;
  const props = [
    place(createProjectorStand(), [0, 0, PROJECTOR_Z], 0),
    place(createHologram(), [0, 0.13, PROJECTOR_Z], 0),

    // Coffee and listening counters leave the approach to the window open.
    place(createCoffeeStation(), [-halfW + 0.53, 0, -1.45], westWall),
    place(createOscar(), oscarPosition, 0.30),
    place(createMusicCorner(), [halfW - 0.55, 0, -1.36], eastWall),
    place(createGuitarCorner(), [halfW - 0.64, 0, 0.46], eastWall - 0.12),

    // The bench, family photos, and trophy case share a bay next to the books.
    place(createShelf(), [-halfW + 0.46, 0, 3.84], westWall),
    place(createAwardsDisplay(), [-halfW + 0.25, 1.47, 2.29], westWall),
    place(createPersonalPhotoWall(), [-halfW + 0.11, 2.27, 2.29], westWall),
    place(createEntranceBench(), [-halfW + 0.39, 0, 2.29], westWall),

    // Career displays lead into the working optics bench around the corner.
    place(sideCounter, [halfW - 0.49, 0, 2.23], eastWall),
    place(createPurdueWall(), [halfW - 0.26, 1.90, 2.23], eastWall),
    place(createBulletinBoard(), [halfW - 0.25, 1.90, 4.03], eastWall),
    place(workbench, [3.55, 0, halfD - 0.76], Math.PI),
  ];
  for (const prop of props) scene.add(prop.object);
  scene.updateMatrixWorld(true);

  const colliders = [
    ...room.colliders,
    ...props.filter((prop) => prop.solid).map((prop) => prop.collider
      ? prop.collider.clone().applyMatrix4(prop.object.matrixWorld)
      : new THREE.Box3().setFromObject(prop.object)),
  ];
  const floorOcclusion = createFloorOcclusion(colliders);
  room.object.add(createFloor(floorOcclusion));
  scene.add(place(createRug(1.65, 1.42, floorOcclusion), oscarPosition, 0).object);
  const interactables = props.flatMap((prop) => prop.interactables);
  const animated = props.filter((prop) => prop.update);
  const loading = Promise.allSettled([room.ready, ...props.map((prop) => prop.ready)].filter(Boolean));

  function update(dt, elapsed, context) {
    dust.update(elapsed);
    for (const prop of animated) prop.update(dt, elapsed, context);
  }

  return {
    bounds: { minX: -halfW, maxX: halfW, minZ: -halfD, maxZ: halfD },
    spawn: { position: new THREE.Vector3(0, 0, 4.4), lookAt: new THREE.Vector3(0, 2.45, -6) },
    windowLight,
    colliders,
    interactables,
    loading,
    update,
  };
}

function place(prop, [x, y, z], rotationY) {
  prop.object.position.set(x, y, z);
  prop.object.rotation.y = rotationY;
  return prop;
}
