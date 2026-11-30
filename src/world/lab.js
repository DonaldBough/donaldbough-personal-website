import * as THREE from 'three/webgpu';
import { createRoom, ROOM } from './room.js';
import { createLighting } from './lighting.js';
import { createTerminalStation } from './props/terminals.js';
import { createGuitarCorner } from './props/guitar.js';
import { createPhotoWall } from './props/photos.js';
import { createLabBench } from './props/labBench.js';
import { createShelf } from './props/shelf.js';
import { createOscar } from './props/oscar.js';
import { createHologram } from './props/hologram.js';
import { createArnold } from './props/arnold.js';
import { createMusicWall } from './props/musicWall.js';

// Assembles the laboratory: the room, its lighting, and where each prop sits.
// Every prop returns { object, interactables, update?, solid? }.
export function createLab(scene, renderer, { backend }) {
  const room = createRoom();
  scene.add(room.object);
  const lighting = createLighting(scene, renderer);

  const halfW = ROOM.width / 2;
  const halfD = ROOM.depth / 2;

  const terminals = place(createTerminalStation({ backend }), [-halfW + 0.45, 0, -0.5], Math.PI / 2);
  room.addFloorSpill(terminals.spill);
  const hologram = place(createHologram(), [2.1, 0, -1.5], 0);
  const props = [
    terminals,
    place(createPhotoWall(), [0, 1.75, -halfD + 0.005], 0),
    place(createLabBench(), [0.3, 0, -1.4], 0),
    hologram,
    place(createArnold(), [0.3, 0, -2.15], 0),
    place(createGuitarCorner(), [halfW - 0.7, 0, 2.6], -Math.PI / 2 - 0.4),
    place(createShelf(), [halfW - 0.3, 0, -2.6], -Math.PI / 2),
    place(createOscar(), [-2.2, 0, 1.6], 0.6),
    place(createMusicWall(), [-1.7, 1.75, halfD - 0.005], Math.PI),
  ];
  props.forEach((prop) => scene.add(prop.object));

  const spawn = { position: new THREE.Vector3(0.5, 0, 3.8), lookAt: new THREE.Vector3(0.3, 1.4, -2) };
  scene.add(createEntranceTrack(spawn));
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
    loading: Promise.allSettled(props.map((p) => p.ready).filter(Boolean)),
    bounds: { minX: -halfW, maxX: halfW, minZ: -halfD, maxZ: halfD },
    spawn,
  };
}

function createEntranceTrack({ position, lookAt }) {
  const track = new THREE.Group();
  const direction = lookAt.clone().sub(position).setY(0).normalize();
  const chevron = new THREE.Shape()
    .moveTo(-0.24, -0.08).lineTo(0, 0.06).lineTo(0.24, -0.08)
    .lineTo(0.24, 0.015).lineTo(0, 0.155).lineTo(-0.24, 0.015).closePath();
  const geometry = new THREE.ShapeGeometry(chevron);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({ color: 0x76cbd8, toneMapped: false });

  for (let distance = 2.57; distance < 4.2; distance += 0.52) {
    const marker = new THREE.Mesh(geometry, material);
    marker.position.copy(position).addScaledVector(direction, distance).setY(0.003);
    marker.rotation.y = Math.atan2(-direction.x, -direction.z);
    track.add(marker);
  }
  return track;
}

function place(prop, [x, y, z], rotationY) {
  prop.object.position.set(x, y, z);
  prop.object.rotation.y = rotationY;
  return prop;
}
