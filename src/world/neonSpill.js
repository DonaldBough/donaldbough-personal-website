import { Color, MeshStandardNodeMaterial, Vector3 } from 'three/webgpu';
import { IrradianceNode, mix, normalWorldGeometry, positionWorld, smoothstep, uniform, vec3 } from 'three/tsl';
import { neonEndMask } from './neonMaterial.js';

export function createNeonSpill(tube, length, color, { brightness, endBrightness }) {
  const center = uniform(new Vector3()).onRenderUpdate((_, node) =>
    node.value.set(0, 0, 0.10).applyMatrix4(tube.matrixWorld));
  const axis = uniform(new Vector3()).onRenderUpdate((_, node) =>
    node.value.setFromMatrixColumn(tube.matrixWorld, 0).normalize());

  // Use the nearest point on the tube to keep the wash continuous along its length.
  const along = positionWorld.sub(center).dot(axis).clamp(-length / 2, length / 2).toVar();
  const offset = center.add(axis.mul(along)).sub(positionWorld).toVar();
  const distance = offset.length().toVar();
  const facing = smoothstep(0, 0.16, normalWorldGeometry.dot(offset).div(distance.max(0.01)));
  const falloff = smoothstep(0, 1.25, distance).oneMinus().pow(2);
  const segment = endBrightness ? mix(1, endBrightness.toVarying(), neonEndMask(along.div(length))) : 1;

  return uniform(new Color(color)).mul(24).mul(falloff).mul(facing).mul(brightness.toVarying()).mul(segment);
}

// A dynamic light map: keep the spill in lighting, out of the emissive bloom pass.
export class NeonSpillMaterial extends MeshStandardNodeMaterial {
  constructor(parameters, ...sources) {
    super(parameters);
    this.spillNode = vec3(0).add(...sources);
  }

  addSpill(...sources) {
    this.spillNode = this.spillNode.add(...sources);
  }

  setupLightMap() {
    return new IrradianceNode(this.spillNode);
  }
}
