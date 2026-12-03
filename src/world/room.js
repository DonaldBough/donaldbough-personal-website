import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { materials, mesh, metalFinish } from './materials.js';
import { beveledBox } from './beveledBox.js';
import { architecturalConcreteFinish, concreteFinish, shadeConcretePours } from './concrete.js';
import { CEILING_GRID, NEON, NEON_HEIGHT, PIER, ROOM, SHAFTS } from './layout.js';
import { neonStrip } from './neon.js';
import { NeonSpillMaterial } from './neonSpill.js';
import { label } from './props/keepsakes.js';

const { width, depth, height } = ROOM;
const halfW = width / 2;
const halfD = depth / 2;

export function createRoom() {
  const object = new THREE.Group();
  object.name = 'Lab 07 architecture';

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
  serviceRack.position.set(-halfW + 1, 0, -halfD + 0.39);
  object.add(serviceRack);
  const colliders = [serviceDoor, serviceRack].map((fixture) => new THREE.Box3().setFromObject(fixture));
  for (const side of [-1, 1]) {
    const { pier, footing } = createPillar(side);
    pier.position.set(side * PIER.x, 0, PIER.z);
    object.add(pier);
    colliders.push(footing.translate(pier.position));
  }
  return { object, colliders };
}

function block(parent, dimensions, position, material, { bevel = 0, castShadow = true } = {}) {
  const geometry = bevel ? beveledBox(dimensions, bevel) : new THREE.BoxGeometry(...dimensions);
  const object = mesh(geometry, material, { castShadow });
  object.position.set(...position);
  parent.add(object);
  return object;
}

function createWall(length, damaged, rear) {
  const wall = new THREE.Group();
  // A dark backing closes the joints. From the room you see the cut faces of
  // the flared concrete lips before you see the diffuser at the back.
  block(wall, [length, height, 0.11], [0, height / 2, -0.29], materials.darkMetal);
  const backplateHalfWidth = 1.52;
  const spans = rear ? [[-length / 2 + 0.06, -backplateHalfWidth], [backplateHalfWidth, length / 2 - 0.06]]
    : [[-length / 2 + 0.06, length / 2 - 0.06]];
  const spill = spans.map(([start, end]) => {
    const strip = neonStrip(end - start, NEON.red, { height: 0.064, damaged, spillStrength: 0.48 });
    strip.object.position.set((start + end) / 2, NEON_HEIGHT + 0.012, -0.167);
    wall.add(strip.object);
    return strip.spill;
  });
  if (rear) {
    block(wall, [2 * backplateHalfWidth, 0.207, 0.041], [0, NEON_HEIGHT + 0.009, -0.153], materials.darkMetal);
  }
  for (const y of [NEON_HEIGHT - 0.107, NEON_HEIGHT + 0.12]) {
    block(wall, [length, 0.023, 0.043], [0, y, -0.148], materials.gunmetal);
  }

  const concrete = [0x85837e, 0x8a8883, 0x8d8a85].map(color => shadeConcretePours(new NeonSpillMaterial({
    ...architecturalConcreteFinish(), color,
  }, ...spill)));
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
      for (const [y, z] of [[0.52, 0], [2.9, 0.09], [4.61, 0.09], [6.91, 0.09]]) {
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
  const bevel = 0.008;
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: width - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1,
  });
  geometry.translate(0, 0, bevel - width / 2).rotateY(Math.PI / 2);
  const uv = geometry.getAttribute('uv');
  const p = geometry.getAttribute('position');
  const n = geometry.getAttribute('normal');
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(n.getX(i));
    const ny = Math.abs(n.getY(i));
    const nz = Math.abs(n.getZ(i));
    if (ny >= nx && ny >= nz) uv.setXY(i, p.getX(i) / 1.65, p.getZ(i) / 1.65);
    else uv.setXY(i, (nx >= nz ? p.getZ(i) : p.getX(i)) / 1.65, p.getY(i) / 1.65);
  }
  return geometry;
}

