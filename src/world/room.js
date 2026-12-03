import * as THREE from 'three/webgpu';
import { materials, mesh } from './materials.js';
import { concreteFinish, createFloor } from './concrete.js';
import { NEON, NEON_HEIGHT, ROOM, SHAFTS } from './layout.js';
import { neonStrip } from './neon.js';
import { NeonSpillMaterial } from './neonSpill.js';
import { label } from './props/keepsakes.js';

const { width, depth, height } = ROOM;
const halfW = width / 2;
const halfD = depth / 2;

export function createRoom() {
  const object = new THREE.Group();
  object.name = 'Lab 07 architecture';
  object.add(createFloor());

  for (const [length, x, z, yaw] of [
    [width, 0, -halfD, 0], [width, 0, halfD, Math.PI],
    [depth, -halfW, 0, Math.PI / 2], [depth, halfW, 0, -Math.PI / 2],
  ]) {
    const wall = createWall(length, yaw === Math.PI / 2, z === -halfD);
    wall.position.set(x, 0, z);
    wall.rotation.y = yaw;
    object.add(wall);
  }

  const serviceDoor = createServiceDoor();
  object.add(createCeiling(), serviceDoor, createRearSign());
  const serviceRack = createServiceRack();
  serviceRack.position.set(-7.15, 0, -halfD + 0.39);
  object.add(serviceRack);
  const colliders = [serviceDoor, serviceRack].map((fixture) => new THREE.Box3().setFromObject(fixture));
  for (const [x, z, lean, pillarWidth, pillarDepth, id] of [
    [-4.65, -3.22, 1, 1.48, 1.48, 'A1'],
    [5.15, 0.20, -1, 1.78, 1.60, 'A2'],
    [-6.4, -7.6, -1, 1.36, 1.34, 'B1'],
    [6.4, -7.6, 1, 1.39, 1.34, 'B2'],
  ]) {
    const pillar = createPillar(lean, pillarWidth, pillarDepth, id);
    pillar.position.set(x, 0, z);
    object.add(pillar);

    // The footing is wider than the raised knee.
    const foot = lean * -0.68;
    const walkable = lean * -0.12;
    colliders.push(new THREE.Box3(
      new THREE.Vector3(x + Math.min(foot, walkable) - pillarWidth * 0.65, 0, z - pillarDepth * 0.63),
      new THREE.Vector3(x + Math.max(foot, walkable) + pillarWidth * 0.65, 2, z + pillarDepth * 0.63),
    ));
  }
  return { object, colliders };
}

function block(parent, dimensions, position, material, options) {
  const object = mesh(new THREE.BoxGeometry(...dimensions), material, options);
  object.position.set(...position);
  parent.add(object);
  return object;
}

