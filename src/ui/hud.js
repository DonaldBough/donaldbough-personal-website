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
    this.inspectActions = document.getElementById('inspect-actions');
    this.inspectHint = this.inspect.querySelector('.hint');
    this.overlay = document.getElementById('overlay');
    this.controlPanel = document.getElementById('control-panel');
    this.entranceButton = document.getElementById('entrance-start');
    this.resumeButton = document.getElementById('resume');
    this.socialLinks = document.getElementById('social-links');
    this.status = document.getElementById('status');

    this.frames = 0;
    this.statsTimer = 0;

    if (touch) {
      this.inspect.querySelector('.hint').textContent = 'Tap to close';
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
    this.status.classList.add('invisible');
    this.entranceButton.textContent = this.touch ? 'Tap to enter the lab' : 'Click to enter the lab';
    this.entranceButton.disabled = false;
    this.overlay.addEventListener('click', onEnter);
  }

  dismissEntrance() {
    this.overlay.classList.add('dismissed');
    this.overlay.inert = true;
    this.root.classList.remove('hidden');
  }

  setPointerLocked(locked) {
    this.controlPanel.classList.toggle('hidden', locked);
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

  openInspect(title, body, actions = []) {
    this.inspectTitle.textContent = title;
    this.inspectBody.textContent = body;
    this.inspectActions.replaceChildren();
    actions.forEach((action, i) => {
      const control = document.createElement(action.href ? 'a' : 'button');
      if (action.href) {
        control.href = action.href;
        control.target = '_blank';
        control.rel = 'noopener noreferrer';
      } else {
        control.type = 'button';
      }
      control.textContent = `${i + 1}. ${action.label}`;
      control.addEventListener('click', (event) => {
        event.stopPropagation();
        if (!action.href) action.onSelect?.();
      });
      this.inspectActions.append(control);
    });
    this.inspectActions.classList.toggle('hidden', actions.length === 0);
    this.inspectHint.textContent = actions.length
      ? (this.touch
          ? (actions.some((action) => action.href) ? 'Tap the link or tap to close' : 'Tap an action or tap to close')
          : `${actions.length === 1 ? '[1]' : `[1-${actions.length}]`} choose · [E] close`)
      : (this.touch ? 'Tap to close' : '[E] close');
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
