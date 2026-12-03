import * as THREE from 'three/webgpu';
import { float, time, uv, vec3 } from 'three/tsl';
import { content } from '../../content.js';
import { quality } from '../../core/device.js';
import { concreteFinish } from '../concrete.js';
import { materials, mesh, metalFinish } from '../materials.js';
import { beveledBox } from '../beveledBox.js';
import { createCoffeeAccessories, createCoffeeGrinder, createEspressoMachine } from './coffeeEquipment.js';
import { label } from './keepsakes.js';

export const DESK_TOP = 0.92;

export function createLabDesk() {
  const object = new THREE.Group();
  object.name = 'Main lab desk';
  const concrete = new THREE.MeshStandardMaterial({ ...concreteFinish([3.8, 1]), color: 0x85878b });
  const worktop = new THREE.MeshStandardMaterial({
    ...concreteFinish([3.8, 1]), color: 0x777982, roughness: 0.51, normalScale: new THREE.Vector2(0.43, 0.43),
  });
  const recess = new THREE.MeshStandardMaterial({ color: 0x141821, roughness: 0.78 });
  const trim = new THREE.MeshStandardMaterial({ ...metalFinish, color: 0x535857, metalness: 0.71, roughness: 0.48 });
  box(object, [6.46, 0.078, 1.22], [0, DESK_TOP - 0.039, 0], worktop, 0.014);
  box(object, [6.36, 0.019, 0.018], [0, 0.841, 0.59], trim);

  object.add(createDeskShell(concrete));

  // Keep the ventilation and equipment designation on the service side.
  for (const x of [-1.82, -0.92, 1.16]) {
    box(object, [0.72, 0.271, 0.035], [x, 0.31, -0.54], materials.gunmetal);
    box(object, [0.61, 0.191, 0.022], [x, 0.31, -0.562], recess);
    for (let i = 0; i < 7; i++) {
      const slat = box(object, [0.024, 0.18, 0.019], [x + (i - 3) * 0.084, 0.31, -0.578], trim);
      slat.rotation.y = 0.35;
    }
  }
  const designation = label(0.52, 0.092, ['OPTICS / 07'], {
    background: '#242932', ink: '#b9c6c8', font: 'bold 66px monospace',
  });
  designation.position.set(1.36, 0.73, -0.587);
  designation.rotation.y = Math.PI;
  object.add(designation);

  const lamp = createTaskLamp();
  lamp.position.set(-1.47, DESK_TOP, -0.43);
  object.add(lamp);

  const scope = createScope();
  scope.position.set(1.66, DESK_TOP, -0.17);
  scope.rotation.y = -0.07;
  object.add(scope);
  return { object, interactables: [], solid: true };
}

export function createProjectorStand() {
  const object = new THREE.Group();
  const slab = new THREE.MeshStandardMaterial({ ...concreteFinish(), color: 0x848a96 });
  box(object, [0.87, 0.093, 0.76], [0, 0.99, 0], materials.paintedMetal, 0.012);
  box(object, [0.83, 0.11, 0.72], [0, 0.055, 0], materials.gunmetal);
  box(object, [0.63, 0.84, 0.58], [0, 0.52, 0], slab);
  const status = new THREE.MeshStandardMaterial({ color: 0x001723, emissive: 0x37d7ff, emissiveIntensity: 0.68 });
  box(object, [0.66, 0.163, 0.608], [0, 0.80, 0], materials.darkMetal);
  for (const x of [-0.16, -0.083, 0.055]) {
    box(object, [0.027, 0.012, 0.008], [x, 0.81, 0.307], status);
  }
  return { object, interactables: [], solid: true };
}

