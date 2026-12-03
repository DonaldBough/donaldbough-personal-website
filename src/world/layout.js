export const ROOM = { width: 40, depth: 34, height: 18 };
export const NEON = { red: 0xff3a13, cyan: 0x1be4ff, cobalt: 0x346bff };
export const NEON_HEIGHT = 1.18;
export const WORKSTATION_Z = -5.0;
export const PROJECTOR_Z = WORKSTATION_Z - 1.22;
export const PIER = { x: 12.0, z: -8.4 };
export const CEILING_GRID = {
  x: [-20, -17.6, -11.7, -6.2, 0, 6.2, 11.7, 17.6, 20],
  z: [-17, -14.8, -10.7, -8.15, -4.45, 0.2, 4, 8, 12.5, 17],
};

// The coffers, floor spotlights, and raymarched shafts share the same apertures.
export const SHAFTS = [
  { columns: [3, 5], rows: [1, 3], target: [0, 0, PROJECTOR_Z], width: 4.25, spread: 1.65, intensity: 0.70 },
  { columns: [1, 2], rows: [1, 2], target: [-14.7, 0, -9.85], width: 2.02, spread: 0.94, intensity: 0.72 },
  { columns: [6, 7], rows: [1, 2], target: [14.7, 0, -9.85], width: 2.02, spread: 0.94, intensity: 0.72 },
].map(({ columns: [i, j], rows: [k, l], ...shaft }) => {
  const bounds = [CEILING_GRID.x[i], CEILING_GRID.x[j], CEILING_GRID.z[k], CEILING_GRID.z[l]];
  const [left, right, rear, front] = bounds;
  return { bounds, source: [(left + right) / 2, ROOM.height - 0.06, (rear + front) / 2], ...shaft };
});
