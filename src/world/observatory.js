import * as THREE from 'three/webgpu';
import { mix, mx_noise_float, normalLocal, normalView, positionLocal, positionView, smoothstep, vec3, vec4 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { architecturalConcreteFinish } from './concrete.js';
import { beveledBox } from './beveledBox.js';
import { materials, mesh } from './materials.js';
import { createNeonBrightness, createNeonTubeMaterial } from './neonMaterial.js';
import { NEON, OBSERVATION, ROOM } from './layout.js';

export function createObservationWall() {
  const object = new THREE.Group();
  object.name = 'Panoramic observation window';
  const { width, bottom, top, panes } = OBSERVATION;
  const concrete = new THREE.MeshStandardMaterial({ ...architecturalConcreteFinish([ROOM.width / 5, 2]), color: 0x777774 });
  const box = (dimensions, position, material = concrete) => {
    const part = mesh(beveledBox(dimensions, 0.025), material);
    part.position.set(...position);
    object.add(part);
  };
  box([ROOM.width, bottom, 0.48], [0, bottom / 2, 0]);
  box([ROOM.width, ROOM.height - top, 0.48], [0, (ROOM.height + top) / 2, 0]);
  const flank = (ROOM.width - width) / 2;
  for (const side of [-1, 1]) {
    box([flank, top - bottom, 0.48], [side * (width + flank) / 2, (top + bottom) / 2, 0]);
    box([0.20, top - bottom + 0.24, 0.32], [side * width / 2, (top + bottom) / 2, 0.22], materials.gunmetal);
  }
  for (const y of [bottom, top]) box([width, 0.20, 0.32], [0, y, 0.22], materials.gunmetal);
  for (let i = 1; i < panes; i++) {
    box([0.10, top - bottom, 0.22], [-width / 2 + width * i / panes, (top + bottom) / 2, 0.18], materials.gunmetal);
  }
  object.position.z = -ROOM.depth / 2;
  return object;
}

export function createObservatorySign() {
  const object = new THREE.Group();
  object.name = 'Donaldbough.com neon sign';
  object.position.set(0, OBSERVATION.signY, -ROOM.depth / 2 + 0.40);
  const material = createNeonTubeMaterial(NEON.magenta, 1, createNeonBrightness(79));
  const ready = fetch('assets/neon-sign.json').then(response => {
    if (!response.ok) throw new Error('Could not load the neon wordmark');
    return response.json();
  }).then(({ paths }) => {
    const parts = paths.map(points => {
      const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x * OBSERVATION.signWidth, y * OBSERVATION.signWidth, 0)));
      return new THREE.TubeGeometry(curve, Math.max(8, points.length * 2), 0.018, 8, false);
    });
    const letters = new THREE.Mesh(mergeGeometries(parts), material);
    letters.raycast = () => {};
    object.add(letters);
    parts.forEach(geometry => geometry.dispose());
  });
  for (const x of [-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4]) {
    const spill = new THREE.PointLight(NEON.magenta, 1.3, 4, 1.3);
    spill.position.set(x, 0, 0.7);
    object.add(spill);
  }
  return { object, ready };
}

export function createSpaceView() {
  const object = new THREE.Group();
  object.name = 'Deep space beyond the window';
  // The ring reaches past z = -109. Keep the opaque starfield behind the whole ring.
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(216, 120), new THREE.MeshBasicMaterial({ map: starfield() }));
  sky.position.set(0, 14.4, -120);
  sky.raycast = () => {};
  object.add(sky);

  const planet = new THREE.Group();
  planet.name = 'Ringed planet';
  // Keep the entire outer ring behind the wall from every walkable viewpoint.
  planet.position.set(26, 4.0, -65);
  planet.rotation.z = 0.16;
  const radius = 20;
  const surface = new THREE.MeshBasicNodeMaterial();
  const p = positionLocal.normalize();
  const turbulence = mx_noise_float(p.mul(9), 0.026, 0);
  const latitude = p.y.add(turbulence);
  const bands = latitude.mul(72).sin().mul(0.055)
    .add(latitude.mul(127).sin().mul(0.025))
    .add(mx_noise_float(p.mul(28), 0.11, 0.48)).clamp(0, 1);
  const cream = mix(vec3(0.055, 0.09, 0.15), vec3(0.29, 0.26, 0.22), bands);
  const alignment = normalLocal.dot(vec3(-0.85, 0.40, 0.12).normalize());
  const sunlight = alignment.max(0);
  const terminator = smoothstep(-0.08, 0.33, alignment);
  const limb = normalView.dot(positionView.negate().normalize()).clamp(0, 1).oneMinus().pow(4);
  surface.colorNode = cream.mul(sunlight.mul(1.25).add(0.055)).mul(terminator.mul(0.96).add(0.04))
    .add(vec3(0.06, 0.12, 0.25).mul(limb).mul(sunlight));
  const globe = new THREE.Mesh(new THREE.SphereGeometry(radius, 96, 64), surface);
  globe.raycast = () => {};
  planet.add(globe);

  const ringMaterial = new THREE.MeshBasicNodeMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false });
  const ringRadius = positionLocal.xy.length().div(radius);
  const ringFootprint = ringRadius.fwidth();
  // Fade out band detail as it gets compressed to a few pixels at grazing angles.
  const band = (frequency, amplitude) => ringRadius.mul(frequency).sin().mul(amplitude)
    .mul(smoothstep(Math.PI / 2, Math.PI, ringFootprint.mul(frequency)).oneMinus());
  const ringBands = band(91, 0.10).add(band(199, 0.06)).add(0.60);
  const gap = smoothstep(1.74, 1.76, ringRadius).mul(smoothstep(1.80, 1.82, ringRadius).oneMinus());
  const edge = smoothstep(1.19, 1.25, ringRadius).mul(smoothstep(2.18, 2.24, ringRadius).oneMinus());
  ringMaterial.colorNode = vec4(mix(vec3(0.025, 0.045, 0.075), vec3(0.20, 0.20, 0.19), ringBands),
    ringBands.mul(edge).mul(gap.mul(-0.86).add(1)).mul(0.88));
  const rings = new THREE.Mesh(new THREE.RingGeometry(radius * 1.19, radius * 2.24, 192, 1), ringMaterial);
  rings.rotation.x = 1.40;
  rings.raycast = () => {};
  planet.add(rings);
  object.add(planet);
  return object;
}

function starfield() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#02050b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  let seed = 9107;
  const random = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 1800; i++) {
    const x = random() * canvas.width;
    const y = random() * canvas.height;
    const bright = random();
    ctx.fillStyle = `rgba(190,213,244,${0.15 + bright * 0.65})`;
    ctx.beginPath();
    ctx.arc(x, y, bright > 0.97 ? 1.1 : 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}
