import * as THREE from 'three/webgpu';
import { createRenderer, backendName, handleResize } from './core/renderer.js';
import { createPost } from './core/post.js';
import { isTouchDevice } from './core/device.js';
import { createLab } from './world/lab.js';
import { Player } from './player/player.js';
import { createMug } from './player/mug.js';
import { createFlashlight } from './player/flashlight.js';
import { Interactions } from './interaction/interactions.js';
import { TouchControls } from './input/touchControls.js';
import { Hud } from './ui/hud.js';

const hud = new Hud({ touch: isTouchDevice });

try {
  await start();
} catch (error) {
  console.error(error);
  hud.setStatus(`Failed to start: ${error.message}`);
}

async function start() {
  hud.setStatus('Starting renderer…');
  const renderer = await createRenderer(document.getElementById('app'));
  const backend = backendName(renderer);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(78, window.innerWidth / window.innerHeight, 0.05, 130);
  scene.add(camera);
  handleResize(renderer, camera);

  const mug = createMug(camera);
  const lab = createLab(scene, renderer, {
    backend,
    onDrinkCollected: mug.fillDrink,
    hasHeldDrink: mug.hasDrink,
    isHeldDrinkFilling: mug.isFilling,
  });
  const player = new Player(camera, renderer.domElement, lab);
  player.spawn(lab.spawn);
  const flashlight = createFlashlight(camera);
  const setCoffeeReady = (ready) => {
    document.getElementById('btn-coffee').classList.toggle('ready', ready);
  };
  const sipCoffee = () => {
    mug.sip();
    setCoffeeReady(false);
  };
  const interactions = new Interactions(camera, scene, lab.interactables, hud);
  const fogLights = { ...lab.fogLights, flashlight: flashlight.volume };
  const { pipeline, scenePass, enableVolumetricFog, updateFogCamera } = createPost(renderer, scene, camera, fogLights);

  // ---------- Input & UI wiring ----------

  // Desktop needs a click to engage pointer lock.
  player.controls.addEventListener('lock', () => {
    hud.dismissEntrance();
    hud.setPointerLocked(true);
  });
  player.controls.addEventListener('unlock', () => {
    hud.setPointerLocked(false);
    hud.closeInspect();
  });

  function dismissInspect() {
    if (hud.isInspecting) hud.closeInspect();
  }

  document.addEventListener('mousemove', (e) => {
    if (player.controls.isLocked && (e.movementX || e.movementY)) dismissInspect();
  });

  window.addEventListener('keydown', (e) => {
    if (!player.isActive) return;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) dismissInspect();
    if (e.repeat) return;
    if (hud.isInspecting && /^Digit[1-9]$/.test(e.code)) {
      interactions.selectAction(Number(e.code.slice(-1)) - 1);
      return;
    }
    if (e.code === 'KeyE') interactions.interact();
    if (e.code === 'KeyF') flashlight.toggle();
    if (e.code === 'KeyC') sipCoffee();
  });

  // Touch mode starts without pointer lock.
  const touch = isTouchDevice
    ? new TouchControls({
        onLook: (dx, dy) => player.look(dx, dy),
        onDrag: dismissInspect,
        onInteract: () => interactions.interact(),
        onCoffee: sipCoffee,
        onFlashlight: () => flashlight.toggle(),
      })
    : null;

  if (!touch) hud.onResume(() => player.lock());

  // ---------- Main loop ----------

  const timer = new THREE.Timer();
  timer.connect(document);

  function frame(timestamp) {
    timer.update(timestamp);
    // dt is seconds since the last frame; movement and animations scale by it to keep speed frame-rate independent.
    // Clamping to 0.1 s stops a long pause (like switching tabs) from making the player jump through walls.
    const frameDelta = timer.getDelta();
    const dt = Math.min(frameDelta, 0.1);
    const elapsed = timer.getElapsed();

    if (touch) {
      player.touchMove.copy(touch.move);
      touch.updateMoveHint(frameDelta);
      touch.setInteractAvailable(Boolean(interactions.current) || hud.isInspecting);
    }
    player.update(dt);
    lab.update(dt, elapsed, { playerPosition: camera.position });
    flashlight.update(dt, elapsed);
    mug.update(dt, elapsed, player);
    if (mug.isFull()) setCoffeeReady(true);
    interactions.update();
    hud.updateStats(dt, backend);

    updateFogCamera();
    pipeline.render();
  }

  // Compile shaders up front to avoid a hitch on the first frames.
  hud.setStatus('Compiling shaders…');
  await Promise.all([scenePass.compileAsync(renderer), lab.loading]);
  updateFogCamera();
  enableVolumetricFog();
  pipeline.render();
  renderer.setAnimationLoop(frame);

  // Handy for poking around from the browser devtools console.
  window.lab = { THREE, scene, camera, renderer, player, interactions, mug, flashlight };

  hud.showEntrance(() => {
    if (touch) {
      hud.dismissEntrance();
      player.touchActive = true;
      touch.show();
    } else {
      player.lock();
    }
  });
}