function createWall(length, damaged, rear) {
  const wall = new THREE.Group();
  // A dark backing closes the joints. From the room you see the cut faces of
  // the flared concrete lips before you see the diffuser at the back.
  block(wall, [length, height, 0.11], [0, height / 2, -0.29], materials.darkMetal);
  const spans = rear ? [[-length / 2 + 0.06, -3.0], [5.45, length / 2 - 0.06]]
    : [[-length / 2 + 0.06, length / 2 - 0.06]];
  const spill = spans.map(([start, end]) => {
    const strip = neonStrip(end - start, NEON.red, { height: 0.155, damaged });
    strip.object.position.set((start + end) / 2, NEON_HEIGHT + 0.012, -0.167);
    wall.add(strip.object);
    return strip.spill;
  });
  if (rear) {
    block(wall, [8.45, 0.207, 0.041], [1.225, NEON_HEIGHT + 0.009, -0.153], materials.darkMetal);
  }
  for (const y of [NEON_HEIGHT - 0.107, NEON_HEIGHT + 0.12]) {
    block(wall, [length, 0.023, 0.043], [0, y, -0.148], materials.gunmetal);
  }

  const concrete = [0x6f6f78, 0x76747b, 0x797980].map(color => new NeonSpillMaterial({
    ...concreteFinish(), color,
  }, ...spill));
  const bays = Math.round(length / 3.5);
  const bay = length / bays;
  const base = NEON_HEIGHT;
  const shelter = 0.208;
  const sill = wallPanel(bay - 0.025, [
    [0.15, -0.23], [base - 0.106, -0.23], [base - 0.106, -0.15],
    [base - 0.289, 0.22], [base - 0.43, 0.22], [base - 0.62, 0], [0.15, 0],
  ]);
  const head = wallPanel(bay - 0.025, [
    [base + 0.106, -0.23], [height, -0.23], [height, 0.09], [base + 0.62, 0.09],
    [base + 0.43, shelter], [base + 0.287, shelter], [base + 0.106, -0.15],
  ]);
  const ties = new THREE.InstancedMesh(new THREE.CircleGeometry(0.035, 12), new THREE.MeshStandardMaterial({
    color: 0x363337, roughness: 0.95,
  }), bays * 8);
  const matrix = new THREE.Matrix4();
  let socket = 0;
  for (let i = 0; i < bays; i++) {
    const x = -length / 2 + bay * (i + 0.5);
    for (const [geometry, finish] of [[sill, concrete[i % 3]], [head, concrete[(i + 1) % 3]]]) {
      const panel = mesh(geometry, finish);
      panel.position.x = x;
      wall.add(panel);
    }
    for (const dx of [-bay / 2 + 0.37, bay / 2 - 0.37]) {
      for (const [y, z] of [[0.57, 0], [2.9, 0], [4.61, 0.09], [6.91, 0.09]]) {
        ties.setMatrixAt(socket++, matrix.makeTranslation(x + dx, y, z + 0.0015));
      }
    }
    if (i > 0) {
      block(wall, [0.066, 0.216, 0.040], [x - bay / 2, base + 0.008, -0.137], materials.gunmetal);
    }
  }
  wall.add(ties);
  block(wall, [length, 0.15, 0.065], [0, 0.075, 0.016], materials.darkMetal);
  return wall;
}

function wallPanel(width, outline) {
  const shape = new THREE.Shape(outline.map(([y, z]) => new THREE.Vector2(-z, y)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
  geometry.translate(0, 0, -width / 2).rotateY(Math.PI / 2);
  const uv = geometry.getAttribute('uv');
  const p = geometry.getAttribute('position');
  const n = geometry.getAttribute('normal');
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (Math.abs(n.getX(i)) > 0.8 ? p.getZ(i) : p.getX(i)) / 1.65, p.getY(i) / 1.65);
  }
  return geometry;
}

function createPillar(lean, width, depth, id) {
  const group = new THREE.Group();
  group.name = `Concrete pier ${id}`;
  const knee = NEON_HEIGHT;
  const ring = (y, center, w, d) => [y, center * lean, w * width / 2, d * depth / 2];
  const footing = ring(0, -0.68, 1.23, 1.21);
  const lowerLip = ring(knee - 0.195, 0.31, 0.94, 1.05);
  const lowerSeat = ring(knee - 0.105, 0.33, 0.72, 0.78);
  const upperSeat = ring(knee + 0.10, 0.35, 0.74, 0.77);
  const upperLip = ring(knee + 0.27, 0.38, 1.03, 1.09);
  const strip = neonStrip(width * 0.72, NEON.red, { height: 0.13 });
  strip.object.position.set(0.34 * lean, knee, depth * 0.385);
  const concrete = new NeonSpillMaterial({ ...concreteFinish(), color: 0x85848a }, strip.spill);
  const baseMetal = new THREE.MeshStandardMaterial({ color: 0x27272b, metalness: 0.66, roughness: 0.43 });
  const lens = new THREE.MeshStandardMaterial({ color: 0x681a0c, emissive: 0xff3f0d, emissiveIntensity: 0.82, roughness: 0.7 });
  group.add(
    mesh(pierProfile([footing, ring(0.16, -0.65, 1.21, 1.20)]), baseMetal),
    mesh(pierProfile([ring(0.16, -0.65, 1.21, 1.20), ring(0.28, -0.61, 1.17, 1.17),
      ring(knee - 0.42, 0.25, 0.91, 0.96), lowerLip, lowerSeat]), concrete),
    mesh(pierProfile([upperSeat, upperLip, ring(knee + 0.66, 0.37, 1.08, 1.16),
      ring(height - 0.35, -0.66, 1.29, 1.18), ring(height, -0.73, 1.36, 1.21)]), concrete),
    mesh(pierProfile([lowerSeat, upperSeat]), lens, { castShadow: false }),
    mesh(pierProfile([ring(knee - 0.016, 0.34, 0.751, 0.795), ring(knee + 0.018, 0.34, 0.753, 0.797)]),
      strip.object.material, { castShadow: false }),
  );
  // The source transform for the spill follows the front face of the recessed band.
  strip.object.visible = false;
  group.add(strip.object);

  const edge = new THREE.PointLight(NEON.red, 2.5, 3.5, 1.8);
  edge.position.set(lean * 0.39, knee - 0.08, depth * 0.65);
  group.add(edge);
  const stencil = label(0.71, 0.25, [id], { background: null, ink: '#b2a9a2', font: 'bold 120px monospace' });
  stencil.position.set(lean * -0.16, 1.54, depth * 0.559);
  stencil.rotation.x = -0.05;
  stencil.raycast = () => {};
  group.add(stencil);
  return group;
}

