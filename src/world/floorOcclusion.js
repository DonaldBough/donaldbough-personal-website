import * as THREE from 'three/webgpu';
import { positionWorld, texture, vec2 } from 'three/tsl';
import { ROOM } from './layout.js';

// Bake static contact occlusion once from the same footprints that block player movement.
// Sampling in world space lets the concrete and the rug share the occlusion seamlessly.
export function createFloorOcclusion(colliders, surfaceY = 0) {
  const sizeX = 320;
  const sizeZ = 400;
  const metersX = ROOM.width / sizeX;
  const metersZ = ROOM.depth / sizeZ;
  const halfX = ROOM.width / 2;
  const halfZ = ROOM.depth / 2;
  const occlusion = new Float32Array(sizeX * sizeZ);
  for (let j = 0; j < sizeZ; j++) {
    for (let i = 0; i < sizeX; i++) {
      const distanceToWall = Math.min(i * metersX, (sizeX - 1 - i) * metersX,
        j * metersZ, (sizeZ - 1 - j) * metersZ);
      occlusion[j * sizeX + i] = 0.34 * (1 - THREE.MathUtils.smoothstep(distanceToWall, 0, 0.62));
    }
  }

  for (const { min, max } of colliders) {
    if (min.y > surfaceY + 0.12 || max.y < surfaceY) continue;
    const reach = 0.57;
    const x0 = Math.max(0, Math.floor((halfX + min.x - reach) / metersX));
    const x1 = Math.min(sizeX, Math.ceil((halfX + max.x + reach) / metersX));
    const z0 = Math.max(0, Math.floor((halfZ + min.z - reach) / metersZ));
    const z1 = Math.min(sizeZ, Math.ceil((halfZ + max.z + reach) / metersZ));
    for (let j = z0; j < z1; j++) {
      for (let i = x0; i < x1; i++) {
        const x = (i + 0.5) * metersX - halfX;
        const z = (j + 0.5) * metersZ - halfZ;
        const distance = Math.hypot(Math.max(min.x - x, x - max.x, 0), Math.max(min.z - z, z - max.z, 0));
        const contact = 0.36 * (1 - THREE.MathUtils.smoothstep(distance, 0, 0.19));
        const ambient = 0.20 * (1 - THREE.MathUtils.smoothstep(distance, 0, reach));
        const index = j * sizeX + i;
        occlusion[index] = Math.max(occlusion[index], contact + ambient);
      }
    }
  }

  const pixels = Uint8Array.from(occlusion, (amount) => Math.round((1 - amount) * 255));
  const map = new THREE.DataTexture(pixels, sizeX, sizeZ, THREE.RedFormat);
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  const uv = positionWorld.xz.div(vec2(ROOM.width, ROOM.depth)).add(0.5);
  return texture(map, uv).r;
}