function createPillar(side) {
  const pier = new THREE.Group();
  pier.name = side < 0 ? 'West concrete V' : 'East concrete V';
  const footingMaterial = new THREE.MeshStandardMaterial({ ...architecturalConcreteFinish(), color: 0x8a8781 });
  block(pier, [2.02, 1.35, 1.62], [0, 0.52, 0], footingMaterial, { bevel: 0.08 });
  const fork = [0, 1.15, 0];
  for (const [end, beamWidth, beamDepth] of [
    [[side * 7.95, height + 0.25, 7.85], 2.48, 1.86],
    [[-side * 2.10, height + 0.25, -6.10], 2.27, 1.80],
  ]) {
    pier.add(createPierBeam(fork, end, beamWidth, beamDepth));
  }
  const footing = new THREE.Box3(
    new THREE.Vector3(-1.75, 0, -1.45),
    new THREE.Vector3(1.75, 3, 1.70),
  );
  return { pier, footing };
}

function createPierBeam(start, end, width, depth) {
  const beam = new THREE.Group();
  const axis = new THREE.Vector3(...end).sub(new THREE.Vector3(...start));
  const length = axis.length();
  axis.normalize();
  const across = axis.clone().cross(new THREE.Vector3(0, 0, 1)).normalize();
  const front = across.clone().cross(axis);
  beam.position.fromArray(start).lerp(new THREE.Vector3(...end), 0.5);
  beam.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(across, axis, front));

  // Cut the channel into the opening-facing side chamfer of each diagonal.
  // Both broad front faces remain uninterrupted concrete.
  const w = width / 2;
  const d = depth / 2;
  const innerSide = -Math.sign(end[0] - start[0]);
  const chamfer = 0.40;
  const edge = (side) => {
    const stops = side === innerSide ? [0, 0.29, 0.36, 0.64, 0.71, 1] : [0, 1];
    return stops.map(t => {
      const inset = t === 0.36 || t === 0.64 ? 0.075 : 0;
      return [side * (w - chamfer + t * chamfer - inset), d - t * chamfer - inset];
    });
  };
  const corners = [
    ...edge(-1).reverse(), ...edge(1),
    [w, -d + 0.10], [w - 0.10, -d], [-w + 0.10, -d], [-w, -d + 0.10],
  ];
  const profile = new THREE.Shape(corners.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geometry = new THREE.ExtrudeGeometry(profile, { depth: length, bevelEnabled: false });
  geometry.translate(0, 0, -length / 2).rotateX(-Math.PI / 2);
  const uv = geometry.getAttribute('uv');
  const p = geometry.getAttribute('position');
  const n = geometry.getAttribute('normal');
  for (let i = 0; i < uv.count; i++) {
    const u = Math.abs(n.getX(i)) > Math.abs(n.getZ(i)) ? p.getZ(i) : p.getX(i);
    uv.setXY(i, u / 1.65, p.getY(i) / 1.65);
  }
  const strip = neonStrip(length - 0.30, NEON.red, { height: 0.052, spillStrength: 0.38 });
  const stripNormal = new THREE.Vector3(innerSide, 0, 1).normalize();
  const stripAxis = new THREE.Vector3(0, 1, 0);
  const stripAcross = stripNormal.clone().cross(stripAxis);
  strip.object.position.set(innerSide * (w - chamfer / 2), 0, d - chamfer / 2)
    .addScaledVector(stripNormal, -0.080);
  strip.object.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(stripAxis, stripAcross, stripNormal));
  const concrete = shadeConcretePours(new NeonSpillMaterial({ ...architecturalConcreteFinish(), color: 0x8a8781 }, strip.spill));
  beam.add(mesh(geometry, concrete), strip.object);
  return beam;
}

