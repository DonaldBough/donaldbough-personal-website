import { Color, MeshStandardNodeMaterial, Vector3 } from 'three/webgpu';
import { mix, positionWorld, smoothstep, time, uniform, vec2, vec3 } from 'three/tsl';

const PULSE_PERIOD = 8;

function tileGrid(floorXZ) {
  const cells = floorXZ.div(2.0);
  const seamDistance = cells.add(0.5).fract().sub(0.5).abs();
  const halfWidth = vec2(0.006);
  const pixel = cells.fwidth().mul(0.65).max(0.001);
  const coverage = smoothstep(halfWidth, halfWidth.add(pixel), seamDistance)
    .oneMinus().mul(halfWidth.div(pixel.max(halfWidth)));
  return coverage.x.max(coverage.y);
}

// Polished concrete with a restrained cyan technical grid and a slow magenta pulse
// radiating through the room. The emissive term feeds the selective bloom pass.
export function createFloorMaterial(map) {
  const material = new MeshStandardNodeMaterial({
    map,
    roughness: 0.48,
    metalness: 0.08,
  });

  const playerPosition = uniform(new Vector3(0, 0, 4));
  const cyan = uniform(new Color(0x19e6ff));
  const magenta = uniform(new Color(0xff2ea6));
  const grid = tileGrid(positionWorld.xz);
  const phase = time.mul(2 * Math.PI / PULSE_PERIOD);
  const distance = positionWorld.xz.sub(playerPosition.xz).length();
  const travelingPulse = distance.mul(1.35).sub(phase).sin().mul(0.5).add(0.5).pow(12);
  const baseGlow = mix(0.0015, 0.006, phase.cos().oneMinus().mul(0.5));

  material.emissiveNode = vec3(0)
    .add(cyan.mul(grid).mul(baseGlow))
    .add(magenta.mul(grid).mul(travelingPulse).mul(0.012));
  material.userData.playerPosition = playerPosition;
  return material;
}
