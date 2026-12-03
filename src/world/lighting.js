import * as THREE from 'three/webgpu';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { NEON } from './neon.js';
import { quality } from '../core/device.js';
import { ROOM } from './room.js';

// Cobalt light entering through the ceiling aperture. The vector points from the room toward the light.
export const SUN_DIRECTION = new THREE.Vector3(0.34, 1, 0.25).normalize();
export const SUN_COLOR = new THREE.Color(0x245dff);
export const PENDANT_COLOR = NEON.orange;

export function createLighting(scene, renderer) {
  // Keep reflections dim so concrete, black steel and glossy floor stay moody rather than washed out.
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.16;

  scene.background = new THREE.Color(0x010207);
  scene.fog = new THREE.FogExp2(0x030716, 0.026);
  scene.add(new THREE.HemisphereLight(0x3558bd, 0x2b0b05, 0.46));

  const target = new THREE.Vector3(0.1, 0, -1.55);
  const sun = new THREE.DirectionalLight(SUN_COLOR, 11);
  sun.position.copy(target).addScaledVector(SUN_DIRECTION, 20);
  sun.target.position.copy(target);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(quality.shadowMapSize * 2);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 2, far: 34 });
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.025;
  scene.add(sun, sun.target);

  // Red-orange architectural strips already have emissive geometry in the room;
  // these small point lights provide local illumination and volumetric anchors.
  const stripPositions = [
    [-3.8, 2.32, -6.62], [0, 2.22, -6.62], [3.8, 2.52, -6.62],
    [-3.2, 2.22, 6.62], [3.2, 2.42, 6.62],
    [-7.62, 2.42, -2.8], [-7.62, 2.22, 2.8],
    [7.62, 2.42, -2.8], [7.62, 2.22, 2.8],
  ];
  const strips = stripPositions.flatMap(([x, y, z], index) => {
    if ([1, 5, 7].includes(index)) return [];
    const light = new THREE.PointLight(NEON.orange, index % 3 === 0 ? 5.2 : 4.0, 8.0, 2);
    light.position.set(x, y, z);
    scene.add(light);
    return [light];
  });


  // A broad theatrical cobalt wash below the aperture makes the shafts read on concrete
  // while the shadowed directional light still shapes the volumetric beam edges.
  const skylightWash = new THREE.SpotLight(SUN_COLOR, 18, 15, 0.56, 0.35, 1.35);
  skylightWash.position.set(0.4, ROOM.height - 0.35, -2.0);
  skylightWash.target.position.set(0, 0, -1.45);
  scene.add(skylightWash, skylightWash.target);


  // Warm base wash on the four concrete monoliths, like the red architectural bounce in the reference.
  for (const [x, z] of [[-4.65, -2.2], [4.65, -2.2], [-4.65, 2.2], [4.65, 2.2]]) {
    const grazing = new THREE.SpotLight(NEON.orange, 105, 11.5, 0.42, 0.68, 1.55);
    grazing.position.set(x * 0.78, 0.35, z * 0.78);
    grazing.target.position.set(x, 6.8, z);
    scene.add(grazing, grazing.target);
  }

  // Warm practicals give the workstation and personal artifacts material contrast without warming the whole room.
  for (const [x, y, z, intensity] of [[0.3, 1.45, -1.25, 4.2], [-7.1, 1.35, -1.7, 1.1], [7.1, 1.35, -0.55, 0.9]]) {
    const practical = new THREE.PointLight(0xffd7a3, intensity, 3.4, 2);
    practical.position.set(x, y, z);
    scene.add(practical);
  }

  // Cyan pool around the hologram projector and a cooler fill near the terminal wall.
  const cyanPositions = [new THREE.Vector3(0.3, 1.25, -2.45), new THREE.Vector3(7.15, 1.3, 0)];
  const cyanLights = cyanPositions.map((position, index) => {
    const light = new THREE.PointLight(NEON.cyan, index === 0 ? 2.3 : 0.75, 4.8, 2);
    light.position.copy(position);
    scene.add(light);
    return light;
  });

  const flickering = strips[4];
  let flickerTimer = 0;

  function update(dt, elapsed) {
    flickerTimer -= dt;
    if (flickerTimer <= 0) {
      const dipping = Math.random() < 0.42;
      flickering.intensity = dipping ? 0.18 + Math.random() * 0.25 : 1.05;
      flickerTimer = dipping ? 0.06 + Math.random() * 0.1 : 2.5 + Math.random() * 8;
    }

    // Almost imperceptible hologram power shimmer.
    cyanLights[0].intensity = 1.25 + Math.sin(elapsed * 5.7) * 0.08 + Math.sin(elapsed * 17.3) * 0.04;
  }

  return {
    update,
    sun,
    pendants: stripPositions.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    cyan: cyanPositions,
  };
}
