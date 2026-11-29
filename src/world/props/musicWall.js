import * as THREE from 'three/webgpu';
import { materials, mesh } from '../materials.js';
import { content } from '../../content.js';
import { NEON, halo } from '../neon.js';

const ALBUM_SIZE = 0.56;

// Three favorite records mounted as a visual-only vinyl wall.
export function createMusicWall() {
  const group = new THREE.Group();
  const loader = new THREE.TextureLoader();
  const interactables = [];

  content.albums.forEach((album, i) => {
    const record = createAlbumFrame();
    record.position.x = (i - (content.albums.length - 1) / 2) * 0.78;
    record.rotation.z = (i - 1) * 0.018;
    group.add(record);
    interactables.push({ object: record, title: album.title, body: album.body });

    loader.load(album.src, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;
      record.cover.material.map = texture;
      record.cover.material.needsUpdate = true;
    });
  });

  return { object: group, interactables };
}

function createAlbumFrame() {
  const group = new THREE.Group();
  const backlight = halo(ALBUM_SIZE + 0.3, ALBUM_SIZE + 0.3, NEON.magenta, { shape: 'spot', opacity: 0.24 });
  backlight.position.z = 0.002;
  const sleeve = mesh(new THREE.BoxGeometry(ALBUM_SIZE + 0.08, ALBUM_SIZE + 0.08, 0.035), materials.blackPlastic);
  sleeve.position.z = 0.02;
  const cover = new THREE.Mesh(
    new THREE.PlaneGeometry(ALBUM_SIZE, ALBUM_SIZE),
    new THREE.MeshStandardMaterial({ color: 0x202228, roughness: 0.55 }),
  );
  cover.position.z = 0.039;

  const vinyl = new THREE.Mesh(
    new THREE.CylinderGeometry(ALBUM_SIZE * 0.37, ALBUM_SIZE * 0.37, 0.012, 48),
    new THREE.MeshStandardMaterial({ color: 0x080808, roughness: 0.34, metalness: 0.2 }),
  );
  vinyl.rotation.x = Math.PI / 2;
  vinyl.position.set(ALBUM_SIZE * 0.35, 0, 0.043);

  group.add(backlight, sleeve, vinyl, cover);
  group.cover = cover;
  return group;
}
