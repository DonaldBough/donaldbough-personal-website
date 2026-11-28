// Thin wrapper around the HTML overlay elements defined in index.html.
export class Hud {
  constructor({ touch = false } = {}) {
    this.touch = touch;
    this.root = document.getElementById('hud');
    this.prompt = document.getElementById('prompt');
    this.stats = document.getElementById('stats');
    this.inspect = document.getElementById('inspect');
    this.inspectTitle = document.getElementById('inspect-title');
    this.inspectBody = document.getElementById('inspect-body');
    this.overlay = document.getElementById('overlay');
    this.controlPanel = document.getElementById('control-panel');
    this.entranceButton = document.getElementById('entrance-start');
    this.resumeButton = document.getElementById('resume');
    this.socialLinks = document.getElementById('social-links');
    this.status = document.getElementById('status');

    this.frames = 0;
    this.statsTimer = 0;

    if (touch) {
      this.controlPanel.classList.add('touch-pause');
      this.resumeButton.textContent = 'Tap to resume';
      document.getElementById('controls-help').textContent = 'Drag left to move · Drag right to look · Buttons interact, flashlight & pause';
      this.inspect.querySelector('.hint').textContent = 'Tap to close';
      this.inspect.addEventListener('click', () => this.closeInspect());
    }
  }

  setStatus(text) {
    this.status.textContent = text;
  }

  onResume(callback) {
    this.resumeButton.addEventListener('click', callback);
  }

  showEntrance(onEnter) {
    this.overlay.classList.add('ready');
    this.status.classList.add('hidden');
    this.entranceButton.classList.remove('hidden');
    this.overlay.addEventListener('click', onEnter);
  }

  dismissEntrance() {
    this.overlay.classList.add('dismissed');
    this.overlay.inert = true;
    this.root.classList.remove('hidden');
  }

  setControlsVisible(visible) {
    this.controlPanel.classList.toggle('hidden', !visible);
  }

  setPointerLocked(locked) {
    this.setControlsVisible(!locked);
    this.socialLinks.inert = locked;
  }

  showPrompt(text) {
    this.prompt.textContent = text;
    this.prompt.classList.remove('hidden');
  }

  hidePrompt() {
    this.prompt.classList.add('hidden');
  }

  get isInspecting() {
    return !this.inspect.classList.contains('hidden');
  }

  openInspect(title, body) {
    this.inspectTitle.textContent = title;
    this.inspectBody.textContent = body;
    this.inspect.classList.remove('hidden');
    this.inspect.scrollTop = 0;
  }

  closeInspect() {
    this.inspect.classList.add('hidden');
  }

  updateStats(dt, backend) {
    this.frames++;
    this.statsTimer += dt;
    if (this.statsTimer >= 0.5) {
      const fps = Math.round(this.frames / this.statsTimer);
      this.stats.textContent = `${backend}\n${fps} fps`;
      this.frames = 0;
      this.statsTimer = 0;
    }
  }
}
