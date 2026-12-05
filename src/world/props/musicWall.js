import * as THREE from 'three/webgpu';
import { beveledBox } from '../beveledBox.js';
import { materials, mesh } from '../materials.js';
import { content } from '../../content.js';

const ALBUM_SIZE = 0.43;
const SPACING = 0.52;

// Framed records on a rail that rises from the back of the listening console.
export function createMusicWall(supportHeight) {
  const group = new THREE.Group();
  group.name = 'Album gallery';
  const loader = new THREE.TextureLoader();
  const interactables = [];
  const rail = mesh(beveledBox([1.52, 0.065, 0.055], 0.006), materials.darkMetal);
  rail.position.z = -0.033;
  group.add(rail);
  for (const x of [-0.21, 0.65]) {
    const post = mesh(beveledBox([0.042, supportHeight, 0.05], 0.006), materials.gunmetal);
    post.position.set(x, -supportHeight / 2, -0.045);
    group.add(post);
  }

  content.albums.forEach((album, i) => {
    const record = createAlbumFrame();
    record.position.x = (i - (content.albums.length - 1) / 2) * SPACING;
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
  const sleeve = mesh(beveledBox([ALBUM_SIZE + 0.034, ALBUM_SIZE + 0.034, 0.035], 0.005), materials.gunmetal);
  sleeve.position.z = 0.02;
  const cover = new THREE.Mesh(
    new THREE.PlaneGeometry(ALBUM_SIZE, ALBUM_SIZE),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  cover.position.z = 0.039;

  group.add(sleeve, cover);
  group.cover = cover;
  return group;
}
