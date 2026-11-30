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
  const skin = new THREE.MeshStandardMaterial({ color: 0xc9835f, roughness: 0.88 });
  const shirt = new THREE.MeshStandardMaterial({ color: 0x8f2f25, roughness: 0.72 });
  const apronMaterial = new THREE.MeshStandardMaterial({ color: 0x171512, roughness: 0.82 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.7 });

  for (const side of [-1, 1]) {
    const leg = mesh(new THREE.CylinderGeometry(0.09, 0.105, 0.82, 16), pants);
    leg.position.set(side * 0.15, 0.43, 0);
    const shoe = mesh(new THREE.BoxGeometry(0.18, 0.08, 0.29), materials.blackPlastic);
    shoe.position.set(side * 0.15, 0.04, 0.055);
    group.add(leg, shoe);
  }

  const torsoGeometry = new THREE.BoxGeometry(0.62, 0.56, 0.3, 8, 8, 4);
  const torsoPositions = torsoGeometry.attributes.position;
  for (let i = 0; i < torsoPositions.count; i++) {
    const normalizedY = (torsoPositions.getY(i) / 0.28 + 1) / 2;
    torsoPositions.setX(i, torsoPositions.getX(i) * (0.8 + normalizedY * 0.26));
    torsoPositions.setZ(i, torsoPositions.getZ(i) * (0.82 + normalizedY * 0.2));
  }
  torsoGeometry.computeVertexNormals();
  const torso = mesh(torsoGeometry, shirt);
  torso.position.y = 1.14;
  const chestMaterial = shirt.clone();
  chestMaterial.side = THREE.DoubleSide;
  const chestLeft = mesh(createPecGeometry(-1), chestMaterial);
  const chestRight = mesh(createPecGeometry(1), chestMaterial);
  chestLeft.position.set(-0.012, 1.29, 0.145);
  chestRight.position.set(0.012, 1.29, 0.145);
  const apron = mesh(new THREE.BoxGeometry(0.48, 0.5, 0.025), apronMaterial);
  apron.position.set(0, 0.94, 0.175);
  group.add(torso, chestLeft, chestRight, apron);

  const neck = mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.13, 20), skin);
  neck.position.y = 1.48;
  const head = new THREE.Group();
  head.position.y = 1.65;
  head.scale.setScalar(0.75);
  const face = mesh(new THREE.SphereGeometry(0.17, 48, 32), skin);
  face.scale.set(0.9, 1.08, 0.82);
  const jaw = mesh(new THREE.SphereGeometry(0.078, 28, 18), skin);
  jaw.scale.set(1, 0.52, 0.68);
  jaw.position.set(0, -0.105, 0.028);
  for (const side of [-1, 1]) {
    const ear = mesh(new THREE.SphereGeometry(0.035, 16, 12), skin);
    ear.scale.set(0.38, 1, 0.58);
    ear.position.set(side * 0.15, -0.01, 0.005);
    head.add(ear);
  }
  // Face texture derived from the frontal Wikimedia Commons portrait of Arnold Schwarzenegger.
  const photoFace = createPhotoFace();
  photoFace.position.set(0, -0.012, 0.126);
  head.add(face, jaw, photoFace);
  group.add(neck, head);

  const leftArm = createArm(-1, skin, shirt);
  const rightArm = createArm(1, skin, shirt);
  leftArm.shoulder.position.set(-0.36, 1.4, 0.02);
  rightArm.shoulder.position.set(0.36, 1.4, 0.02);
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

function createPecGeometry(side) {
  const x = (value) => side * value;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.075);
  shape.bezierCurveTo(x(0.05), 0.105, x(0.135), 0.095, x(0.175), 0.05);
  shape.bezierCurveTo(x(0.19), 0.025, x(0.155), -0.002, x(0.115), -0.018);
  shape.bezierCurveTo(x(0.07), -0.032, x(0.025), -0.04, 0, -0.042);
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.009,
    bevelSegments: 6,
    curveSegments: 18,
  });
}

function createPhotoFace() {
  const width = 0.3;
  const height = 0.34;
  const geometry = new THREE.PlaneGeometry(width, height, 24, 24);
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i) / (width / 2);
    const y = positions.getY(i) / (height / 2);
    positions.setZ(i, 0.02 * (1 - x * x * 0.8 - y * y * 0.35));
  }
  geometry.computeVertexNormals();

  const texture = new THREE.TextureLoader().load('./assets/arnold/arnold-face.png');
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.03,
    roughness: 0.58,
  });
  return mesh(geometry, material);
}

function createArm(side, skin, shirt) {
  const shoulder = new THREE.Group();
  shoulder.rotation.z = side * 0.12;

  const deltoidCenter = mesh(new THREE.SphereGeometry(0.078, 28, 18), skin);
  deltoidCenter.scale.set(0.95, 1.12, 0.92);
  deltoidCenter.position.y = -0.025;
  const deltoidFront = mesh(new THREE.SphereGeometry(0.064, 20, 14), skin);
  deltoidFront.scale.set(0.72, 1.05, 0.78);
  deltoidFront.position.set(side * 0.01, -0.026, 0.028);
  const deltoidSide = mesh(new THREE.SphereGeometry(0.068, 20, 14), skin);
  deltoidSide.scale.set(0.82, 1.02, 0.88);
  deltoidSide.position.set(side * 0.024, -0.026, 0);
  const deltoidRear = mesh(new THREE.SphereGeometry(0.061, 20, 14), skin);
  deltoidRear.scale.set(0.7, 1, 0.75);
  deltoidRear.position.set(side * 0.006, -0.028, -0.026);
  const upper = mesh(new THREE.CapsuleGeometry(0.058, 0.21, 8, 20), skin);
  upper.position.y = -0.27;
  const biceps = mesh(new THREE.SphereGeometry(0.056, 24, 16), skin);
  biceps.scale.set(0.86, 1.42, 0.76);
  biceps.position.set(0, -0.25, 0.043);
  const triceps = mesh(new THREE.SphereGeometry(0.052, 22, 15), skin);
  triceps.scale.set(0.74, 1.42, 0.68);
  triceps.position.set(0, -0.255, -0.04);

  const elbow = new THREE.Group();
  elbow.position.y = -0.43;
  const forearm = mesh(new THREE.CapsuleGeometry(0.045, 0.19, 8, 20), skin);
  forearm.position.y = -0.13;
  const forearmMuscle = mesh(new THREE.SphereGeometry(0.055, 22, 15), skin);
  forearmMuscle.scale.set(0.8, 1.25, 0.76);
  forearmMuscle.position.set(0, -0.09, 0.014);
  const wrist = mesh(new THREE.CylinderGeometry(0.035, 0.031, 0.08, 18), skin);
  wrist.position.y = -0.285;
  const hand = mesh(new THREE.SphereGeometry(0.056, 20, 14), skin);
  hand.scale.set(0.78, 0.9, 1.12);
  hand.position.y = -0.34;

  elbow.add(forearm, forearmMuscle, wrist, hand);
  shoulder.add(deltoidCenter, deltoidFront, deltoidSide, deltoidRear, upper, biceps, triceps, elbow);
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
