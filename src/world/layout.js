export const ROOM = { width: 24, depth: 34, height: 18 };
export const NEON = { red: 0xff3a13, cyan: 0x1be4ff, cobalt: 0x346bff };
export const NEON_HEIGHT = 3.25;
export const WORKSTATION_Z = -5.25;
export const PROJECTOR_Z = WORKSTATION_Z - 1.22;
export const PIER = { x: 6.05, z: WORKSTATION_Z - 0.65 };
export const LIGHT_WELL = { left: -3.45, right: 3.45, rear: PROJECTOR_Z - 2.1, front: PROJECTOR_Z + 2.5, depth: 1.42 };

// All three shafts enter the same ceiling opening. The floor pools and fog
// use these endpoints so the light appears to belong to the architecture.
export const SHAFTS = [
  { source: [0, ROOM.height - 0.06, PROJECTOR_Z], target: [0, 0, PROJECTOR_Z], width: 1.53, spread: 2.62, intensity: 1.42 },
  ...[-1, 1].map(side => ({
    source: [side * 1.68, ROOM.height - 0.06, PROJECTOR_Z],
    target: [side * 2.10, 0, PROJECTOR_Z], width: 0.46, spread: 0.62, intensity: 0.24,
  })),
];
