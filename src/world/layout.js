export const ROOM = { width: 17, depth: 21, height: 7.8 };
export const NEON = { red: 0xff3a13, cyan: 0x1be4ff, cobalt: 0x346bff };
export const NEON_HEIGHT = 3.82;
export const LIGHT_WELL = { left: -0.57, right: 4.56, rear: -7.54, front: -1.10, depth: 1.42 };

// All three shafts enter the same ceiling opening. The floor pools and fog
// use these endpoints so the light appears to belong to the architecture.
export const SHAFTS = [
  { source: [0.60, 7.74, -2.68], target: [-2.80, 0, -5.4], width: 0.39, spread: 0.78, intensity: 1.05 },
  { source: [2.32, 7.74, -3.72], target: [-0.60, 0, -5.85], width: 0.53, spread: 0.96, intensity: 1.60 },
  { source: [3.55, 7.74, -5.13], target: [1.78, 0, -7.12], width: 0.38, spread: 0.81, intensity: 0.84 },
];
