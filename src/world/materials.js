import * as THREE from 'three/webgpu';
import { brushedMetalTextures } from './textures.js';

export const metalFinish = { ...brushedMetalTextures(), normalScale: new THREE.Vector2(0.32, 0.46) };

// A material describes how a surface reacts to light (color, roughness, metalness, emissive); textures can drive those values per pixel.
// One material can use several textures, such as map and emissiveMap on the floor.
export const materials = {
  frameWood: new THREE.MeshStandardMaterial({ color: 0x5b3a1f, roughness: 0.55 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xc89a4b, roughness: 0.3, metalness: 0.9 }),
  paintedMetal: new THREE.MeshStandardMaterial({ ...metalFinish, color: 0x3a3f4a, roughness: 0.64, metalness: 0.48 }),
  darkMetal: new THREE.MeshStandardMaterial({ ...metalFinish, color: 0x23272a, roughness: 0.56, metalness: 0.77 }),
  brushedSteel: new THREE.MeshStandardMaterial({ ...metalFinish, color: 0x9aa0a3, roughness: 0.46, metalness: 0.9 }),
  gunmetal: new THREE.MeshStandardMaterial({ ...metalFinish, color: 0x262a33, roughness: 0.47, metalness: 0.82 }),
  blackPlastic: new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.5 }),
  epoxyTop: new THREE.MeshStandardMaterial({ color: 0x1b1e1d, roughness: 0.3 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x6b4426, roughness: 0.55 }),
  cardboard: new THREE.MeshStandardMaterial({ color: 0x9c7a4f, roughness: 0.9 }),
  fabric: new THREE.MeshStandardMaterial({ color: 0x3a4a6b, roughness: 0.95 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xcfe8ff, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.25 }),
};

// Small helper: create a mesh that casts and receives shadows.
export function mesh(geometry, material, { castShadow = true, receiveShadow = true } = {}) {
  const m = new THREE.Mesh(geometry, material);
  m.castShadow = castShadow;
  m.receiveShadow = receiveShadow;
  return m;
}
