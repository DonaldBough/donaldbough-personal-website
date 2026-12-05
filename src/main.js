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
  const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.05, 180);
  scene.add(camera);
  handleResize(renderer, camera);

  const flashlight = createFlashlight(camera);
  const lab = createLab(scene, renderer, { backend });
  const player = new Player(camera, renderer.domElement, lab);
  player.spawn(lab.spawn);
  const flashlightButton = document.getElementById('btn-flashlight');
  const toggleFlashlight = () => {
    flashlightButton.setAttribute('aria-pressed', String(flashlight.toggle()));
  };
  const interactions = new Interactions(camera, scene, lab.interactables, hud);
  const { pipeline, scenePass, enableVolumetricFog, updateFogCamera } = createPost(renderer, scene, camera, flashlight.volume, lab.windowLight);
  function updateFlashlight(elapsed) {
    const aimRange = flashlight.volume.enabled.value ? flashlight.volume.light.distance : undefined;
    const aimDistance = interactions.update(aimRange);
    flashlight.update(elapsed, player.velocity, aimDistance);
  }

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
    if (e.code === 'KeyF') toggleFlashlight();
  });

  // Touch mode starts without pointer lock.
  const touch = isTouchDevice
    ? new TouchControls({
        onLook: (dx, dy) => player.look(dx, dy),
        onDrag: dismissInspect,
        onInteract: () => interactions.interact(),
        onFlashlight: toggleFlashlight,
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
    updateFlashlight(elapsed);
    hud.updateStats(frameDelta, backend);

    updateFogCamera();
    pipeline.render();
  }

  // Compile shaders up front to avoid a hitch on the first frames.
  hud.setStatus('Compiling shaders…');
  await lab.loading;
  lab.update(0, 0, { playerPosition: camera.position });
  updateFlashlight(0);
  await scenePass.compileAsync(renderer);
  updateFogCamera();
  // Render the surface pass first so the flashlight's depth texture exists.
  pipeline.render();
  enableVolumetricFog();
  pipeline.render();
  renderer.setAnimationLoop(frame);

  // Handy for poking around from the browser devtools console.
  window.lab = { THREE, scene, camera, renderer, player, interactions, flashlight };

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
