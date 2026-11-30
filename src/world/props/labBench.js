import * as THREE from 'three/webgpu';
import { materials, mesh } from '../materials.js';
import { content } from '../../content.js';
import { createEspressoMachine, createCoffeeGrinder, createCoffeeAccessories } from './coffeeEquipment.js';

// The central island is becoming a coffee bar inside the existing lab.
export function createLabBench() {
  const group = new THREE.Group();

  const cabinet = mesh(new THREE.BoxGeometry(2.4, 0.88, 0.85), materials.paintedMetal);
  cabinet.position.y = 0.44;
  const top = mesh(new THREE.BoxGeometry(2.5, 0.04, 0.95), materials.epoxyTop);
  top.position.y = 0.9;
  group.add(cabinet, top);

  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const handle = mesh(new THREE.BoxGeometry(0.18, 0.02, 0.02), materials.brushedSteel);
      handle.position.set(-0.9 + i * 0.6, 0.75, side * 0.435);
      group.add(handle);
    }
  }

  const grinder = createCoffeeGrinder();
  grinder.position.set(-0.32, 0.92, -0.03);
  grinder.rotation.y = Math.PI;
  const machine = createEspressoMachine();
  machine.position.set(0.32, 0.92, -0.03);
  machine.rotation.y = Math.PI;
  const accessories = createCoffeeAccessories();
  accessories.position.set(-0.15, 0.92, 0.06);
  group.add(grinder, machine, accessories);

  const taskLight = new THREE.PointLight(0xffffff, 0.35, 2.2, 2);
  taskLight.position.set(0, 1.55, 0.1);
  group.add(taskLight);

  return {
    object: group,
    interactables: [
      { object: machine, ...content.coffeeMachine },
      { object: grinder, ...content.coffeeGrinder },
      { object: group, ...content.labBench },
    ],
    solid: true,
  };
}
