import * as THREE from 'three/webgpu';
import { createRoom } from './room.js';
import { createFloor } from './concrete.js';
import { createFloorOcclusion } from './floorOcclusion.js';
import { createDais, DAIS_HEIGHT, daisGroundHeight } from './dais.js';
import { PROJECTOR_Z, ROOM, WORKSTATION_Z } from './layout.js';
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
  createLighting(scene, renderer);
  const dust = createShaftDust();
  scene.add(dust.object);
  const halfW = ROOM.width / 2;
  const halfD = ROOM.depth / 2;
  const sideCounter = createPerimeterCounter();
  const music = place(createMusicCorner(), [-0.63, DESK_TOP, 0.02], 0);
  const laptop = place(createPurdueLaptop(), [0.91, DESK_TOP, 0.04], 0.13);
  sideCounter.object.add(music.object, laptop.object);
  sideCounter.interactables.push(...music.interactables, ...laptop.interactables);

  const stageProps = [
    place(createLabDesk(), [0, DAIS_HEIGHT, WORKSTATION_Z], 0),
    place(createTerminal({ backend }), [-2.43, DAIS_HEIGHT + DESK_TOP, WORKSTATION_Z - 0.05], 0.07),
    place(createProjectorStand(), [0, DAIS_HEIGHT, PROJECTOR_Z], 0),
    place(createHologram(), [0, DAIS_HEIGHT + 1.037, PROJECTOR_Z], 0),
  ];
  const props = [
    ...stageProps,

    place(sideCounter, [-halfW + 0.50, 0, 2.1], Math.PI / 2),
    place(createCoffeeStation(), [halfW - 0.78, 0, -4.87], -Math.PI / 2),
    place(createOscar(), [halfW - 2.25, 0, -3.65], -0.8),
    place(createGuitarCorner(), [halfW - 0.78, 0, -3.52], -Math.PI / 2),
    place(createRetroGaming(), [-halfW + 0.72, 0, -5.3], Math.PI / 2),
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
  const deckOcclusion = createFloorOcclusion(colliders, DAIS_HEIGHT);
  const dais = createDais(deckOcclusion);
  room.object.add(dais.object, createFloor(createFloorOcclusion([...colliders, dais.footprint])));
  scene.add(place(createRug(6.5, 2.2, deckOcclusion), [0, DAIS_HEIGHT, WORKSTATION_Z - 1.05], 0).object);
  const interactables = props.flatMap((prop) => prop.interactables);
  const animated = props.filter((prop) => prop.update);
  const loading = Promise.allSettled(props.map((prop) => prop.ready).filter(Boolean));

  function update(dt, elapsed, context) {
    dust.update(elapsed);
    for (const prop of animated) prop.update(dt, elapsed, context);
  }

  return {
    bounds: { minX: -halfW, maxX: halfW, minZ: -halfD, maxZ: halfD },
    spawn: { position: new THREE.Vector3(0, 0, 12.3), lookAt: new THREE.Vector3(0, 5.80, PROJECTOR_Z) },
    groundHeight: daisGroundHeight,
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
