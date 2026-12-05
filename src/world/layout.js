export const ROOM = { width: 12, depth: 12, height: 5.4 };
export const NEON = { magenta: 0xff299d, cyan: 0x1be4ff, cobalt: 0x7aa9e8 };
export const NEON_HEIGHT = 1.18;
export const PROJECTOR_Z = -1.15;
export const OBSERVATION = { width: 11.2, bottom: 0.55, top: 3.6, panes: 8, signY: 4.45, signWidth: 6.6 };
export const WINDOW_LIGHT = { position: [-8, 8, -16], target: [0, 0, 2] };
export const WINDOW_LIGHT_DIRECTION = WINDOW_LIGHT.target.map((target, i) => target - WINDOW_LIGHT.position[i]);
export const WINDOW_APERTURE_Z = -ROOM.depth / 2 + 0.38;
export const PIER = { x: 4.45, z: -3.8 };
export const CEILING_GRID = {
  x: [-6, -4, -2, 0, 2, 4, 6],
  z: [-6, -4, -2, 0, 2, 4, 6],
};