// Rings carry the wide concrete chamfers through each change of slope.
function pierProfile(rings) {
  const points = rings.map(([y, x, w, d]) => {
    const bevel = Math.min(w, d) * 0.35;
    return [[-w + bevel, d], [w - bevel, d], [w, d - bevel], [w, -d + bevel],
      [w - bevel, -d], [-w + bevel, -d], [-w, -d + bevel], [-w, d - bevel]]
      .map(([u, z]) => new THREE.Vector3(x + u, y, z));
  });
  const positions = [];
  const uv = [];
  for (let level = 1; level < points.length; level++) {
    const bottom = points[level - 1];
    const top = points[level];
    for (let face = 0; face < 8; face++) {
      const next = (face + 1) % 8;
      const a = bottom[face];
      const b = bottom[next];
      const c = top[next];
      const d = top[face];
      const useX = Math.abs(a.x - b.x) > Math.abs(a.z - b.z);
      for (const point of [a, b, c, a, c, d]) {
        positions.push(point.x, point.y, point.z);
        uv.push((useX ? point.x : point.z) / 1.65, point.y / 1.65);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  return geometry;
}

function createCeiling() {
  const ceiling = new THREE.Group();
  const concrete = new THREE.MeshStandardMaterial({ ...concreteFinish([3, 2.5]), color: 0x565762 });
  const [left, right, rear, front] = [0.4, 4.15, -5.15, -2.2];
  for (const [x0, x1, z0, z1] of [
    [-halfW, left, -halfD, halfD], [right, halfW, -halfD, halfD],
    [left, right, -halfD, rear], [left, right, front, halfD],
  ]) {
    block(ceiling, [x1 - x0, 0.5, z1 - z0], [(x0 + x1) / 2, height + 0.25, (z0 + z1) / 2], concrete);
  }

  const shaftWell = new THREE.MeshStandardMaterial({
    ...concreteFinish([2, 1]), color: 0x112e63, emissive: 0x0b2c85, emissiveIntensity: 0.40,
  });
  const centerX = (left + right) / 2;
  const centerZ = (rear + front) / 2;
  block(ceiling, [right - left, 0.13, front - rear], [centerX, height + 0.76, centerZ], shaftWell);
  for (const x of [left, right]) {
    block(ceiling, [0.13, 0.78, front - rear], [x, height + 0.38, centerZ], shaftWell);
  }
  for (const z of [rear, front]) {
    block(ceiling, [right - left, 0.78, 0.13], [centerX, height + 0.38, z], shaftWell);
  }
  const apertureTrim = new THREE.MeshStandardMaterial({ color: 0x2e3446, metalness: 0.5, roughness: 0.45 });
  const blueGlass = new THREE.MeshStandardMaterial({ color: 0x0a0f25, emissive: 0x2d63ff, emissiveIntensity: 1.12 });
  for (const x of [left - 0.12, right + 0.12]) {
    block(ceiling, [0.24, 0.26, front - rear + 0.28], [x, height - 0.065, centerZ], concrete);
  }
  for (const z of [rear - 0.12, front + 0.12]) {
    block(ceiling, [right - left, 0.26, 0.24], [centerX, height - 0.065, z], concrete);
  }
  for (const { source: [x, , z], width } of SHAFTS) {
    block(ceiling, [width * 2.18, 0.14, 1.52], [x, height + 0.642, z], apertureTrim);
    block(ceiling, [width * 1.74, 0.018, 1.36], [x, height + 0.564, z], blueGlass);
  }
  for (const z of [-4.72, -3.87, -2.68]) {
    block(ceiling, [right - left, 0.19, 0.078], [centerX, height + 0.33, z], apertureTrim);
  }

  const pipe = new THREE.CylinderGeometry(0.056, 0.056, depth, 10).rotateX(Math.PI / 2);
  const collars = new THREE.CylinderGeometry(0.073, 0.073, 0.20, 10).rotateX(Math.PI / 2);
  const rail = new THREE.MeshStandardMaterial({ color: 0x3d393b, metalness: 0.56, roughness: 0.52 });
  for (const x of [-7.04, -6.80, -6.52, -6.23, -5.98]) {
    const conduit = mesh(pipe, rail, { castShadow: false });
    conduit.position.set(x, height - 0.46, 0);
    ceiling.add(conduit);
    for (const z of [-8, -4, 0, 4, 8]) {
      const collar = mesh(collars, materials.gunmetal, { castShadow: false });
      collar.position.set(x, height - 0.46, z);
      ceiling.add(collar);
    }
  }
  for (const z of [-8, -4, 0, 4, 8]) {
    block(ceiling, [1.52, 0.081, 0.092], [-6.52, height - 0.56, z], materials.gunmetal);
    for (const x of [-7.23, -5.82]) {
      block(ceiling, [0.036, 0.56, 0.037], [x, height - 0.28, z], materials.gunmetal);
    }
  }
  for (const z of [-6.15, 0.15, 5.7]) {
    block(ceiling, [width, 0.44, 0.49], [0, height - 0.22, z], concrete);
    block(ceiling, [width, 0.105, 0.68], [0, height - 0.422, z], concrete);
  }
  return ceiling;
}

function createServiceDoor() {
  const group = new THREE.Group();
  group.position.set(-5.6, 0, -halfD + 0.12);
  const recess = new THREE.MeshStandardMaterial({ color: 0x121417, roughness: 0.8 });
  const status = new THREE.MeshStandardMaterial({ color: 0x221513, emissive: 0xff7330, emissiveIntensity: 1.65 });
  block(group, [2.06, 2.94, 0.18], [0, 1.47, 0.04], materials.paintedMetal);
  block(group, [1.81, 2.57, 0.21], [0, 1.29, 0.09], recess);
  for (const x of [-0.44, 0.44]) {
    block(group, [0.855, 2.41, 0.10], [x, 1.23, 0.18], materials.paintedMetal);
  }
  block(group, [1.31, 0.038, 0.055], [0, 2.66, 0.19], status);
  const sign = label(0.82, 0.13, ['SERVICE ACCESS'], { background: '#161a1f', ink: '#c2bcc0', font: 'bold 54px monospace' });
  sign.position.set(0, 2.47, 0.239);
  group.add(sign);
  return group;
}

function createServiceRack() {
  const group = new THREE.Group();
  const panel = new THREE.MeshStandardMaterial({ color: 0x17171e, roughness: 0.74, metalness: 0.36 });
  const status = new THREE.MeshStandardMaterial({ color: 0x130903, emissive: 0xff7629, emissiveIntensity: 1.65 });
  block(group, [0.76, 2.04, 0.64], [0, 1.02, 0], materials.gunmetal);
  block(group, [0.66, 1.96, 0.04], [0, 1.03, 0.33], materials.blackPlastic);
  for (let row = 0; row < 8; row++) {
    const y = 0.34 + row * 0.201;
    block(group, [0.585, 0.16, 0.025], [0, y, 0.353], panel);
    for (let slot = 0; slot < 4; slot++) {
      block(group, [0.049, 0.014, 0.009], [-0.20 + slot * 0.073, y + 0.032, 0.370],
        (row * 7 + slot) % 3 === 0 ? status : materials.darkMetal, { castShadow: false });
    }
  }
  return group;
}

function createRearSign() {
  const object = new THREE.Group();
  object.position.set(-2.53, 2.43, -halfD + 0.003);
  const number = label(1.33, 0.83, ['07'], { background: null, ink: '#a7a3a0', font: 'bold 300px sans-serif' });
  const caption = label(1.38, 0.16, ['OPTICS RESEARCH'], { background: null, ink: '#938e8a', font: 'bold 40px monospace' });
  number.position.y = 0.20;
  caption.position.y = -0.26;
  for (const decal of [number, caption]) {
    decal.raycast = () => {};
    object.add(decal);
  }
  return object;
}
