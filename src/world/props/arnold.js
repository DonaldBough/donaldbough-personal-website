import * as THREE from 'three/webgpu';
import { materials, mesh } from '../materials.js';
import { content } from '../../content.js';

const DRINKS = {
  latte: { label: 'Latte', color: 0xc98f5f },
  matcha: { label: 'Matcha', color: 0x78a856 },
  black: { label: 'Black Coffee', color: 0x1d0f08 },
};

// An exaggerated low-poly bodybuilder-barista caricature with procedural arm animation.
export function createArnoldBarista() {
  const group = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xc9835f, roughness: 0.55 });
  const shirt = new THREE.MeshStandardMaterial({ color: 0x3b4145, roughness: 0.72 });
  const apronMaterial = new THREE.MeshStandardMaterial({ color: 0x171512, roughness: 0.82 });
  const hairMaterial = new THREE.MeshStandardMaterial({ color: 0x3a2114, roughness: 0.72 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.7 });

  for (const side of [-1, 1]) {
    const leg = mesh(new THREE.CylinderGeometry(0.09, 0.105, 0.82, 16), pants);
    leg.position.set(side * 0.15, 0.43, 0);
    const shoe = mesh(new THREE.BoxGeometry(0.18, 0.08, 0.29), materials.blackPlastic);
    shoe.position.set(side * 0.15, 0.04, 0.055);
    group.add(leg, shoe);
  }

  const torso = mesh(new THREE.BoxGeometry(0.68, 0.58, 0.34), shirt);
  torso.position.y = 1.12;
  const chestLeft = mesh(new THREE.SphereGeometry(0.19, 20, 14), shirt);
  chestLeft.scale.set(1.15, 0.82, 0.55);
  chestLeft.position.set(-0.17, 1.29, 0.14);
  const chestRight = chestLeft.clone();
  chestRight.position.x = 0.17;
  const apron = mesh(new THREE.BoxGeometry(0.5, 0.62, 0.025), apronMaterial);
  apron.position.set(0, 1.02, 0.185);
  group.add(torso, chestLeft, chestRight, apron);

  for (const side of [-1, 1]) {
    const strap = mesh(new THREE.BoxGeometry(0.045, 0.38, 0.025), apronMaterial);
    strap.position.set(side * 0.16, 1.42, 0.18);
    strap.rotation.z = -side * 0.2;
    group.add(strap);
  }

  const neck = mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.12, 16), skin);
  neck.position.y = 1.48;
  const head = new THREE.Group();
  head.position.y = 1.68;
  const face = mesh(new THREE.SphereGeometry(0.17, 24, 18), skin);
  face.scale.set(0.92, 1.05, 0.86);
  const jaw = mesh(new THREE.BoxGeometry(0.19, 0.09, 0.12), skin);
  jaw.position.set(0, -0.095, 0.045);
  const hair = mesh(new THREE.SphereGeometry(0.176, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), hairMaterial);
  hair.position.y = 0.035;
  const sunglasses = new THREE.Group();
  for (const side of [-1, 1]) {
    const lens = mesh(new THREE.BoxGeometry(0.072, 0.035, 0.012), materials.blackPlastic);
    lens.position.set(side * 0.055, 0.02, 0.145);
    sunglasses.add(lens);
  }
  const bridge = mesh(new THREE.BoxGeometry(0.045, 0.009, 0.012), materials.blackPlastic);
  bridge.position.set(0, 0.02, 0.145);
  sunglasses.add(bridge);
  head.add(face, jaw, hair, sunglasses);
  group.add(neck, head);

  const leftArm = createArm(-1, skin, shirt);
  const rightArm = createArm(1, skin, shirt);
  leftArm.shoulder.position.set(-0.42, 1.4, 0.02);
  rightArm.shoulder.position.set(0.42, 1.4, 0.02);
  group.add(leftArm.shoulder, rightArm.shoulder);

  const orderCup = createOrderCup();
  orderCup.position.set(-0.42, 0.92, 1.1);
  orderCup.visible = false;
  group.add(orderCup);

  const steam = createSteam();
  steam.position.set(0.33, 1.18, 0.72);
  steam.visible = false;
  group.add(steam);

  const interactable = { object: group, ...content.arnold };
  let state = 'idle';
  let activeDrink = null;
  let orderStartedAt = null;

  const cupInteractable = {
    object: orderCup,
    title: 'Your Drink',
    body: 'An empty cup waiting for Arnold\'s next order.',
    onInteract: () => {
      if (state === 'ready') {
        const drink = DRINKS[activeDrink].label.toLowerCase();
        cupInteractable.body = `Slurp slurp. You drink the ${drink}. Arnold nods approvingly.`;
        orderCup.liquid.visible = false;
        state = 'idle';
        activeDrink = null;
        interactable.body = content.arnold.body;
      } else if (state === 'making') {
        cupInteractable.body = 'Arnold is still making this one. No slurping yet.';
      } else {
        cupInteractable.body = 'The cup is empty. Only the faint echo of slurp slurp remains.';
      }
    },
  };

  interactable.actions = Object.entries(DRINKS).map(([key, drink]) => ({
    label: drink.label,
    onSelect: () => {
      activeDrink = key;
      state = 'making';
      orderStartedAt = null;
      orderCup.visible = true;
      orderCup.liquid.visible = false;
      cupInteractable.body = `Your ${drink.label.toLowerCase()} is in progress.`;
      interactable.body = `Arnold is making your ${drink.label.toLowerCase()}. Close this panel and watch him work the espresso machine.`;
      return { body: interactable.body };
    },
  }));

  function update(dt, elapsed) {
    if (state === 'making') {
      orderStartedAt ??= elapsed;
      if (elapsed - orderStartedAt >= 3.5) {
        state = 'ready';
        orderCup.liquid.material.color.setHex(DRINKS[activeDrink].color);
        orderCup.liquid.visible = true;
        steam.visible = false;
        cupInteractable.body = `Your ${DRINKS[activeDrink].label.toLowerCase()} is ready. Interact to slurp slurp.`;
        interactable.body = `Your ${DRINKS[activeDrink].label.toLowerCase()} is ready on the espresso bar. Arnold can make another drink if you ask.`;
      }
    }

    const working = state === 'making' ? 1 : 0.35;
    rightArm.shoulder.rotation.x = -0.62 + Math.sin(elapsed * 3.2) * 0.18 * working;
    rightArm.shoulder.rotation.z = -0.16 + Math.sin(elapsed * 1.7) * 0.05;
    rightArm.elbow.rotation.x = -0.48 + Math.cos(elapsed * 3.2) * 0.2 * working;
    leftArm.shoulder.rotation.x = -0.52 + Math.cos(elapsed * 2.6) * 0.16 * working;
    leftArm.shoulder.rotation.z = 0.18 + Math.sin(elapsed * 1.4) * 0.05;
    leftArm.elbow.rotation.x = -0.42 + Math.sin(elapsed * 2.6 + 0.8) * 0.18 * working;
    head.rotation.y = Math.sin(elapsed * 0.9) * 0.11;
    head.rotation.x = state === 'making' ? -0.1 + Math.sin(elapsed * 3.2) * 0.025 : Math.sin(elapsed * 1.1) * 0.025;

    steam.visible = state === 'making';
    if (steam.visible) {
      steam.children.forEach((puff, i) => {
        const cycle = (elapsed * 0.32 + i * 0.17) % 0.42;
        puff.position.y = cycle;
        puff.position.x = Math.sin(elapsed * 2 + i) * 0.018;
        puff.material.opacity = 0.22 * (1 - cycle / 0.42);
        puff.scale.setScalar(0.65 + cycle * 1.7);
      });
    }
  }

  return { object: group, interactables: [cupInteractable, interactable], update };
}

