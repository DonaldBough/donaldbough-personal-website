import * as THREE from 'three/webgpu';

export const INTERACTION_REACH = 2.5;
const SCREEN_CENTER = new THREE.Vector2(0, 0);

// Each frame, one ray through the crosshair serves interaction and flashlight aim.
// We take the nearest mesh and walk its parents until byObject finds a registered root (title/body).
// A wall or nearer object wins. interact() is called by E, the hand button, or a tap.
export class Interactions {
  constructor(camera, scene, interactables, hud) {
    this.camera = camera;
    this.scene = scene;
    this.hud = hud;
    this.raycaster = new THREE.Raycaster();
    this.raycaster.params.Line.threshold = 0.01;
    this.byObject = new Map(interactables.map((i) => [i.object, i]));
    this.current = null;
  }

  update(aimRange) {
    if (this.hud.isInspecting && aimRange === undefined) return;

    this.camera.updateMatrixWorld(true);
    this.raycaster.far = Math.max(INTERACTION_REACH, aimRange ?? 0);
    this.raycaster.setFromCamera(SCREEN_CENTER, this.camera);
    const hit = this.raycaster.intersectObject(this.scene, true).find((h) => h.object.isMesh);
    if (this.hud.isInspecting) return hit?.distance;

    this.current = hit && hit.distance <= INTERACTION_REACH ? this.findInteractable(hit.object) : null;

    if (this.current) {
      const { title } = this.current;
      this.hud.showPrompt(this.hud.touch ? `${title} (tap to interact)` : `[E] ${title}`);
    } else this.hud.hidePrompt();
    return hit?.distance;
  }

  interact() {
    if (this.hud.isInspecting) {
      this.hud.closeInspect();
    } else if (this.current) {
      this.hud.hidePrompt();
      this.current.onInteract?.();
      this.hud.openInspect(this.current.title, this.current.body, this.hudActions(this.current));
    }
  }

  selectAction(index) {
    const interactable = this.current;
    const action = interactable?.actions?.[index];
    if (!action) return;
    if (action.href) {
      window.open(action.href, '_blank', 'noopener,noreferrer');
      return;
    }

    const result = action.onSelect?.() ?? {};
    if (result.title) interactable.title = result.title;
    if (result.body) interactable.body = result.body;
    if (result.close) {
      this.hud.closeInspect();
    } else {
      this.hud.openInspect(interactable.title, interactable.body, this.hudActions(interactable));
    }
  }

  hudActions(interactable) {
    return (interactable.actions ?? []).map((action, i) => ({
      label: action.label,
      href: action.href,
      onSelect: () => this.selectAction(i),
    }));
  }

  findInteractable(object) {
    for (let o = object; o; o = o.parent) {
      if (this.byObject.has(o)) return this.byObject.get(o);
    }
    return null;
  }
}
