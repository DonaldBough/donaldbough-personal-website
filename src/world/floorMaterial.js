import { Color, Vector2 } from 'three/webgpu';
import { positionWorld, smoothstep, uniform, vec2 } from 'three/tsl';
import { NeonSpillMaterial } from './neonSpill.js';

const PULSE_INTERVAL = 3.25; // seconds between launches
const PULSE_SPEED = 4.6; // meters per second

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
  const origin = uniform(new Vector2());
  const age = uniform(PULSE_INTERVAL);
  const floorXZ = positionWorld.xz;
  const grid = tileGrid(floorXZ);

  const radius = age.mul(PULSE_SPEED);
  // Positive behind the wavefront and negative ahead of it.
  const behind = radius.sub(floorXZ.distance(origin));
  const crest = smoothstep(-0.18, -0.035, behind).mul(smoothstep(0.04, 0.22, behind).oneMinus());
  const wake = smoothstep(0, 0.16, behind).mul(smoothstep(0.22, 0.85, behind).oneMinus());
  const echo = smoothstep(0.08, 0.34, age)
    .mul(smoothstep(0.03, 0.17, behind.sub(0.9).abs()).oneMinus());
  const envelope = smoothstep(0, 0.13, age).mul(smoothstep(1.55, 3.05, age).oneMinus());

  const cyan = uniform(new Color(0x19e6ff));
  const blueWhite = uniform(new Color(0x83eaff));
  const idle = cyan.mul(grid).mul(0.25);
  const ripple = blueWhite.mul(crest).mul(grid.mul(5.0).add(0.18))
    .add(cyan.mul(wake.mul(1.5).add(echo.mul(2.0))).mul(grid));
  material.emissiveNode = idle.add(ripple.mul(envelope));

  let launchedAt = -PULSE_INTERVAL;
  function update(elapsed, { playerPosition, playerActive }) {
    // Keep each launch point fixed in the room, even while the player walks away.
    if (playerActive && elapsed - launchedAt >= PULSE_INTERVAL) {
      origin.value.set(playerPosition.x, playerPosition.z);
      launchedAt = elapsed;
    }
    age.value = elapsed - launchedAt;
  }

  return { material, update };
}