function createArm(side, skin, shirt) {
  const shoulder = new THREE.Group();
  shoulder.rotation.z = side * 0.12;

  const sleeve = mesh(new THREE.CylinderGeometry(0.08, 0.072, 0.2, 16), shirt);
  sleeve.position.y = -0.1;
  const upper = mesh(new THREE.CylinderGeometry(0.073, 0.064, 0.28, 16), skin);
  upper.position.y = -0.28;
  const elbow = new THREE.Group();
  elbow.position.y = -0.42;
  const forearm = mesh(new THREE.CylinderGeometry(0.06, 0.052, 0.3, 16), skin);
  forearm.position.y = -0.15;
  const hand = mesh(new THREE.SphereGeometry(0.067, 16, 12), skin);
  hand.position.y = -0.32;
  elbow.add(forearm, hand);
  shoulder.add(sleeve, upper, elbow);
  return { shoulder, elbow };
}

function createOrderCup() {
  const group = new THREE.Group();
  const ceramic = new THREE.MeshStandardMaterial({ color: 0xf0ede5, roughness: 0.48 });
  const saucer = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.009, 28), ceramic);
  saucer.position.y = 0.005;
  const cup = mesh(new THREE.CylinderGeometry(0.047, 0.036, 0.06, 28, 1, true), ceramic);
  cup.position.y = 0.04;
  const liquid = mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.006, 28),
    new THREE.MeshStandardMaterial({ color: 0x1d0f08, roughness: 0.25 }),
  );
  liquid.position.y = 0.067;
  liquid.visible = false;
  group.add(saucer, cup, liquid);
  group.liquid = liquid;
  return group;
}

function createSteam() {
  const group = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.035, 12, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.15, depthWrite: false }),
    );
    puff.position.x = i * 0.012;
    group.add(puff);
  }
  return group;
}