function createCeiling() {
  const ceiling = new THREE.Group();
  ceiling.name = 'Coffered concrete ceiling';
  const concrete = new THREE.MeshStandardMaterial({ ...concreteFinish([2, 1]), color: 0x64636a });
  const soffit = new THREE.MeshStandardMaterial({ ...concreteFinish([2, 2]), color: 0x4a4954 });
  const { x, z } = CEILING_GRID;
  const ribWidth = 0.53;
  const recess = 1.12;
  const wells = SHAFTS.map(({ bounds }) => bounds);

  for (let j = 0; j < z.length - 1; j++) {
    const [z0, z1] = [z[j], z[j + 1]];
    for (let i = 0; i < x.length - 1; i++) {
      const [x0, x1] = [x[i], x[i + 1]];
      if (wells.some(([l, r, b, f]) => x0 >= l && x1 <= r && z0 >= b && z1 <= f)) continue;
      block(ceiling, [x1 - x0, 0.22, z1 - z0], [(x0 + x1) / 2, height + recess, (z0 + z1) / 2],
        soffit, { castShadow: false });
    }
  }

  // Leave the ribs around each light well and omit the spans across its opening.
  for (const ribX of x) {
    for (let j = 0; j < z.length - 1; j++) {
      const [z0, z1] = [z[j], z[j + 1]];
      if (wells.some(([l, r, b, f]) => ribX > l && ribX < r && z0 >= b && z1 <= f)) continue;
      block(ceiling, [ribWidth, recess, z1 - z0], [ribX, height + recess / 2, (z0 + z1) / 2],
        concrete, { bevel: 0.031, castShadow: false });
    }
  }
  for (const ribZ of z) {
    for (let i = 0; i < x.length - 1; i++) {
      const [x0, x1] = [x[i], x[i + 1]];
      if (wells.some(([l, r, b, f]) => ribZ > b && ribZ < f && x0 >= l && x1 <= r)) continue;
      block(ceiling, [x1 - x0 - ribWidth, recess, ribWidth], [(x0 + x1) / 2, height + recess / 2, ribZ],
        concrete, { bevel: 0.031, castShadow: false });
    }
  }

  // Batch the repeated concrete pieces into two draw calls, including in the floor reflection.
  for (const finish of [concrete, soffit]) {
    const parts = ceiling.children.filter(part => part.material === finish);
    const geometries = parts.map(part => part.geometry.translate(part.position.x, part.position.y, part.position.z));
    ceiling.remove(...parts);
    ceiling.add(mesh(mergeGeometries(geometries), finish, { castShadow: false }));
    for (const geometry of geometries) geometry.dispose();
  }

  const wellWall = new THREE.MeshStandardMaterial({
    ...concreteFinish([2, 1]), color: 0x1b3058, emissive: 0x173c8e, emissiveIntensity: 0.24,
  });
  const trim = new THREE.MeshStandardMaterial({ ...metalFinish, color: 0x292e39, metalness: 0.64, roughness: 0.52 });
  const blueGlass = new THREE.MeshStandardMaterial({ color: 0x102557, emissive: 0x135cff, emissiveIntensity: 1.62 });
  const wellDepth = 2.05;
  for (const { bounds: [left, right, rear, front], source: [cx, , cz] } of SHAFTS) {
    const w = right - left - ribWidth;
    const d = front - rear - ribWidth;
    const innerY = height + wellDepth / 2;
    for (const side of [-1, 1]) {
      block(ceiling, [0.14, wellDepth, d], [cx + side * (w / 2 + 0.06), innerY, cz], wellWall);
      block(ceiling, [w, wellDepth, 0.14], [cx, innerY, cz + side * (d / 2 + 0.06)], wellWall);
    }
    const fixtureY = height + wellDepth;
    block(ceiling, [w, 0.25, d], [cx, fixtureY, cz], trim);
    block(ceiling, [w - 0.52, 0.052, d - 0.52], [cx, fixtureY - 0.147, cz], blueGlass);
    for (const offset of [-0.27, 0, 0.27]) {
      block(ceiling, [0.065, 0.095, d - 0.44], [cx + offset * w, fixtureY - 0.21, cz], trim);
    }
    const bounce = new THREE.PointLight(NEON.cobalt, 14, 9, 1.8);
    bounce.position.set(cx, height + 0.5, cz);
    ceiling.add(bounce);
  }
  return ceiling;
}

function createServiceDoor() {
  const group = new THREE.Group();
  group.position.set(-halfW + 2.7, 0, -halfD + 0.12);
  const recess = new THREE.MeshStandardMaterial({ color: 0x121417, roughness: 0.8 });
  const status = new THREE.MeshStandardMaterial({ color: 0x221513, emissive: 0xff7330, emissiveIntensity: 1.65 });
  block(group, [2.06, 2.94, 0.18], [0, 1.47, 0.04], materials.paintedMetal, { bevel: 0.017 });
  block(group, [1.81, 2.57, 0.21], [0, 1.29, 0.09], recess);
  for (const x of [-0.44, 0.44]) {
    block(group, [0.855, 2.41, 0.10], [x, 1.23, 0.18], materials.paintedMetal, { bevel: 0.011 });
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
  object.position.set(halfW - 2.7, 2.38, -halfD + 0.003);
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
