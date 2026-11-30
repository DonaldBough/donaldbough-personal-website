import * as THREE from 'three/webgpu';
import { materials, mesh } from '../materials.js';
import { content } from '../../content.js';

const DRINKS = {
  latte: { label: 'Latte', color: 0xc98f5f },
  matcha: { label: 'Matcha', color: 0x78a856 },
  black: { label: 'Black Coffee', color: 0x1d0f08 },
};

// GoldenEye-inspired blocky barista: flat textures, simple boxes, stiff animated joints.
export function createArnoldBarista() {
  const group = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xc9835f, roughness: 0.9 });
  const shirt = new THREE.MeshStandardMaterial({ color: 0xf0ede4, roughness: 0.86 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.8 });

  for (const side of [-1, 1]) {
    const leg = mesh(new THREE.BoxGeometry(0.17, 0.82, 0.18), pants);
    leg.position.set(side * 0.15, 0.43, 0);
    const shoe = mesh(new THREE.BoxGeometry(0.19, 0.08, 0.3), materials.blackPlastic);
    shoe.position.set(side * 0.15, 0.04, 0.06);
    group.add(leg, shoe);
  }

  const torso = mesh(new THREE.BoxGeometry(0.62, 0.68, 0.3), shirt);
  torso.position.y = 1.13;
  group.add(torso);

  const outfit = mesh(new THREE.PlaneGeometry(0.58, 0.65), createOutfitMaterial());
  outfit.position.set(0, 1.12, 0.156);
  group.add(outfit);

  const neck = mesh(new THREE.BoxGeometry(0.15, 0.13, 0.14), skin);
  neck.position.y = 1.51;
  const head = new THREE.Group();
  head.position.y = 1.7;
  const skull = mesh(new THREE.BoxGeometry(0.24, 0.29, 0.22), skin);
  const photoFace = createPhotoFace();
  photoFace.position.z = 0.112;
  head.add(skull, photoFace);
  group.add(neck, head);

  const leftArm = createArm(-1, skin, shirt);
  const rightArm = createArm(1, skin, shirt);
  leftArm.shoulder.position.set(-0.4, 1.4, 0.02);
  rightArm.shoulder.position.set(0.4, 1.4, 0.02);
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
    head.rotation.y = Math.sin(elapsed * 0.9) * 0.1;
    head.rotation.x = state === 'making' ? -0.08 + Math.sin(elapsed * 3.2) * 0.02 : Math.sin(elapsed * 1.1) * 0.02;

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

function createOutfitMaterial() {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f0ede4';
  ctx.fillRect(0, 0, 96, 128);
  ctx.fillStyle = '#405f78';
  ctx.fillRect(12, 34, 72, 94);
  ctx.fillStyle = '#334c61';
  for (let y = 38; y < 128; y += 5) ctx.fillRect(12, y, 72, 1);
  ctx.fillStyle = '#6b4426';
  ctx.fillRect(19, 0, 9, 48);
  ctx.fillRect(68, 0, 9, 48);
  ctx.fillStyle = '#8b6238';
  ctx.fillRect(20, 0, 2, 48);
  ctx.fillRect(69, 0, 2, 48);
  ctx.fillStyle = '#263d50';
  ctx.fillRect(31, 82, 34, 2);
  ctx.fillRect(46, 84, 2, 28);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  return new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9 });
}

function createPhotoFace() {
  const texture = new THREE.TextureLoader().load('./assets/arnold/arnold-face.png');
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  return mesh(
    new THREE.PlaneGeometry(0.22, 0.27),
    new THREE.MeshStandardMaterial({ map: texture, transparent: true, alphaTest: 0.05, roughness: 0.9 }),
  );
}

function createArm(side, skin, shirt) {
  const shoulder = new THREE.Group();
  shoulder.rotation.z = side * 0.1;
  const deltoid = mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), skin);
  deltoid.position.y = -0.03;
  const sleeve = mesh(new THREE.BoxGeometry(0.15, 0.14, 0.15), shirt);
  sleeve.position.y = -0.12;
  const biceps = mesh(new THREE.BoxGeometry(0.13, 0.24, 0.13), skin);
  biceps.position.y = -0.28;
  const elbow = new THREE.Group();
  elbow.position.y = -0.43;
  const forearm = mesh(new THREE.BoxGeometry(0.12, 0.24, 0.12), skin);
  forearm.position.y = -0.13;
  const hand = mesh(new THREE.BoxGeometry(0.12, 0.1, 0.13), skin);
  hand.position.y = -0.29;
  elbow.add(forearm, hand);
  shoulder.add(deltoid, sleeve, biceps, elbow);
  return { shoulder, elbow };
}

function createOrderCup() {
  const group = new THREE.Group();
  const ceramic = new THREE.MeshStandardMaterial({ color: 0xf0ede5, roughness: 0.48 });
  const saucer = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.009, 12), ceramic);
  saucer.position.y = 0.005;
  const cup = mesh(new THREE.CylinderGeometry(0.047, 0.036, 0.06, 12, 1, true), ceramic);
  cup.position.y = 0.04;
  const liquid = mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.006, 12),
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
      new THREE.SphereGeometry(0.035, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.15, depthWrite: false }),
    );
    puff.position.x = i * 0.012;
    group.add(puff);
  }
  return group;
}
