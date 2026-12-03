import * as THREE from 'three/webgpu';
import { materials, mesh } from '../materials.js';
import { createEspressoMachine, createCoffeeGrinder, createCoffeeAccessories } from './coffeeEquipment.js';
import { NEON } from '../neon.js';
import { content } from '../../content.js';

const BREW_SECONDS = 1.5;
const DRINKS = {
  latte: { label: 'Latte', color: 0xc98f5f },
  matcha: { label: 'Matcha', color: 0x78a856 },
  chai: { label: 'Chai', color: 0xb8763f },
};

// A compact concrete utility counter for the personally meaningful espresso equipment.
// Local +z faces into the room.
export function createCoffeeStation({ onDrinkCollected, hasHeldDrink, isHeldDrinkFilling } = {}) {
  const group = new THREE.Group();
  const concrete = new THREE.MeshStandardMaterial({ color: 0x30363c, roughness: 0.84, metalness: 0.04 });
  const counter = mesh(new THREE.BoxGeometry(1.85, 0.82, 0.58), concrete);
  counter.position.y = 0.41;
  const top = mesh(new THREE.BoxGeometry(1.94, 0.055, 0.66), materials.epoxyTop);
  top.position.y = 0.85;
  const toe = mesh(new THREE.BoxGeometry(1.72, 0.08, 0.05), materials.blackPlastic);
  toe.position.set(0, 0.04, 0.29);
  group.add(counter, top, toe);

  const underglow = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.024, 0.018),
    new THREE.MeshStandardMaterial({ color: 0x000000, emissive: NEON.magenta, emissiveIntensity: 2.3, toneMapped: false }),
  );
  underglow.position.set(0, 0.76, 0.34);
  underglow.raycast = () => {};
  group.add(underglow);

  const machine = createEspressoMachine();
  machine.position.set(-0.48, 0.878, 0.04);
  const grinder = createCoffeeGrinder();
  grinder.position.set(0.32, 0.878, -0.02);
  const accessories = createCoffeeAccessories();
  accessories.position.set(0.03, 0.878, 0.12);
  group.add(machine, grinder, accessories);

  const statusMaterial = new THREE.MeshStandardMaterial({ color: 0x050505, emissive: NEON.cyan, emissiveIntensity: 0.8 });
  const status = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), statusMaterial);
  status.position.set(-0.48, 1.19, 0.235);
  group.add(status);

  const machineInteractable = { object: machine, ...content.coffeeMachine };
  let state = 'idle';
  let activeDrink = null;
  let startedAt = null;

  machineInteractable.actions = Object.entries(DRINKS).map(([key, drink]) => ({
    label: drink.label,
    onSelect: () => {
      if (state !== 'idle') {
        machineInteractable.body = `Your ${DRINKS[activeDrink].label.toLowerCase()} is already being brewed.`;
        return { body: machineInteractable.body };
      }
      if (hasHeldDrink?.()) {
        machineInteractable.body = 'Finish the drink in your mug first, then brew another.';
        return { body: machineInteractable.body };
      }
      activeDrink = key;
      state = 'brewing';
      startedAt = null;
      machineInteractable.body = `The Profitec Go is brewing your ${drink.label.toLowerCase()}.`;
      return { body: machineInteractable.body, close: true };
    },
  }));

  function update(dt, elapsed) {
    statusMaterial.emissiveIntensity = state === 'idle'
      ? 0.55 + Math.sin(elapsed * 3.2) * 0.12
      : 2.4 + Math.sin(elapsed * 24) * 0.7;
    statusMaterial.emissive.set(state === 'idle' ? NEON.cyan : NEON.magenta);

    if (state === 'brewing') {
      startedAt ??= elapsed;
      if (elapsed - startedAt >= BREW_SECONDS) {
        const drink = DRINKS[activeDrink];
        onDrinkCollected?.({ key: activeDrink, ...drink });
        state = 'pouring';
        startedAt = null;
        machineInteractable.body = `Your ${drink.label.toLowerCase()} is filling your mug.`;
      }
      return;
    }

    if (state === 'pouring' && !isHeldDrinkFilling?.()) {
      state = 'idle';
      activeDrink = null;
      machineInteractable.body = content.coffeeMachine.body;
    }
  }

  return {
    object: group,
    interactables: [
      machineInteractable,
      { object: grinder, ...content.coffeeGrinder },
      { object: group, ...content.coffeeStation },
    ],
    update,
    solid: true,
  };
}
