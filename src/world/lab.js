import * as THREE from 'three/webgpu';
import { createRoom } from './room.js';
import { createFloor } from './concrete.js';
import { createFloorOcclusion } from './floorOcclusion.js';
import { ROOM } from './layout.js';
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
import { createLabDesk, createCoffeeStation, createProjectorStand, DESK_TOP } from './props/labDesk.js';

export function createLab(scene, renderer, { backend }) {
  const room = createRoom();
  scene.add(room.object);
  createLighting(scene, renderer);
  const dust = createShaftDust();
  scene.add(dust.object);
  const halfW = ROOM.width / 2;
  const halfD = ROOM.depth / 2;
  const deskZ = -2.88;

  const props = [
    place(createLabDesk(), [0, 0, deskZ], 0),
    place(createTerminal({ backend }), [-2.43, DESK_TOP, deskZ - 0.05], 0.07),
    place(createMusicCorner(), [0.1, DESK_TOP, deskZ + 0.05], 0),
    place(createPurdueLaptop(), [-1.07, DESK_TOP, deskZ + 0.15], -0.15),
    place(createProjectorStand(), [1.90, 0, deskZ - 1.22], 0),
    place(createHologram(), [1.90, 1.037, deskZ - 1.22], 0),

    place(createCoffeeStation(), [-5.12, 0, 4.18], Math.PI / 4),
    place(createOscar(), [-4.17, 0, 4.15], 0.98),
    place(createGuitarCorner(), [4.72, 0, 1.43], -0.43),
    place(createRetroGaming(), [halfW - 0.58, 0, -3.02], -Math.PI / 2),
    place(createShelf(), [-halfW + 0.42, 0, -1.10], Math.PI / 2),
    place(createAwardsDisplay(), [-halfW + 0.012, 1.27, -4.64], Math.PI / 2),
    place(createPersonalPhotoWall(), [halfW - 0.03, 1.76, -7.1], -Math.PI / 2),
    place(createPurdueWall(), [0.73, 1.73, -halfD + 0.03], 0),
    place(createBulletinBoard(), [halfW - 0.035, 1.53, -5.10], -Math.PI / 2),
    place(createEntranceBench(), [halfW - 0.36, 0, 5.25], -Math.PI / 2),
  ];
  for (const prop of props) scene.add(prop.object);
  scene.updateMatrixWorld(true);

  const colliders = [
    ...room.colliders,
    ...props.filter((prop) => prop.solid).map((prop) => new THREE.Box3().setFromObject(prop.object)),
  ];
  const occlusion = createFloorOcclusion(colliders);
  room.object.add(createFloor(occlusion));
  scene.add(place(createRug(6.5, 2.2, occlusion), [0, 0, deskZ + 1.15], 0).object);
  const interactables = props.flatMap((prop) => prop.interactables);
  const animated = props.filter((prop) => prop.update);
  const loading = Promise.allSettled(props.map((prop) => prop.ready).filter(Boolean));

  function update(dt, elapsed, context) {
    dust.update(elapsed);
    for (const prop of animated) prop.update(dt, elapsed, context);
  }

  return {
    bounds: { minX: -halfW, maxX: halfW, minZ: -halfD, maxZ: halfD },
    spawn: { position: new THREE.Vector3(-3.66, 0, 7.47), lookAt: new THREE.Vector3(-0.69, 2.38, -5.65) },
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
