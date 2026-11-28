import * as THREE from 'three/webgpu';

const FLOATING_STICK_RADIUS = 50;
const STICK_LOOK_PIXELS_PER_SECOND = 225;

// On-screen controls for phones and tablets:
// - use the fixed move and look sticks, or drag elsewhere on either half
// - tap the right half to interact
// - buttons for interact, flashlight and pause
export class TouchControls {
  constructor({ onLook, onInteract, onFlashlight, onPause }) {
    this.move = new THREE.Vector2(); // x = strafe, y = forward, each in [-1, 1]
    this.look = new THREE.Vector2();
    this.onLook = onLook;
    this.onInteract = onInteract;

    this.root = document.getElementById('touch-ui');
    this.moveStick = document.getElementById('move-stick');
    this.lookStick = document.getElementById('look-stick');
    this.floatingStick = document.getElementById('floating-stick');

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

  update(dt) {
    if (this.look.lengthSq() > 0) {
      this.onLook(this.look.x * STICK_LOOK_PIXELS_PER_SECOND * dt, this.look.y * STICK_LOOK_PIXELS_PER_SECOND * dt);
    }
  }

  setInteractAvailable(available) {
    document.getElementById('btn-interact').classList.toggle('available', available);
  }

  onPointerDown(e) {
    if (e.target.closest('button')) return;

    const stick = e.target.closest('.thumbstick');
    if (stick === this.moveStick) {
      if (this.moveTouch) return;
      this.moveTouch = startStick(stick, e);
      this.updateMove(e);
    } else if (stick === this.lookStick) {
      if (this.lookTouch) return;
      this.lookTouch = startStick(stick, e);
      updateStick(this.lookTouch, e, this.look);
    } else if (e.clientX < window.innerWidth / 2 && !this.moveTouch) {
      const floating = this.floatingStick;
      this.moveTouch = { id: e.pointerId, x: e.clientX, y: e.clientY, stick: floating, radius: FLOATING_STICK_RADIUS };
      floating.style.left = `${e.clientX}px`;
      floating.style.top = `${e.clientY}px`;
      floating.classList.remove('hidden');
    } else if (!this.lookTouch) {
      this.lookTouch = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        startX: e.clientX,
        startY: e.clientY,
        startTime: performance.now(),
        maxMove: 0, // farthest the finger got from its start, so a drag that returns isn't a tap
      };
    } else return;

    this.root.setPointerCapture(e.pointerId);
  }

  updateMove(e) {
    updateStick(this.moveTouch, e, this.move);
    this.move.y *= -1;
  }

  onPointerMove(e) {
    if (this.moveTouch?.id === e.pointerId) {
      this.updateMove(e);
    } else if (this.lookTouch?.id === e.pointerId) {
      if (this.lookTouch.stick) {
        updateStick(this.lookTouch, e, this.look);
        return;
      }
      this.onLook(e.clientX - this.lookTouch.x, e.clientY - this.lookTouch.y);
      const fromStart = Math.hypot(e.clientX - this.lookTouch.startX, e.clientY - this.lookTouch.startY);
      this.lookTouch.maxMove = Math.max(this.lookTouch.maxMove, fromStart);
      this.lookTouch.x = e.clientX;
      this.lookTouch.y = e.clientY;
    }
  }

  onPointerUp(e) {
    if (this.moveTouch?.id === e.pointerId) {
      resetStick(this.moveTouch.stick);
      this.moveTouch = null;
      this.move.set(0, 0);
      this.floatingStick.classList.add('hidden');
    } else if (this.lookTouch?.id === e.pointerId) {
      if (this.lookTouch.stick) {
        resetStick(this.lookTouch.stick);
        this.look.set(0, 0);
        this.lookTouch = null;
        return;
      }

      const shouldInteract = e.type === 'pointerup'
        && this.lookTouch.startX >= window.innerWidth / 2
        && performance.now() - this.lookTouch.startTime <= 250
        && Math.max(this.lookTouch.maxMove, Math.hypot(e.clientX - this.lookTouch.startX, e.clientY - this.lookTouch.startY)) < 10;
      this.lookTouch = null;
      if (shouldInteract) this.onInteract();
    }
  }
}

function startStick(stick, e) {
  const rect = stick.getBoundingClientRect();
  const knob = stick.querySelector('.stick-knob');
  return {
    id: e.pointerId,
    x: rect.x + rect.width / 2,
    y: rect.y + rect.height / 2,
    stick,
    radius: (stick.clientWidth - knob.offsetWidth) / 2,
  };
}

function updateStick({ x, y, stick, radius }, e, output) {
  output.set(e.clientX - x, e.clientY - y).clampLength(0, radius);
  stick.querySelector('.stick-knob').style.transform =
    `translate(calc(-50% + ${output.x}px), calc(-50% + ${output.y}px))`;
  output.divideScalar(radius);
}

function resetStick(stick) {
  stick.querySelector('.stick-knob').style.transform = '';
}

// Buttons fire on click (touch release) because iOS only unlocks audio from a completed tap.
// Stopping pointerdown keeps the press from also starting a move or look drag.
function bindButton(id, callback) {
  const button = document.getElementById(id);
  button.addEventListener('pointerdown', (e) => e.stopPropagation());
  button.addEventListener('click', callback);
}
