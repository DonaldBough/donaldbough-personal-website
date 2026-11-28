import { Color } from 'three/webgpu';
import { mix, positionWorld, smoothstep, time, uniform, vec2 } from 'three/tsl';
import { NeonSpillMaterial } from './neonSpill.js';

const PULSE_PERIOD = 8; // seconds for one brightening and dimming cycle

function tileGrid(floorXZ) {
  // Fold each half-meter cell around its nearest seam. Either axis can draw a line.
  const cells = floorXZ.div(0.5);
  const seamDistance = cells.add(0.5).fract().sub(0.5).abs();
  const halfWidth = vec2(0.018);
  // Widen and dim seams that are smaller than a pixel to reduce shimmer in the distance.
  const pixel = cells.fwidth().mul(0.65).max(0.001);
  const coverage = smoothstep(halfWidth, halfWidth.add(pixel), seamDistance)
    .oneMinus().mul(halfWidth.div(pixel.max(halfWidth)));
  return coverage.x.max(coverage.y);
}

export function createFloorMaterial(map, ...spillSources) {
  const material = new NeonSpillMaterial({ map, roughness: 0.15, metalness: 0.5 }, ...spillSources);
  const cyan = uniform(new Color(0x19e6ff));
  // One clock for every seam. Cosine eases into and out of each end of the dimmer range.
  const phase = time.mul(2 * Math.PI / PULSE_PERIOD);
  const pulse = phase.cos().oneMinus().mul(0.5);
  const brightness = mix(0.22, 0.60, pulse);
  material.emissiveNode = cyan.mul(tileGrid(positionWorld.xz)).mul(brightness);
  return material;
}
