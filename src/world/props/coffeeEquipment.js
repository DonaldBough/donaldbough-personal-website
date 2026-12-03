import * as THREE from 'three/webgpu';
import { materials, mesh } from '../materials.js';

// High-metalness steel goes almost black without strong environment reflections, so open
// countertop vessels use the same brighter stainless treatment as the espresso machine.
const openVesselSteel = new THREE.MeshStandardMaterial({
  color: 0xc7ced2,
  roughness: 0.3,
  metalness: 0.48,
  side: THREE.DoubleSide,
});

// Open cylinders read as sliced shells from some angles. This lathed profile gives cups
// and pitchers a rim, wall thickness, and an interior floor.
export function createOpenVesselGeometry(topRadius, bottomRadius, height, segments = 28) {
  const wall = topRadius * 0.14;
  const floor = height * 0.16;
  const innerTop = topRadius - wall;
  const innerBottom = Math.max(bottomRadius - wall, innerTop * 0.65);
  const profile = [
    [0, 0],
    [bottomRadius * 0.72, 0],
    [bottomRadius, height * 0.08],
    [topRadius, height * 0.96],
    [topRadius, height],
    [innerTop, height],
    [innerTop * 0.97, height * 0.95],
    [innerBottom, floor],
    [0, floor],
  ];
  const geometry = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), segments);
  geometry.translate(0, -height / 2, 0);
  return geometry;
}

// Counter-top coffee equipment modeled from simple geometry; both fronts face positive Z.
export function createEspressoMachine() {
  const group = new THREE.Group();
  const stainless = new THREE.MeshStandardMaterial({ color: 0xc7ced2, roughness: 0.28, metalness: 0.48 });
  const black = materials.blackPlastic;

  const body = mesh(new THREE.BoxGeometry(0.42, 0.31, 0.33), stainless);
  body.position.y = 0.175;
  const front = mesh(new THREE.BoxGeometry(0.36, 0.22, 0.018), stainless);
  front.position.set(0, 0.18, 0.174);
  const top = mesh(new THREE.BoxGeometry(0.45, 0.025, 0.36), stainless);
  top.position.y = 0.34;
  const dripTray = mesh(new THREE.BoxGeometry(0.29, 0.018, 0.13), materials.darkMetal);
  dripTray.position.set(0, 0.022, 0.18);
  group.add(body, front, top, dripTray);

  for (let i = 0; i < 6; i++) {
    const slit = mesh(new THREE.BoxGeometry(0.25, 0.004, 0.008), materials.brushedSteel);
    slit.position.set(0, 0.034, 0.13 + i * 0.017);
    group.add(slit);
  }

  const groupHead = mesh(new THREE.BoxGeometry(0.15, 0.07, 0.06), stainless);
  groupHead.position.set(0, 0.135, 0.205);
  const basket = mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.025, 24), materials.darkMetal);
  basket.rotation.x = Math.PI / 2;
  basket.position.set(0, 0.092, 0.225);
  const handle = mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.18, 16), black);
  handle.rotation.x = Math.PI / 2;
  handle.position.set(0, 0.085, 0.32);
  group.add(groupHead, basket, handle);

  const powerButton = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 20), new THREE.MeshStandardMaterial({ color: 0xd3382c, roughness: 0.3 }));
  powerButton.rotation.x = Math.PI / 2;
  powerButton.position.set(-0.12, 0.245, 0.187);
  const steamKnob = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.025, 24), black);
  steamKnob.rotation.z = Math.PI / 2;
  steamKnob.position.set(0.225, 0.22, 0.07);
  const steamWand = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.19, 12), stainless);
  steamWand.rotation.z = 0.28;
  steamWand.position.set(0.17, 0.1, 0.2);
  group.add(powerButton, steamKnob, steamWand);

  // Pressure gauge and PID temperature display on the front panel.
  const gauge = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 24), new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.3 }));
  gauge.rotation.x = Math.PI / 2;
  gauge.position.set(0.11, 0.245, 0.187);
  const needle = mesh(new THREE.BoxGeometry(0.003, 0.024, 0.002), new THREE.MeshStandardMaterial({ color: 0xc0281c }), { castShadow: false });
  needle.position.set(0.11, 0.25, 0.194);
  needle.rotation.z = -0.6;
  const pid = mesh(new THREE.PlaneGeometry(0.05, 0.022), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xff7a2a, emissiveIntensity: 1.2 }), { castShadow: false });
  pid.position.set(0, 0.245, 0.1835);
  group.add(gauge, needle, pid);

  const label = createLabel('PROFITEC  GO', 0.22, 0.045, { italic: true });
  label.position.set(0, 0.29, 0.1835);
  const rearLabel = createLabel('PROFITEC  GO', 0.22, 0.045, { italic: true });
  rearLabel.position.set(0, 0.29, -0.1665);
  rearLabel.rotation.y = Math.PI;
  group.add(label, rearLabel);
  return group;
}

