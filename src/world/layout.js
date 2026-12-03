export const ROOM = { width: 17, depth: 21, height: 7.8 };
export const NEON = { red: 0xff3a13, cyan: 0x1be4ff, cobalt: 0x346bff };
export const NEON_HEIGHT = 3.82;

// All three shafts enter the same ceiling opening. The floor pools and fog
// use these endpoints so the light appears to belong to the architecture.
export const SHAFTS = [
  { source: [1.05, 7.72, -3.4], target: [-2.25, 0, -5.8], width: 0.43, spread: 1.22, intensity: 1.1 },
  { source: [2.15, 7.72, -3.65], target: [-0.5, 0, -5.95], width: 0.54, spread: 1.28, intensity: 1.35 },
  { source: [3.52, 7.72, -4], target: [1.4, 0, -6.15], width: 0.38, spread: 1.1, intensity: 0.74 },
];
