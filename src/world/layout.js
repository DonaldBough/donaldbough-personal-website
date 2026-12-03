export const ROOM = { width: 40, depth: 34, height: 18 };
export const NEON = { magenta: 0xff299d, cyan: 0x1be4ff, cobalt: 0x7aa9e8 };
export const NEON_HEIGHT = 1.18;
export const PROJECTOR_Z = 2.6;
export const OBSERVATION = { width: 36, bottom: 0.65, top: 10.2 };
export const WINDOW_LIGHT = { position: [-18, 20, -30], target: [1, 0, 6] };
export const PIER = { x: 12.0, z: -8.4 };
export const CEILING_GRID = {
  x: [-20, -17.6, -11.7, -6.2, 0, 6.2, 11.7, 17.6, 20],
  z: [-17, -14.8, -10.7, -8.15, -4.45, 0.2, 4, 8, 12.5, 17],
};

// Shafts enter through the observation window, parallel to its directional light.
export const SHAFTS = [-13, -4, 8].map(x => ({
  source: [x, 9.5, -ROOM.depth / 2 + 0.25],
  target: [x + 9.025, 0, 0.35],
  width: 2.7,
  spread: 1.1,
  intensity: x === -4 ? 0.11 : 0.22,
}));
