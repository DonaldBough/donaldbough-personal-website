import * as THREE from 'three/webgpu';
import { materials, mesh } from '../materials.js';
import { photoPlaceholderTexture } from '../textures.js';
import { content } from '../../content.js';


// A compact row of personal photographs above the trophy case.
export function createPersonalPhotoWall() {
  const group = new THREE.Group();
  group.name = 'Personal photographs';
  const loader = new THREE.TextureLoader();
  const interactables = [];
  const spacing = 0.55;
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
  const border = mesh(new THREE.BoxGeometry(1, 1, 0.04), materials.gunmetal);
  border.position.z = 0.02;
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xefe4cc, roughness: 0.9 }));
  mat.position.z = 0.043;
  const picture = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), pictureMaterial);
  picture.position.z = 0.044;
  frame.add(border, mat, picture);

  frame.setAspect = (aspect) => {
    const height = 0.36;
    const width = height * aspect;
    picture.scale.set(width, height, 1);
    mat.scale.set(width + 0.09, height + 0.09, 1);
    border.scale.set(width + 0.15, height + 0.15, 1);
  };
  return frame;
}
