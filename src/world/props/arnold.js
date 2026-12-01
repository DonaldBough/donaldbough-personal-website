import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { content } from '../../content.js';

const ARNOLD_HEIGHT = 1.83;
const IDLE_SWITCH_SECONDS = 10;
const BREW_SECONDS = 3.5;

const DRINKS = {
  latte: { label: 'Latte', color: 0xc98f5f },
  matcha: { label: 'Matcha', color: 0x78a856 },
  chai: { label: 'Chai', color: 0xb8763f },
};

// Arnold the barista stands behind the espresso bar. Idle, he alternates between drinking
// and making espresso; once a drink is ordered he keeps making espresso until it is ready.
export function createArnold({ onDrinkCollected, hasHeldDrink } = {}) {
  const object = new THREE.Group();

  const orderCup = createOrderCup();
  // The cup sits on the bar counter in front of him; the counter itself belongs to the espresso bar.
  orderCup.position.set(0, 0.92, 0.95);
  orderCup.setFill(0);
  object.add(orderCup);

  // Raycasting skinned meshes follows the bind pose, not the animation, so use an invisible box target.
  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, ARNOLD_HEIGHT, 0.5),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitbox.position.y = ARNOLD_HEIGHT / 2;
  object.add(hitbox);

  let mixer = null;
  const actions = {};
  let active = null;

  const ready = new GLTFLoader().loadAsync('assets/models/arnold.glb').then((gltf) => {
    const model = gltf.scene;
    const bounds = new THREE.Box3().setFromObject(model);
    const scale = ARNOLD_HEIGHT / (bounds.max.y - bounds.min.y);
    model.scale.setScalar(scale);
    model.position.y = -bounds.min.y * scale;
    model.traverse((node) => {
      if (node.isMesh || node.isSkinnedMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
      }
    });
    object.add(model);

    mixer = new THREE.AnimationMixer(model);
    for (const clip of gltf.animations) {
      actions[clip.name] = mixer.clipAction(clip);
    }
    play('Stand_and_Drink');
  }).catch((error) => console.error('Could not load Arnold', error));

  function play(name, fade = 0.5) {
    const next = actions[name];
    if (!next || active === next) return;
    next.reset().setLoop(THREE.LoopRepeat).fadeIn(fade).play();
    if (active) active.fadeOut(fade);
    active = next;
  }

  const interactable = { object: hitbox, ...content.arnold };
  let state = 'idle';
  let activeDrink = null;
  let orderStartedAt = null;
  let lastSwitch = 0;
  let drinking = true;

  const cupInteractable = {
    object: orderCup,
    title: 'Your Drink',
    body: 'An empty cup waiting for the next order.',
    onInteract: () => {
      if (state === 'ready') {
        const drink = DRINKS[activeDrink];
        onDrinkCollected?.({ key: activeDrink, ...drink });
        cupInteractable.body = `Arnold pours the ${drink.label.toLowerCase()} into your mug.`;
        orderCup.setFill(0);
        state = 'idle';
        activeDrink = null;
        interactable.body = content.arnold.body;
      } else if (state === 'making') {
        cupInteractable.body = 'Your drink is still being made. No slurping yet.';
      } else {
        cupInteractable.body = 'The cup is empty. Only the faint echo of slurp slurp remains.';
      }
    },
  };

  interactable.actions = Object.entries(DRINKS).map(([key, drink]) => ({
    label: drink.label,
    onSelect: () => {
      if (state === 'making' || state === 'ready') {
        interactable.body = `Your ${DRINKS[activeDrink].label.toLowerCase()} is already ${state === 'making' ? 'being prepared' : 'ready on the bar'}.`;
        return { body: interactable.body };
      }
      if (hasHeldDrink?.()) {
        interactable.body = 'Finish the drink in your mug first, then I can make you another.';
        return { body: interactable.body };
      }
      activeDrink = key;
      state = 'making';
      orderStartedAt = null;
      orderCup.setFill(0);
      orderCup.liquid.material.color.setHex(drink.color);
      play('Make_espresso');
      cupInteractable.body = `Your ${drink.label.toLowerCase()} is in progress.`;
      interactable.body = `Your ${drink.label.toLowerCase()} is being prepared at the espresso bar.`;
      return { body: interactable.body, close: true };
    },
  }));

  function update(dt, elapsed) {
    if (mixer) mixer.update(dt);

    if (state === 'making') {
      orderStartedAt ??= elapsed;
      const fill = Math.min(1, (elapsed - orderStartedAt) / BREW_SECONDS);
      orderCup.setFill(fill);
      if (fill >= 1) {
        state = 'ready';
        cupInteractable.body = `Your ${DRINKS[activeDrink].label.toLowerCase()} is ready. Interact and Arnold will pour it into your mug.`;
        interactable.body = `Your ${DRINKS[activeDrink].label.toLowerCase()} is ready on the espresso bar.`;
      }
      return;
    }

    if (elapsed - lastSwitch >= IDLE_SWITCH_SECONDS) {
      lastSwitch = elapsed;
      drinking = !drinking;
      play(drinking ? 'Stand_and_Drink' : 'Make_espresso');
    }
  }

  return { object, interactables: [cupInteractable, interactable], update, ready };
}

function createOrderCup() {
  const group = new THREE.Group();
  const ceramic = new THREE.MeshStandardMaterial({ color: 0xf0ede5, roughness: 0.48 });
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.009, 24), ceramic);
  saucer.position.y = 0.005;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.036, 0.06, 24, 1, true), ceramic);
  cup.position.y = 0.04;
  const liquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.006, 24),
    new THREE.MeshStandardMaterial({ color: 0x1d0f08, roughness: 0.25 }),
  );
  liquid.position.y = 0.067;
  liquid.visible = false;
  group.add(saucer, cup, liquid);
  group.liquid = liquid;
  group.setFill = (fill) => {
    liquid.visible = fill > 0.02;
    liquid.position.y = THREE.MathUtils.lerp(0.029, 0.067, fill);
    const radiusScale = THREE.MathUtils.lerp(0.82, 1, fill);
    liquid.scale.set(radiusScale, 1, radiusScale);
  };
  return group;
}
