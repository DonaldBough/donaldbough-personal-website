import * as THREE from 'three/webgpu';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { NEON } from './neon.js';
import { quality } from '../core/device.js';
import { ROOM } from './room.js';

// Legacy export used by the unused Midwestern exterior module.
export const SUN_DIRECTION = new THREE.Vector3(0.34, 1, 0.25).normalize();
export const SUN_COLOR = new THREE.Color(0x6f9dff);
export const PENDANT_COLOR = NEON.magenta;
export const WINDOW_SOURCES = [-3.8, 0, 3.8].map((x) => new THREE.Vector3(x, 4.25, -6.72));
export const WINDOW_LIGHT_DIRECTION = new THREE.Vector3(0, -0.34, 1).normalize();

export function createLighting(scene, renderer) {
  // Keep reflections dim so concrete, black steel and glossy floor stay moody rather than washed out.
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.13;

  scene.background = new THREE.Color(0x010208);
  scene.fog = new THREE.FogExp2(0x030514, 0.012);
  scene.add(new THREE.HemisphereLight(0x253d88, 0x260b1d, 0.13));

  // The panoramic window is the key light: cool parallel rays travel downward and forward into the room,
  // letting the V supports and props cast long shadows toward the visitor.
  const target = new THREE.Vector3(0.35, 0, 3.8);
  const sun = new THREE.DirectionalLight(SUN_COLOR, 1.0);
  sun.position.set(-2.8, 6.3, -13.5);
  sun.target.position.copy(target);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(quality.shadowMapSize * 2);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 2, far: 34 });
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.025;
  scene.add(sun, sun.target);

  // Secondary window-bay spotlights shape visible pools on the polished floor without replacing the directional shadows.
  for (const source of WINDOW_SOURCES) {
    const beam = new THREE.SpotLight(SUN_COLOR, 1.8, 18, 0.31, 0.48, 1.25);
    beam.position.copy(source);
    beam.target.position.set(source.x * 0.32, 0, 2.8);
    scene.add(beam, beam.target);
  }

  // The support tubes are emissive geometry; omitting discrete bounce lights avoids artificial round hotspots.

  // Warm practicals stay local to the personal artifacts: espresso at the left, CRT/turntable/guitar at the right.
  for (const [x, y, z, intensity] of [[-7.1, 1.35, -0.8, 1.4], [7.1, 1.35, -1.15, 1.1], [7.15, 1.2, 1.35, 0.85]]) {
    const practical = new THREE.PointLight(0xffd7a3, intensity, 3.4, 2);
    practical.position.set(x, y, z);
    scene.add(practical);
  }

  // Dim magenta fills high in the coffers reveal the concrete grid while preserving black negative space.
  for (const x of [-2.8, 2.8]) {
    const cofferFill = new THREE.PointLight(0xff4fc3, 2.1, 7.0, 2);
    cofferFill.position.set(x, ROOM.height - 1.4, 0.8);
    scene.add(cofferFill);
  }

  // Very restrained neutral front fill keeps nearby concrete tactile; the window remains dominant.
  const architecturalFill = new THREE.SpotLight(0xd6e2f0, 0.8, 13, 0.68, 0.82, 1.65);
  architecturalFill.position.set(0, 4.6, 5.8);
  architecturalFill.target.position.set(0, 2.1, -2.8);
  scene.add(architecturalFill, architecturalFill.target);

  // Cyan pool around the hologram projector and a cooler fill near the terminal wall.
  const cyanPositions = [new THREE.Vector3(0, 0.34, -3.65), new THREE.Vector3(7.15, 1.3, -0.4)];
  const cyanLights = cyanPositions.map((position, index) => {
    const light = new THREE.PointLight(NEON.cyan, index === 0 ? 2.3 : 0.75, 4.8, 2);
    light.position.copy(position);
    scene.add(light);
    return light;
  });

  function update(dt, elapsed) {
    // Almost imperceptible hologram power shimmer.
    cyanLights[0].intensity = 2.15 + Math.sin(elapsed * 5.7) * 0.08 + Math.sin(elapsed * 17.3) * 0.04;
  }

  return {
    update,
    sun,
    pendants: [],
    cyan: cyanPositions,
  };
}
