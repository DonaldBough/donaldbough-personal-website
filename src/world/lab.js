import * as THREE from 'three/webgpu';
import { createRoom } from './room.js';
import { createFloor } from './concrete.js';
import { createFloorOcclusion } from './floorOcclusion.js';
import { PROJECTOR_Z, ROOM } from './layout.js';
import { createLighting } from './lighting.js';
import { createShaftDust } from './shaftDust.js';
import { createGuitarCorner } from './props/guitar.js';
import { createPersonalPhotoWall } from './props/photos.js';
import { createTerminal } from './props/terminal.js';
import { createAwardsDisplay, createPurdueLaptop, createPurdueWall, createRug } from './props/keepsakeDisplays.js';
import { createBulletinBoard, createEntranceBench } from './props/entrance.js';
import { createRetroGaming } from './props/retroGaming.js';
import { createShelf } from './props/shelf.js';
import { createOscar } from './props/oscar.js';
import { createHologram } from './props/hologram.js';
import { createMusicCorner } from './props/musicCorner.js';
import { createLabDesk, createCoffeeStation, createPerimeterCounter, createProjectorStand, DESK_TOP } from './props/labDesk.js';

export function createLab(scene, renderer, { backend }) {
  const room = createRoom();
  scene.add(room.object);
  const windowLight = createLighting(scene, renderer);
  const dust = createShaftDust();
  scene.add(dust.object);
  const halfW = ROOM.width / 2;
  const halfD = ROOM.depth / 2;
  const sideCounter = createPerimeterCounter();
  const music = place(createMusicCorner(), [-0.63, DESK_TOP, 0.02], 0);
  const laptop = place(createPurdueLaptop(), [0.91, DESK_TOP, 0.04], 0.13);
  sideCounter.object.add(music.object, laptop.object);
  sideCounter.interactables.push(...music.interactables, ...laptop.interactables);

  const workbench = createLabDesk();
  const terminal = place(createTerminal({ backend }), [-2.43, DESK_TOP, -0.05], 0.07);
  workbench.object.add(terminal.object);
  workbench.interactables.push(...terminal.interactables);
  workbench.update = terminal.update;
  const props = [
    place(createProjectorStand(), [0, 0, PROJECTOR_Z], 0),
    place(createHologram(), [0, 0.13, PROJECTOR_Z], 0),
    place(workbench, [halfW - 0.85, 0, -1.5], -Math.PI / 2),

    place(sideCounter, [4.7, 0, 0.9], -0.12),
    place(createCoffeeStation(), [-4.1, 0, 2.1], 0.10),
    place(createOscar(), [-2.8, 0, 2.8], 0.30),
    place(createGuitarCorner(), [2.15, 0, 0.2], -0.08),
    place(createRetroGaming(), [3.2, 0, 0.8], -0.10),
    place(createShelf(), [-halfW + 0.42, 0, -3.0], Math.PI / 2),
    place(createAwardsDisplay(), [-halfW + 0.012, 1.27, -7.0], Math.PI / 2),
    place(createPersonalPhotoWall(), [halfW - 0.03, 1.76, -8.2], -Math.PI / 2),
    place(createPurdueWall(), [halfW - 0.03, 1.73, -12.5], -Math.PI / 2),
    place(createBulletinBoard(), [halfW - 0.035, 1.53, 2.6], -Math.PI / 2),
    place(createEntranceBench(), [halfW - 0.36, 0, 10.2], -Math.PI / 2),
  ];
  for (const prop of props) scene.add(prop.object);
  scene.updateMatrixWorld(true);

  const colliders = [
    ...room.colliders,
    ...props.filter((prop) => prop.solid).map((prop) => new THREE.Box3().setFromObject(prop.object)),
  ];
  const floorOcclusion = createFloorOcclusion(colliders);
  room.object.add(createFloor(floorOcclusion));
  scene.add(place(createRug(2.5, 1.7, floorOcclusion), [-2.9, 0, 2.5], 0.10).object);
  const interactables = props.flatMap((prop) => prop.interactables);
  const animated = props.filter((prop) => prop.update);
  const loading = Promise.allSettled([room.ready, ...props.map((prop) => prop.ready)].filter(Boolean));

  function update(dt, elapsed, context) {
    dust.update(elapsed);
    for (const prop of animated) prop.update(dt, elapsed, context);
  }

  return {
    bounds: { minX: -halfW, maxX: halfW, minZ: -halfD, maxZ: halfD },
    spawn: { position: new THREE.Vector3(0, 0, 6.8), lookAt: new THREE.Vector3(0, 4.2, -17) },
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
