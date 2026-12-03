import * as THREE from 'three/webgpu';

const MOVE_DRAG_RADIUS = 50;
const MOVE_HINT_DURATION = 2.5;
const TAP_MOVE_THRESHOLD = 10;
const TAP_TIME_THRESHOLD = 250;

// On-screen controls for phones and tablets:
// - drag on the left half to move and on the right half to look
// - tap either half to interact
// - buttons for interact, flashlight and sipping coffee
export class TouchControls {
  constructor({ onLook, onDrag, onInteract, onCoffee, onFlashlight }) {
    this.move = new THREE.Vector2(); // x = strafe, y = forward, each in [-1, 1]
    this.onLook = onLook;
    this.onDrag = onDrag;
    this.onInteract = onInteract;

    this.root = document.getElementById('touch-ui');

    this.moveTouch = null;
    this.lookTouch = null;
    this.moveTime = 0;

    this.root.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    this.root.addEventListener('pointermove', (e) => this.onPointerMove(e));
    this.root.addEventListener('pointerup', (e) => this.onPointerUp(e));
    this.root.addEventListener('pointercancel', (e) => this.onPointerUp(e));
    this.root.addEventListener('lostpointercapture', (e) => this.onPointerUp(e));

    bindButton('btn-interact', onInteract);
    bindButton('btn-coffee', onCoffee);
    bindButton('btn-flashlight', onFlashlight);
  }

  show() {
    this.root.classList.remove('hidden');
  }

  updateMoveHint(dt) {
    if (this.moveTime >= MOVE_HINT_DURATION || this.move.lengthSq() === 0) return;
    this.moveTime += dt;
    if (this.moveTime >= MOVE_HINT_DURATION) this.root.classList.add('move-hint-complete');
  }

  setInteractAvailable(available) {
    document.getElementById('btn-interact').classList.toggle('available', available);
  }

  onPointerDown(e) {
    if (e.target.closest('button')) return;

    const side = e.clientX < window.innerWidth / 2 ? 'moveTouch' : 'lookTouch';
    if (this[side]) return;
    const touch = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      maxMove: 0, // farthest the finger got from its start, so a drag that returns isn't a tap
    };
    this[side] = touch;

    this.root.setPointerCapture(e.pointerId);
    touch.tapTimer = setTimeout(() => {
      const moved = touch === this.moveTouch ? this.move.lengthSq() > 0 : touch.maxMove > 0;
      if (moved) this.onDrag();
    }, TAP_TIME_THRESHOLD);
  }

  onPointerMove(e) {
    const touch = this.touchForPointer(e.pointerId);
    if (!touch) return;

    const fromStart = Math.hypot(e.clientX - touch.startX, e.clientY - touch.startY);
    touch.maxMove = Math.max(touch.maxMove, fromStart);
    const dx = e.clientX - touch.x;
    const dy = e.clientY - touch.y;
    if (fromStart >= TAP_MOVE_THRESHOLD
      || ((dx || dy) && performance.now() - touch.startTime >= TAP_TIME_THRESHOLD)) {
      clearTimeout(touch.tapTimer);
      this.onDrag();
    }
    if (touch === this.moveTouch) {
      this.move.set(dx / MOVE_DRAG_RADIUS, -dy / MOVE_DRAG_RADIUS).clampLength(0, 1);
    } else {
      this.onLook(dx, dy);
      touch.x = e.clientX;
      touch.y = e.clientY;
    }
  }

  onPointerUp(e) {
    const touch = this.touchForPointer(e.pointerId);
    if (!touch) return;
    clearTimeout(touch.tapTimer);

    if (touch === this.moveTouch) {
      this.moveTouch = null;
      this.move.set(0, 0);
    } else {
      this.lookTouch = null;
    }

    if (e.type === 'pointerup'
      && performance.now() - touch.startTime < TAP_TIME_THRESHOLD
      && Math.max(touch.maxMove, Math.hypot(e.clientX - touch.startX, e.clientY - touch.startY)) < TAP_MOVE_THRESHOLD) {
      this.onInteract();
    }
  }

  touchForPointer(id) {
    if (this.moveTouch?.id === id) return this.moveTouch;
    return this.lookTouch?.id === id ? this.lookTouch : null;
  }
}

// Buttons fire on click (touch release) because iOS only unlocks audio from a completed tap.
// Stopping pointerdown keeps the press from also starting a move or look drag.
function bindButton(id, callback) {
  const button = document.getElementById(id);
  button.addEventListener('pointerdown', (e) => e.stopPropagation());
  button.addEventListener('click', callback);
}
