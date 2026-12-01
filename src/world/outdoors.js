import * as THREE from 'three/webgpu';
import { abs, cos, float, hash, instanceIndex, mix, mx_noise_float, normalize, positionLocal, pow, sin, smoothstep, time, uniform, vec3 } from 'three/tsl';
import { mesh } from './materials.js';
import { cornTexture, paintedSignTexture, soilTexture, woodPlankTexture, SIGN_FONT } from './textures.js';
import { SUN_DIRECTION } from './lighting.js';
import { ROOM } from './room.js';

const SKY_RADIUS = 60;
const GROUND_Y = -0.9;
const FIELD_EDGE = -ROOM.width / 2 - 9;

// Everything outside the west windows: a sunset sky, a road, the Jasper sign, a cornfield, a barn and a silo.
// The building has no exterior; only what the windows can see is built.
export function createOutdoors() {
  const group = new THREE.Group();
  group.add(createSky(), createGround(), createCorn(), createTreeLine());

  const barn = createBarn();
  barn.position.set(-34, GROUND_Y, -14);
  barn.rotation.y = Math.PI / 2 - 0.25;
  const silo = createSilo();
  silo.position.set(-31, GROUND_Y, -5.5);
  const sign = createJasperSign();
  sign.object.position.set(-10.5, GROUND_Y, 3.2);
  sign.object.rotation.y = Math.PI / 2 - 0.5;
  group.add(barn, silo, sign.object, createFence(), createPoles());

  return { object: group, ready: sign.ready };
}

function createSky() {
  const material = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false });
  const sun = uniform(SUN_DIRECTION);
  const dir = normalize(positionLocal);
  const h = dir.y;

  const horizon = vec3(1.0, 0.52, 0.24);
  const band = vec3(0.92, 0.42, 0.38);
  const zenith = vec3(0.16, 0.18, 0.4);
  const sky = mix(mix(horizon, band, smoothstep(0.0, 0.16, h)), zenith, smoothstep(0.12, 0.65, h));

  // Thin streaky clouds lit pink from below.
  const flat = dir.xz.div(h.max(0.04)).mul(0.6);
  const streaks = smoothstep(0.15, 0.6, mx_noise_float(vec3(flat.x.mul(0.35), flat.y.mul(1.6), time.mul(0.01))));
  const cloudBand = smoothstep(0.03, 0.1, h).mul(smoothstep(0.45, 0.2, h));
  const clouded = mix(sky, vec3(1.0, 0.62, 0.52), streaks.mul(cloudBand).mul(0.55));

  const towardSun = dir.dot(sun).max(0);
  const glow = vec3(1.0, 0.58, 0.28).mul(pow(towardSun, 6).mul(0.55).add(pow(towardSun, 48).mul(1.2)));
  const disc = vec3(1.0, 0.86, 0.6).mul(smoothstep(0.9985, 0.9993, towardSun).mul(5));
  const ground = vec3(0.55, 0.3, 0.16);
  material.colorNode = mix(ground, clouded.add(glow).add(disc), smoothstep(-0.03, 0.0, h));

  const sphere = new THREE.Mesh(new THREE.SphereGeometry(SKY_RADIUS, 48, 24), material);
  sphere.raycast = () => {};
  return sphere;
}

function createGround() {
  const group = new THREE.Group();
  const grass = mesh(
    new THREE.CircleGeometry(SKY_RADIUS, 48),
    new THREE.MeshStandardMaterial({ color: 0x6b6a2c, roughness: 1 }),
    { castShadow: false },
  );
  grass.rotation.x = -Math.PI / 2;
  grass.position.y = GROUND_Y - 0.02;

  const fieldLength = SKY_RADIUS + FIELD_EDGE;
  const soil = mesh(new THREE.PlaneGeometry(fieldLength, 90), new THREE.MeshStandardMaterial({ map: soilTexture([fieldLength / 4, 90 / 4]), roughness: 1 }), { castShadow: false });
  soil.rotation.x = -Math.PI / 2;
  soil.position.set(FIELD_EDGE - fieldLength / 2, GROUND_Y - 0.01, 0);

  // A county road runs north to south past the windows.
  const road = mesh(new THREE.PlaneGeometry(4, 120), new THREE.MeshStandardMaterial({ color: 0x5c5650, roughness: 0.95 }), { castShadow: false });
  road.rotation.x = -Math.PI / 2;
  road.position.set(-ROOM.width / 2 - 4, GROUND_Y, 0);
  group.add(grass, soil, road);
  return group;
}

