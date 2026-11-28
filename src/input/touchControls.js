import * as THREE from 'three/webgpu';

const MOVE_DRAG_RADIUS = 50;

// On-screen controls for phones and tablets:
// - drag on the left half to move and on the right half to look
// - tap the right half to interact
// - buttons for interact, flashlight and pause
export class TouchControls {
  constructor({ onLook, onInteract, onFlashlight, onPause }) {
    this.move = new THREE.Vector2(); // x = strafe, y = forward, each in [-1, 1]
    this.onLook = onLook;
    this.onInteract = onInteract;

    this.root = document.getElementById('touch-ui');

    this.moveTouch = null;
    this.lookTouch = null;

    this.root.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    this.root.addEventListener('pointermove', (e) => this.onPointerMove(e));
    this.root.addEventListener('pointerup', (e) => this.onPointerUp(e));
    this.root.addEventListener('pointercancel', (e) => this.onPointerUp(e));
    this.root.addEventListener('lostpointercapture', (e) => this.onPointerUp(e));

    bindButton('btn-interact', onInteract);
    bindButton('btn-flashlight', onFlashlight);
    bindButton('btn-pause', onPause);
  }

  show() {
    this.root.classList.remove('hidden');
  }

  hide() {
    this.root.classList.add('hidden');
    if (this.moveTouch) this.onPointerUp({ pointerId: this.moveTouch.id });
    if (this.lookTouch) this.onPointerUp({ pointerId: this.lookTouch.id });
  }

  setInteractAvailable(available) {
    document.getElementById('btn-interact').classList.toggle('available', available);
  }

  onPointerDown(e) {
    if (e.target.closest('button')) return;

    if (e.clientX < window.innerWidth / 2) {
      if (this.moveTouch) return;
      this.moveTouch = { id: e.pointerId, x: e.clientX, y: e.clientY };
    } else {
      if (this.lookTouch) return;
      this.lookTouch = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        startX: e.clientX,
        startY: e.clientY,
        startTime: performance.now(),
        maxMove: 0, // farthest the finger got from its start, so a drag that returns isn't a tap
      };
    }

    this.root.setPointerCapture(e.pointerId);
  }

  onPointerMove(e) {
    if (this.moveTouch?.id === e.pointerId) {
      this.move.set(
        (e.clientX - this.moveTouch.x) / MOVE_DRAG_RADIUS,
        (this.moveTouch.y - e.clientY) / MOVE_DRAG_RADIUS,
      ).clampLength(0, 1);
    } else if (this.lookTouch?.id === e.pointerId) {
      this.onLook(e.clientX - this.lookTouch.x, e.clientY - this.lookTouch.y);
      const fromStart = Math.hypot(e.clientX - this.lookTouch.startX, e.clientY - this.lookTouch.startY);
      this.lookTouch.maxMove = Math.max(this.lookTouch.maxMove, fromStart);
      this.lookTouch.x = e.clientX;
      this.lookTouch.y = e.clientY;
    }
  }

  onPointerUp(e) {
    if (this.moveTouch?.id === e.pointerId) {
      this.moveTouch = null;
      this.move.set(0, 0);
    } else if (this.lookTouch?.id === e.pointerId) {
      const shouldInteract = e.type === 'pointerup'
        && performance.now() - this.lookTouch.startTime <= 250
        && Math.max(this.lookTouch.maxMove, Math.hypot(e.clientX - this.lookTouch.startX, e.clientY - this.lookTouch.startY)) < 10;
      this.lookTouch = null;
      if (shouldInteract) this.onInteract();
    }
  }
}

// Buttons fire on click (touch release) because iOS only unlocks audio from a completed tap.
// Stopping pointerdown keeps the press from also starting a move or look drag.
function bindButton(id, callback) {
  const button = document.getElementById(id);
  button.addEventListener('pointerdown', (e) => e.stopPropagation());
  button.addEventListener('click', callback);
}
