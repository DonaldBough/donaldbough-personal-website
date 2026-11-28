import * as THREE from 'three/webgpu';
import { createRenderer, backendName, handleResize } from './core/renderer.js';
import { createPost } from './core/post.js';
import { isTouchDevice } from './core/device.js';
import { createLab } from './world/lab.js';
import { Player } from './player/player.js';
import { createFlashlight } from './player/flashlight.js';
import { Interactions } from './interaction/interactions.js';
import { TouchControls } from './input/touchControls.js';
import { Hud } from './ui/hud.js';

const hud = new Hud({ touch: isTouchDevice });
const entranceMinimum = new Promise((resolve) => setTimeout(resolve, 6000));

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
  const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 50);
  scene.add(camera); // The camera is in the scene so the flashlight attached to it renders.
  handleResize(renderer, camera);

  const lab = createLab(scene, renderer, { backend });
  const player = new Player(camera, renderer.domElement, lab);
  player.spawn(lab.spawn);
  const flashlight = createFlashlight(camera);
  const interactions = new Interactions(camera, scene, lab.interactables, hud);
  const { pipeline, scenePass } = createPost(renderer, scene, camera);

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

  window.addEventListener('keydown', (e) => {
    if (!player.isActive || e.repeat) return;
    if (e.code === 'KeyE') interactions.interact();
    if (e.code === 'KeyF') flashlight.toggle();
  });

  // Touch: pointer lock isn't supported on iOS, so touch mode is entered and paused manually.
  const touch = isTouchDevice
    ? new TouchControls({
        onLook: (dx, dy) => player.look(dx, dy),
        onInteract: () => interactions.interact(),
        onFlashlight: () => flashlight.toggle(),
        onPause: () => setTouchActive(false),
      })
    : null;

  function setTouchActive(active) {
    player.touchActive = active;
    hud.setControlsVisible(!active);
    if (active) touch.show();
    else {
      touch.hide();
      hud.closeInspect();
    }
  }

  hud.onResume(() => (touch ? setTouchActive(true) : player.lock()));

  // ---------- Main loop ----------

  const timer = new THREE.Timer();
  timer.connect(document);

  function frame(timestamp) {
    timer.update(timestamp);
    // dt is seconds since the last frame; movement and animations scale by it to keep speed frame-rate independent.
    // Clamping to 0.1 s stops a long pause (like switching tabs) from making the player jump through walls.
    const dt = Math.min(timer.getDelta(), 0.1);
    const elapsed = timer.getElapsed();

    if (touch) {
      player.touchMove.copy(touch.move);
      touch.setInteractAvailable(Boolean(interactions.current) || hud.isInspecting);
    }
    player.update(dt);
    lab.update(dt, elapsed, { playerPosition: camera.position });
    flashlight.update(dt, elapsed);
    interactions.update();
    hud.updateStats(dt, backend);

    pipeline.render();
  }

  // Compile shaders up front to avoid a hitch on the first frames.
  hud.setStatus('Compiling shaders…');
  await scenePass.compileAsync(renderer);
  pipeline.render();
  renderer.setAnimationLoop(frame);

  // Handy for poking around from the browser devtools console.
  window.lab = { THREE, scene, camera, renderer, player, interactions };

  await entranceMinimum;
  hud.showEntrance(() => {
    if (touch) {
      hud.dismissEntrance();
      setTouchActive(true);
    } else {
      player.lock();
    }
  });
}
