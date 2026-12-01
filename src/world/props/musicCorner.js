import * as THREE from 'three/webgpu';
import { materials, mesh } from '../materials.js';
import { woodPlankTexture } from '../textures.js';
import { content } from '../../content.js';

// Low record cabinet, vintage turntable and naturally leaning album art.
// Local +z faces into the room; the guitar remains a separate interactive prop beside it.
export function createMusicCorner() {
  const group = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ map: woodPlankTexture({ planks: 5, light: 30, hue: 25, seed: 132, repeat: [1.6, 0.6] }), roughness: 0.64 });

  const cabinet = mesh(new THREE.BoxGeometry(1.5, 0.54, 0.42), wood);
  cabinet.position.y = 0.29;
  const top = mesh(new THREE.BoxGeometry(1.58, 0.055, 0.48), materials.frameWood);
  top.position.y = 0.59;
  group.add(cabinet, top);

  const opening = mesh(new THREE.BoxGeometry(1.36, 0.27, 0.025), new THREE.MeshStandardMaterial({ color: 0x1b120b, roughness: 0.9 }));
  opening.position.set(0, 0.27, 0.216);
  group.add(opening);
  const sleeveColors = [0x9b3430, 0x2e4d68, 0xc5a45a, 0x364b34, 0x8e5b35, 0x222222, 0xd7cfba];
  for (let i = 0; i < 22; i++) {
    const sleeve = mesh(new THREE.BoxGeometry(0.035, 0.23, 0.018), new THREE.MeshStandardMaterial({ color: sleeveColors[i % sleeveColors.length], roughness: 0.8 }), { castShadow: false });
    sleeve.position.set(-0.61 + i * 0.058, 0.27, 0.235);
    sleeve.rotation.z = (Math.sin(i * 1.7) * 0.025);
    group.add(sleeve);
  }

  const turntable = createTurntable();
  turntable.position.set(-0.39, 0.62, 0.02);
  group.add(turntable);

  const interactables = [{ object: turntable, ...content.musicCorner }];
  const loader = new THREE.TextureLoader();
  content.albums.forEach((album, i) => {
    const albumObject = createAlbumDisplay(0.29);
    albumObject.position.set(0.17 + i * 0.25, 0.79, -0.13 - i * 0.006);
    albumObject.rotation.x = -0.13;
    albumObject.rotation.z = (i - 1) * 0.025;
    group.add(albumObject);
    interactables.push({ object: albumObject, title: album.title, body: album.body });
    loader.load(album.src, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;
      albumObject.cover.material.map = texture;
      albumObject.cover.material.needsUpdate = true;
    });
  });

  return { object: group, interactables, solid: true };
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

function createAlbumDisplay(size) {
  const group = new THREE.Group();
  const sleeve = mesh(new THREE.BoxGeometry(size + 0.025, size + 0.025, 0.018), materials.frameWood);
  const cover = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  cover.position.z = 0.011;
  group.add(sleeve, cover);
  group.cover = cover;
  return group;
}