function createDeskShell(concrete) {
  const baseY = 0.035;
  const topY = DESK_TOP - 0.073;
  const points = [
    [-2.79, baseY, 0.37], [-1.87, baseY, 0.53], [1.87, baseY, 0.53], [2.79, baseY, 0.37],
    [-3.17, topY, 0.57], [-1.18, topY, 0.61], [1.18, topY, 0.61], [3.17, topY, 0.57],
    [-2.79, baseY, -0.54], [2.79, baseY, -0.54], [-3.17, topY, -0.57], [3.17, topY, -0.57],
  ];
  const faces = [
    [0, 1, 4], [1, 5, 4], [1, 2, 6, 5], [2, 3, 7], [2, 7, 6],
    [8, 0, 4, 10], [3, 9, 11, 7], [9, 8, 10, 11],
  ];
  const positions = [];
  const uv = [];
  const geometry = new THREE.BufferGeometry();
  const endGrain = concrete.clone();
  endGrain.color.setHex(0xa0a0a2);
  for (const [index, [a, b, c, d]] of faces.entries()) {
    const triangles = d === undefined ? [a, b, c] : [a, b, c, a, c, d];
    geometry.addGroup(positions.length / 3, triangles.length, index === 1 || index === 4 ? 1 : 0);
    for (const vertex of triangles) {
      const [x, y, z] = points[vertex];
      positions.push(x, y, z);
      uv.push((index === 5 || index === 6 ? z : x) / 1.25, y);
    }
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  return mesh(geometry, [concrete, endGrain]);
}

export function createPerimeterCounter() {
  const object = new THREE.Group();
  const concrete = new THREE.MeshStandardMaterial({ ...concreteFinish([2, 1]), color: 0x75767c });
  box(object, [3, 0.10, 0.76], [0, DESK_TOP - 0.05, 0], concrete, 0.012);
  for (const x of [-1.32, 1.32]) {
    box(object, [0.17, 0.82, 0.65], [x, 0.41, 0], concrete);
  }
  return { object, interactables: [], solid: true };
}

export function createCoffeeStation() {
  const object = new THREE.Group();
  const concrete = new THREE.MeshStandardMaterial({ ...concreteFinish(), color: 0x959199 });
  box(object, [1.56, 0.10, 0.73], [0, 0.89, 0], concrete);
  box(object, [0.13, 0.85, 0.67], [-0.66, 0.425, 0], concrete);
  box(object, [0.13, 0.85, 0.67], [0.66, 0.425, 0], concrete);
  box(object, [1.27, 0.74, 0.07], [0, 0.43, -0.29], materials.darkMetal);

  const espresso = createEspressoMachine();
  const grinder = createCoffeeGrinder();
  const cups = createCoffeeAccessories();
  espresso.position.set(-0.31, 0.94, 0.01);
  grinder.position.set(0.42, 0.94, -0.09);
  cups.position.set(0.18, 0.94, 0.30);
  object.add(espresso, grinder, cups);

  const shade = box(object, [0.34, 0.07, 0.22], [0, 1.96, -0.11], materials.paintedMetal);
  const emitter = new THREE.MeshStandardMaterial({ color: 0x110900, emissive: 0xffb978, emissiveIntensity: 2.1 });
  box(shade, [0.29, 0.009, 0.17], [0, -0.037, 0], emitter);
  box(object, [0.06, 1.03, 0.065], [-0.14, 1.44, -0.22], materials.paintedMetal);
  const light = new THREE.SpotLight(0xffbc8f, 3.2, 4, 0.69, 0.74, 1.8);
  light.position.set(0, 1.90, -0.11);
  light.target.position.set(0, 0.7, 0.10);
  object.add(light, light.target);

  return {
    object,
    solid: true,
    interactables: [
      { object: espresso, ...content.coffeeMachine },
      { object: grinder, ...content.coffeeGrinder },
    ],
  };
}

function createTaskLamp() {
  const object = new THREE.Group();
  box(object, [0.21, 0.04, 0.2], [0, 0.02, 0], materials.gunmetal);
  const lower = box(object, [0.036, 0.56, 0.042], [0.06, 0.278, -0.035], materials.paintedMetal);
  lower.rotation.z = -0.2;
  const upper = box(object, [0.46, 0.034, 0.034], [0.306, 0.51, 0.007], materials.paintedMetal);
  upper.rotation.z = -0.13;
  const shade = mesh(new THREE.CylinderGeometry(0.085, 0.148, 0.071, 24), materials.paintedMetal);
  shade.position.set(0.55, 0.47, 0.012);
  const emitter = mesh(new THREE.CylinderGeometry(0.119, 0.119, 0.009, 24),
    new THREE.MeshStandardMaterial({ color: 0x120b04, emissive: 0xffb979, emissiveIntensity: 2 }));
  emitter.position.set(0.55, 0.432, 0.012);
  const lamp = new THREE.SpotLight(0xffbc87, 1.7, 2.2, 0.76, 0.54, 2);
  lamp.position.set(0.55, 0.414, 0.012);
  lamp.target.position.set(0.63, 0, 0.25);
  lamp.castShadow = true;
  lamp.shadow.mapSize.setScalar(quality.shadowMapSize / 2);
  lamp.shadow.camera.near = 0.035;
  lamp.shadow.camera.far = 2.2;
  lamp.shadow.normalBias = 0.006;
  lamp.shadow.autoUpdate = false;
  lamp.shadow.needsUpdate = true;
  object.add(shade, emitter, lamp, lamp.target);
  return object;
}

function createScope() {
  const object = new THREE.Group();
  box(object, [0.85, 0.31, 0.44], [0, 0.177, 0], materials.gunmetal, 0.014);
  box(object, [0.81, 0.26, 0.035], [0, 0.178, 0.223], materials.blackPlastic);
  const material = new THREE.MeshStandardNodeMaterial({ color: 0x040d14, roughness: 0.27 });
  const x = uv().x;
  const y = uv().y;
  const beat = x.mul(16).sub(time.mul(2.0));
  const wave = beat.sin().mul(beat.mul(0.37).sin()).mul(0.29).add(beat.mul(4.2).sin().mul(0.045));
  const distance = y.sub(wave.add(0.5)).abs();
  const line = distance.mul(-65).exp().add(distance.mul(-22).exp().mul(0.22));
  const grid = x.mul(9).fract().min(y.mul(6).fract()).lessThan(0.025).select(0.11, 0);
  material.emissiveNode = vec3(0.08, 0.9, 0.74).mul(line.mul(1.5).add(grid).add(float(0.038)));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.435, 0.225), material);
  screen.position.set(-0.147, 0.179, 0.244);
  object.add(screen);
  const status = new THREE.MeshStandardMaterial({ color: 0x200600, emissive: 0xff7428, emissiveIntensity: 1.45 });
  for (const x of [0.13, 0.22, 0.31]) {
    box(object, [0.032, 0.012, 0.016], [x, 0.113, 0.25], status);
    const knob = mesh(new THREE.CylinderGeometry(0.025, 0.027, 0.037, 14), materials.paintedMetal);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(x, 0.214, 0.25);
    object.add(knob);
  }
  return object;
}

function box(parent, dimensions, position, material, bevel = 0) {
  const geometry = bevel ? beveledBox(dimensions, bevel) : new THREE.BoxGeometry(...dimensions);
  const object = mesh(geometry, material);
  object.position.set(...position);
  parent.add(object);
  return object;
}
