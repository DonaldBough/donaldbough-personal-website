import * as THREE from 'three/webgpu';
import { beveledBox } from '../beveledBox.js';
import { materials, mesh } from '../materials.js';
import { content } from '../../content.js';
import { createRetroGaming } from './retroGaming.js';
import { createMusicWall } from './musicWall.js';
import { createCounter } from './counter.js';
import { createAmp } from './guitar.js';

// Shared low console with open bays for the N64 and upright records.
export function createMusicCorner() {
  const worktopY = 0.74;
  const shelfY = 0.14;
  const { object, collider } = createCounter(2.8, worktopY, 0.88);
  object.name = 'Listening and gaming console';
  const panel = (dimensions, x, y, z, material) => {
    const part = mesh(beveledBox(dimensions, 0.008), material);
    part.position.set(x, y, z);
    object.add(part);
  };
  panel([2.50, 0.055, 0.68], 0, shelfY - 0.0275, 0, materials.paintedMetal);
  const bayHeight = worktopY - 0.105 - shelfY;
  for (const x of [-0.37, 0.42]) {
    panel([0.052, bayHeight, 0.68], x, shelfY + bayHeight / 2, 0, materials.gunmetal);
  }
  const sleeveFinishes = [0x42353f, 0x7a7467, 0x474c60].map(color =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.84 }));
  for (let i = 0; i < 12; i++) {
    const sleeve = mesh(new THREE.BoxGeometry(0.016, 0.31, 0.31), sleeveFinishes[i % sleeveFinishes.length]);
    sleeve.position.set(-0.13 + i * 0.026, shelfY + 0.155, 0.12 - (i % 3) * 0.014);
    object.add(sleeve);
  }

  const gaming = createRetroGaming(worktopY, shelfY);
  gaming.object.position.x = -0.78;
  const turntable = createTurntable();
  turntable.position.set(0.25, worktopY, 0.09);
  const amp = createAmp();
  amp.position.set(0.84, shelfY, 0.20);
  object.add(gaming.object, turntable, amp);
  const gallery = createMusicWall();
  gallery.object.position.set(0.73, 1.98, -0.43);
  object.add(gallery.object);

  return {
    object,
    interactables: [
      ...gaming.interactables, ...gallery.interactables,
      { object: turntable, ...content.musicCorner }, { object: amp, ...content.amp },
    ],
    solid: true,
    collider,
  };
}
function createTurntable() {
  const group = new THREE.Group();
  const plinthMaterial = new THREE.MeshStandardMaterial({ color: 0x3b2617, roughness: 0.42 });
  const black = new THREE.MeshStandardMaterial({ color: 0x101010, roughness: 0.32 });
  const metal = new THREE.MeshStandardMaterial({ color: 0xb9b7ad, metalness: 0.7, roughness: 0.25 });

  const plinth = mesh(new THREE.BoxGeometry(0.48, 0.07, 0.36), plinthMaterial);
  plinth.position.y = 0.035;
  const platter = mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.025, 40), metal);
  platter.position.set(-0.06, 0.085, 0);
  const record = mesh(new THREE.CylinderGeometry(0.132, 0.132, 0.009, 40), black);
  record.position.set(-0.06, 0.103, 0);
  const labelDisc = mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.011, 28), new THREE.MeshStandardMaterial({ color: 0xb78a33, roughness: 0.7 }));
  labelDisc.position.set(-0.06, 0.108, 0);
  group.add(plinth, platter, record, labelDisc);

  const pivot = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.035, 18), metal);
  pivot.position.set(0.16, 0.105, -0.11);
  const arm = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.25, 10), metal);
  arm.position.set(0.07, 0.12, -0.035);
  arm.rotation.set(Math.PI / 2, 0, -0.68);
  const needle = mesh(new THREE.BoxGeometry(0.025, 0.015, 0.035), black);
  needle.position.set(-0.01, 0.11, 0.045);
  group.add(pivot, arm, needle);
  return group;
}
