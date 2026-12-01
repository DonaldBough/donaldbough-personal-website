import * as THREE from 'three/webgpu';
import { materials, mesh } from '../materials.js';
import { photoPlaceholderTexture } from '../textures.js';
import { content } from '../../content.js';
import { label } from './keepsakes.js';

// A loose Jasper → Purdue → NYC gallery wall. Images are intentionally placeholders
// until real personal photos are selected; the arrangement is the finished part.
export function createPhotoWall() {
  const group = new THREE.Group();
  const interactables = [];

  const chapters = [
    {
      key: 'historyJasper', caption: 'JASPER', x: -0.92, y: 0.08, w: 0.56, h: 0.42, seed: 21, brass: false,
      small: { x: -0.6, y: -0.34, w: 0.32, h: 0.28, seed: 22 },
    },
    {
      key: 'historyPurdue', caption: 'PURDUE', x: -0.06, y: 0.22, w: 0.43, h: 0.35, seed: 23, brass: true,
      small: { x: 0.08, y: -0.22, w: 0.35, h: 0.28, seed: 24 },
    },
    {
      key: 'historyNyc', caption: 'NEW YORK', x: 0.84, y: 0.1, w: 0.58, h: 0.4, seed: 25, brass: false,
      small: { x: 1.18, y: -0.39, w: 0.31, h: 0.27, seed: 26 },
    },
  ];

  for (const chapter of chapters) {
    const frame = createGalleryFrame(chapter.w, chapter.h, photoPlaceholderTexture(chapter.seed), chapter.brass);
    frame.position.set(chapter.x, chapter.y, 0);
    frame.rotation.z = chapter.x * 0.012;
    group.add(frame);
    interactables.push({ object: frame, ...content[chapter.key] });

    const small = createGalleryFrame(chapter.small.w, chapter.small.h, photoPlaceholderTexture(chapter.small.seed), !chapter.brass);
    small.position.set(chapter.small.x, chapter.small.y, 0.002);
    small.rotation.z = -chapter.x * 0.018;
    group.add(small);

    const caption = label(0.27, 0.065, [chapter.caption], { background: '#6f4b22', ink: '#ead7a6', font: 'bold 58px Georgia' });
    caption.position.set(chapter.x, chapter.y - chapter.h / 2 - 0.075, 0.018);
    group.add(caption);
  }

  return { object: group, interactables };
}

function createGalleryFrame(width, height, texture, brass = false) {
  const group = new THREE.Group();
  const frameMaterial = brass ? materials.brass : materials.frameWood;
  const border = mesh(new THREE.BoxGeometry(width + 0.075, height + 0.075, 0.035), frameMaterial);
  border.position.z = 0.012;
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(width + 0.026, height + 0.026), new THREE.MeshStandardMaterial({ color: 0xefe4cc, roughness: 0.9 }));
  mat.position.z = 0.032;
  const picture = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.5 }));
  picture.position.z = 0.034;
  group.add(border, mat, picture);
  return group;
}

// The original personal photo row, restored beneath the neon sign on the brick wall.
export function createPersonalPhotoWall() {
  const group = new THREE.Group();
  const loader = new THREE.TextureLoader();
  const interactables = [];
  const spacing = 1.0;
  const tilts = [-0.018, 0.012, -0.008];

  content.photos.forEach((photo, i) => {
    const material = new THREE.MeshStandardMaterial({ map: photoPlaceholderTexture(i), roughness: 0.4 });
    const frame = createPersonalFrame(material);
    frame.setAspect(4 / 3);
    frame.position.x = (i - (content.photos.length - 1) / 2) * spacing;
    frame.position.y = i % 2 === 0 ? 0 : 0.055;
    frame.rotation.z = tilts[i % tilts.length];

    loader.load(photo.src, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      material.map = texture;
      material.needsUpdate = true;
      frame.setAspect(texture.image.width / texture.image.height);
    });

    group.add(frame);
    interactables.push({ object: frame, title: photo.title, body: photo.body });
  });

  return { object: group, interactables };
}

function createPersonalFrame(pictureMaterial) {
  const frame = new THREE.Group();
  const border = mesh(new THREE.BoxGeometry(1, 1, 0.04), materials.frameWood);
  border.position.z = 0.02;
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xefe4cc, roughness: 0.9 }));
  mat.position.z = 0.043;
  const picture = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), pictureMaterial);
  picture.position.z = 0.044;
  frame.add(border, mat, picture);

  frame.setAspect = (aspect) => {
    const height = 0.42;
    const width = height * aspect;
    picture.scale.set(width, height, 1);
    mat.scale.set(width + 0.09, height + 0.09, 1);
    border.scale.set(width + 0.15, height + 0.15, 1);
  };
  return frame;
}
