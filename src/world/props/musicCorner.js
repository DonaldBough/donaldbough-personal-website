import * as THREE from 'three/webgpu';
import { materials, mesh } from '../materials.js';
import { content } from '../../content.js';

// A turntable and album sleeves set out on the perimeter counter.
export function createMusicCorner() {
  const group = new THREE.Group();
  const turntable = createTurntable();
  turntable.position.set(-0.39, 0, 0.02);
  group.add(turntable);

  const interactables = [{ object: turntable, ...content.musicCorner }];
  const loader = new THREE.TextureLoader();
  content.albums.forEach((album, i) => {
    const albumObject = createAlbumDisplay(0.29);
    albumObject.position.set(0.02 + i * 0.29, 0.164, -0.13 - i * 0.006);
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

  return { object: group, interactables };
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