export function createCoffeeGrinder() {
  const group = new THREE.Group();
  const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0xc7ced2, roughness: 0.3, metalness: 0.48 });

  const body = mesh(new THREE.BoxGeometry(0.22, 0.34, 0.22), bodyMaterial);
  body.position.y = 0.17;
  const top = mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.035, 32), materials.blackPlastic);
  top.position.y = 0.36;
  const lid = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.022, 32), materials.darkMetal);
  lid.position.y = 0.388;
  const chute = mesh(new THREE.BoxGeometry(0.11, 0.055, 0.06), materials.darkMetal);
  chute.position.set(0, 0.12, 0.125);
  const cup = mesh(createOpenVesselGeometry(0.055, 0.045, 0.085), openVesselSteel);
  cup.position.set(0, 0.045, 0.15);
  const cupBottom = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.008, 28), materials.brushedSteel);
  cupBottom.position.set(0, 0.006, 0.15);
  group.add(body, top, lid, chute, cup, cupBottom);

  const label = createLabel('OPTION-O\nLAGOM CASA', 0.14, 0.085);
  label.position.set(0, 0.245, 0.112);
  const rearLabel = createLabel('OPTION-O\nLAGOM CASA', 0.14, 0.085);
  rearLabel.position.set(0, 0.245, -0.112);
  rearLabel.rotation.y = Math.PI;
  group.add(label, rearLabel);
  return group;
}

export function createCoffeeAccessories() {
  const group = new THREE.Group();
  const ceramic = new THREE.MeshStandardMaterial({ color: 0xf0ede5, roughness: 0.5, side: THREE.DoubleSide });
  const saucerGeometry = new THREE.CylinderGeometry(0.07, 0.07, 0.008, 28);
  const cupGeometry = createOpenVesselGeometry(0.045, 0.035, 0.055);

  [[-0.05, -0.24], [0.12, -0.22]].forEach(([x, z]) => {
    const saucer = mesh(saucerGeometry, ceramic);
    saucer.position.set(x, 0.004, z);
    const cup = mesh(cupGeometry, ceramic);
    cup.position.set(x, 0.038, z);
    group.add(saucer, cup);
  });

  const pitcher = mesh(createOpenVesselGeometry(0.045, 0.035, 0.09), openVesselSteel);
  pitcher.position.set(0.13, 0.045, -0.03);
  pitcher.rotation.z = -0.08;
  group.add(pitcher);
  return group;
}

function createLabel(text, width, height, { italic = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lines = text.split('\n');
  ctx.font = `${italic ? 'italic ' : ''}900 ${lines.length > 1 ? 54 : 64}px Arial, sans-serif`;
  lines.forEach((line, i) => {
    const x = canvas.width / 2;
    const y = canvas.height / 2 + (i - (lines.length - 1) / 2) * 62;
    ctx.fillStyle = 'rgba(225, 234, 238, 0.55)';
    ctx.fillText(line, x, y + 2);
    ctx.fillStyle = 'rgba(9, 15, 18, 0.9)';
    ctx.fillText(line, x, y);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
}