// Thousands of corn plants as crossed alpha-tested quads in one instanced mesh, swaying in the wind.
function createCorn() {
  const plant = new THREE.PlaneGeometry(1.1, 2.3);
  plant.translate(0, 1.15, 0);
  const crossed = mergeCrossed(plant);

  const map = cornTexture();
  const material = new THREE.MeshStandardNodeMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 });
  material.emissive = new THREE.Color(0x3a2808);
  material.emissiveMap = map;

  // Bend more toward the top of the stalk; each plant gets its own phase so the field ripples.
  const phase = hash(instanceIndex).mul(6.283);
  const bend = pow(positionLocal.y.div(2.3), 2);
  const gust = sin(time.mul(0.9).add(positionLocal.x.mul(0.1))).mul(0.5).add(0.5);
  const sway = sin(time.mul(1.7).add(phase)).mul(0.07).add(gust.mul(0.08));
  material.positionNode = positionLocal.add(vec3(sway.mul(bend), float(0), cos(time.mul(1.3).add(phase)).mul(0.04).mul(bend)));

  const positions = [];
  for (let z = -45; z <= 45; z += 0.95) {
    for (let x = FIELD_EDGE - 0.5; x > -SKY_RADIUS + 4; x -= 0.45) {
      const inYard = x > -42 && x < -24 && z > -22 && z < -1;
      if (inYard || Math.hypot(x, z) > SKY_RADIUS - 5) continue;
      positions.push([x + (Math.random() - 0.5) * 0.2, z + (Math.random() - 0.5) * 0.25]);
    }
  }
  const corn = new THREE.InstancedMesh(crossed, material, positions.length);
  const matrix = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  positions.forEach(([x, z], i) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * Math.PI);
    s.setScalar(0.85 + Math.random() * 0.3);
    matrix.compose(new THREE.Vector3(x, GROUND_Y, z), q, s);
    corn.setMatrixAt(i, matrix);
  });
  corn.raycast = () => {};
  return corn;
}

function mergeCrossed(plane) {
  const second = plane.clone().rotateY(Math.PI / 2);
  const merged = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const a = plane.attributes[name].array;
    const b = second.attributes[name].array;
    const data = new Float32Array(a.length + b.length);
    data.set(a);
    data.set(b, a.length);
    merged.setAttribute(name, new THREE.BufferAttribute(data, plane.attributes[name].itemSize));
  }
  const ia = plane.index.array;
  const offset = plane.attributes.position.count;
  merged.setIndex([...ia, ...Array.from(ia, (i) => i + offset)]);
  return merged;
}

// A dark band of hardwoods on the horizon.
function createTreeLine() {
  const geometry = new THREE.IcosahedronGeometry(1, 1);
  const material = new THREE.MeshStandardMaterial({ color: 0x232b14, roughness: 1, flatShading: true });
  const count = 220;
  const trees = new THREE.InstancedMesh(geometry, material, count);
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const angle = Math.PI / 2 + (i / count) * Math.PI + (Math.random() - 0.5) * 0.05;
    const r = SKY_RADIUS - 6 - Math.random() * 3;
    const size = 1.2 + Math.random() * 1.4;
    matrix.compose(
      new THREE.Vector3(Math.cos(angle) * r, GROUND_Y + size * 1.1, Math.sin(angle) * r),
      new THREE.Quaternion(),
      new THREE.Vector3(size * 1.2, size * 1.1, size * 1.2),
    );
    trees.setMatrixAt(i, matrix);
  }
  trees.raycast = () => {};
  return trees;
}

function createBarn() {
  const group = new THREE.Group();
  const w = 9, wall = 4.4, peak = 7.6, length = 12;
  const red = new THREE.MeshStandardMaterial({ map: woodPlankTexture({ planks: 8, hue: 6, light: 30, seed: 21, vertical: true, repeat: [0.5, 0.25] }), color: 0xc4473a, roughness: 0.9 });
  const white = new THREE.MeshStandardMaterial({ color: 0xece3d0, roughness: 0.8 });
  const roof = new THREE.MeshStandardMaterial({ color: 0x3b3b3d, roughness: 0.6, metalness: 0.5 });

  // Gambrel profile extruded along the barn's length.
  const profile = new THREE.Shape()
    .moveTo(-w / 2, 0).lineTo(w / 2, 0).lineTo(w / 2, wall)
    .lineTo(w * 0.3, wall + 2.2).lineTo(0, peak).lineTo(-w * 0.3, wall + 2.2).lineTo(-w / 2, wall).closePath();
  const body = mesh(new THREE.ExtrudeGeometry(profile, { depth: length, bevelEnabled: false }), red);
  body.position.z = -length / 2;
  group.add(body);

  // Roof panels follow the four gambrel slopes.
  const slopes = [[[w / 2, wall], [w * 0.3, wall + 2.2]], [[w * 0.3, wall + 2.2], [0, peak]]];
  for (const mirror of [1, -1]) {
    for (const [[x0, y0], [x1, y1]] of slopes) {
      const len = Math.hypot(x1 - x0, y1 - y0) + 0.3;
      const panel = mesh(new THREE.BoxGeometry(len, 0.12, length + 0.6), roof);
      panel.position.set(mirror * (x0 + x1) / 2, (y0 + y1) / 2 + 0.06, 0);
      panel.rotation.z = mirror * Math.atan2(y1 - y0, x1 - x0);
      group.add(panel);
    }
  }

  // Front gable (+z): big doors with white X bracing and a hayloft door.
  const front = length / 2 + 0.02;
  const trim = (wd, ht, x, y, rot = 0) => {
    const piece = mesh(new THREE.BoxGeometry(wd, ht, 0.08), white);
    piece.position.set(x, y, front);
    piece.rotation.z = rot;
    group.add(piece);
  };
  for (const side of [-1, 1]) {
    const cx = side * 1.1;
    trim(2.2, 0.18, cx, 3.2);
    trim(2.2, 0.18, cx, 0.1);
    trim(0.18, 3.2, cx - 1.1 + 0.09, 1.65);
    trim(0.18, 3.2, cx + 1.1 - 0.09, 1.65);
    trim(0.16, 3.6, cx, 1.65, 0.6);
    trim(0.16, 3.6, cx, 1.65, -0.6);
  }
  trim(1.6, 0.14, 0, 5.0);
  trim(1.6, 0.14, 0, 6.2);
  trim(0.14, 1.2, -0.8, 5.6);
  trim(0.14, 1.2, 0.8, 5.6);
  return group;
}

function createSilo() {
  const group = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0xb8b4aa, roughness: 0.45, metalness: 0.75 });
  const r = 2.2, h = 11;
  const tube = mesh(new THREE.CylinderGeometry(r, r, h, 40, 12), metal);
  tube.position.y = h / 2;
  const dome = mesh(new THREE.SphereGeometry(r, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2), metal);
  dome.scale.y = 0.55;
  dome.position.y = h;
  group.add(tube, dome);
  // Corrugation rings catch the low sun.
  for (let y = 0.9; y < h; y += 0.9) {
    const ring = mesh(new THREE.TorusGeometry(r + 0.02, 0.03, 6, 40), metal, { castShadow: false });
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    group.add(ring);
  }
  return group;
}

function createJasperSign() {
  const group = new THREE.Group();
  const post = new THREE.MeshStandardMaterial({ color: 0x4a3420, roughness: 0.9 });
  for (const x of [-1.15, 1.15]) {
    const leg = mesh(new THREE.BoxGeometry(0.14, 2.6, 0.14), post);
    leg.position.set(x, 1.3, 0);
    group.add(leg);
  }
  const boardMaterial = new THREE.MeshStandardMaterial({ roughness: 0.8 });
  const board = mesh(new THREE.BoxGeometry(2.8, 1.4, 0.08), [post, post, post, post, boardMaterial, post]);
  board.position.set(0, 1.9, 0.08);
  group.add(board);

  const draw = () => {
    boardMaterial.map = paintedSignTexture([
      { text: 'Welcome to', size: 92, y: 120 },
      { text: 'Jasper', size: 210, y: 270 },
      { text: 'INDIANA', size: 64, y: 420, font: 'Georgia, serif' },
    ]);
    boardMaterial.needsUpdate = true;
  };
  const ready = document.fonts.load(`100px "${SIGN_FONT}"`).then(draw).catch(draw);
  return { object: group, ready };
}

// A split-rail fence between the road and the field.
function createFence() {
  const group = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b5238, roughness: 0.95 });
  const x = FIELD_EDGE + 1.2;
  for (let z = -30; z <= 30; z += 3) {
    const postMesh = mesh(new THREE.BoxGeometry(0.12, 1.2, 0.12), wood, { castShadow: false });
    postMesh.position.set(x, GROUND_Y + 0.6, z);
    group.add(postMesh);
    if (z < 30) {
      for (const y of [0.45, 0.9]) {
        const rail = mesh(new THREE.BoxGeometry(0.07, 0.09, 3.1), wood, { castShadow: false });
        rail.position.set(x, GROUND_Y + y, z + 1.5);
        group.add(rail);
      }
    }
  }
  return group;
}

// Telephone poles marching along the road, with sagging wires.
function createPoles() {
  const group = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x3e2e20, roughness: 0.95 });
  const x = -ROOM.width / 2 - 6.8;
  const tops = [];
  for (let z = -36; z <= 36; z += 14) {
    const pole = mesh(new THREE.CylinderGeometry(0.1, 0.13, 8, 8), wood, { castShadow: false });
    pole.position.set(x, GROUND_Y + 4, z);
    const arm = mesh(new THREE.BoxGeometry(0.1, 0.1, 1.4), wood, { castShadow: false });
    arm.position.set(x, GROUND_Y + 7.4, z);
    group.add(pole, arm);
    tops.push(z);
  }
  const wire = new THREE.LineBasicMaterial({ color: 0x1a1410 });
  for (const offset of [-0.6, 0.6]) {
    const points = [];
    for (let i = 0; i < tops.length - 1; i++) {
      for (let t = 0; t <= 1; t += 0.1) {
        const z = tops[i] + (tops[i + 1] - tops[i]) * t;
        points.push(new THREE.Vector3(x + offset * 0.1, GROUND_Y + 7.45 - Math.sin(t * Math.PI) * 0.5, z + offset));
      }
    }
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), wire));
  }
  return group;
}
