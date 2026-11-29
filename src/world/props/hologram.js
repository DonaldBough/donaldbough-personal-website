import * as THREE from 'three/webgpu';
import {
  attribute, cameraProjectionMatrix, cameraViewMatrix, hash, mix, modelNormalMatrix,
  modelViewMatrix, modelWorldMatrix, mrt, positionGeometry, screenSize, smoothstep,
  texture, time, uniform, uv, varying, vec2, vec3, vec4,
} from 'three/tsl';
import { content } from '../../content.js';
import { isTouchDevice } from '../../core/device.js';

const PORTRAIT_HEIGHT = 1.8288;
const DEPTH_SCALE = 0.20;
const PROJECTOR_HEIGHT = 0.07;
const PORTRAIT_BASE = PROJECTOR_HEIGHT + 0.004;

export function createHologram() {
  const object = new THREE.Group();
  const portrait = new THREE.Group();
  const glitch = uniform(0);
  object.add(createProjector(), portrait);

  // Models make these maps offline; the browser loads only the compact images.
  const asset = (name) => 'assets/hologram/' + name;
  const textures = new THREE.TextureLoader();
  Promise.all([
    textures.loadAsync(asset('color.jpg')),
    textures.loadAsync(asset('depth.png')),
    new THREE.ImageLoader().loadAsync(asset('mask.png')),
  ]).then(([photo, depth, mask]) => {
    photo.colorSpace = THREE.SRGBColorSpace;
    depth.generateMipmaps = false;
    depth.minFilter = THREE.LinearFilter;
    const { geometry, diameter, width, footCenter } = createPointGrid(mask);
    const cloud = new THREE.Mesh(geometry, createPointMaterial(photo, depth, diameter, width, footCenter, glitch));
    cloud.name = 'Hologram point cloud';
    cloud.raycast = () => {};
    portrait.add(cloud, createInspectTarget(width, footCenter, geometry.getAttribute('portraitSample')));
  }).catch((error) => console.error('Could not load hologram textures', error));

  let nextBurst = 4 + Math.random() * 4;
  function update(dt, elapsed, { playerPosition }) {
    const dx = playerPosition.x - object.position.x;
    const dz = playerPosition.z - object.position.z;
    const yawDelta = Math.atan2(dx, dz) - portrait.rotation.y;
    const shortestTurn = Math.atan2(Math.sin(yawDelta), Math.cos(yawDelta));
    portrait.rotation.y += shortestTurn * (1 - Math.exp(-8 * dt));

    const proximity = 1 - THREE.MathUtils.smoothstep(Math.hypot(dx, dz), 0.7, 1.55);
    const t = elapsed - nextBurst;
    if (t > 0.32) nextBurst = elapsed + 3 + Math.random() * 6;
    const burst = t >= 0 && t <= 0.32 ? Math.sin(Math.PI * t / 0.32) : 0;
    const interference = Math.pow(0.5 + 0.5 * Math.sin(elapsed * 15), 5);
    glitch.value = Math.max(0.42 * burst, proximity * (0.15 + 0.85 * interference));
  }

  return { object, interactables: [{ object, ...content.hologram }], update };
}

function createProjector() {
  const group = new THREE.Group();
  const housing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.35, PROJECTOR_HEIGHT, 48),
    new THREE.MeshStandardMaterial({ color: 0x17232d, roughness: 0.33, metalness: 0.72 }),
  );
  housing.position.y = PROJECTOR_HEIGHT / 2;
  const emitter = new THREE.Mesh(
    new THREE.TorusGeometry(0.30, 0.005, 8, 56),
    new THREE.MeshStandardMaterial({ color: 0x06242a, emissive: 0x40c8ff, emissiveIntensity: 2.8 }),
  );
  emitter.rotation.x = -Math.PI / 2;
  emitter.position.y = PROJECTOR_HEIGHT + 0.001;
  group.add(housing, emitter);
  return group;
}

function createPointGrid(mask) {
  const canvas = document.createElement('canvas');
  const targetHeight = isTouchDevice ? 310 : 600;
  canvas.width = Math.round(targetHeight * mask.width / mask.height);
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(mask, 0, 0, canvas.width, canvas.height);
  const { width, height } = canvas;
  // Read the resized mask on the CPU; discard texels with less than 38% foreground coverage.
  const pixels = ctx.getImageData(0, 0, width, height).data;
  const samples = [];
  let leftFoot = 1;
  let rightFoot = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x;
      const coverage = pixels[index * 4] / 255;
      if (coverage < 0.38) continue;
      const u = (x + 0.5) / width;
      // Save photo coordinates, a unique source-pixel index, and edge coverage for this dot.
      samples.push(u, 1 - (y + 0.5) / height, index, coverage);
      // Canvas rows start at the head; this bottom strip finds the feet and their left/right extent.
      if (y >= height * 0.93) {
        leftFoot = Math.min(leftFoot, u);
        rightFoot = Math.max(rightFoot, u);
      }
    }
  }

  // One quad has four corners and two triangles; instancing reuses it for every surviving texel.
  const quad = new THREE.PlaneGeometry(2, 2);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setIndex(quad.index);
  geometry.setAttribute('position', quad.attributes.position);
  geometry.setAttribute('uv', quad.attributes.uv);
  // One packed vec4 per instance: photo u, photo v, source-pixel index, and foreground coverage.
  geometry.setAttribute('portraitSample', new THREE.InstancedBufferAttribute(new Float32Array(samples), 4));
  geometry.instanceCount = samples.length / 4;
  const portraitWidth = PORTRAIT_HEIGHT * mask.width / mask.height;
  // Find the left/right bounds in the bottom 7% and center that span over the projector.
  const footCenter = (leftFoot + rightFoot) / 2;
  geometry.boundingSphere = new THREE.Sphere(
    new THREE.Vector3((0.5 - footCenter) * portraitWidth, PORTRAIT_BASE + PORTRAIT_HEIGHT / 2, 0),
    Math.hypot(portraitWidth / 2, PORTRAIT_HEIGHT / 2) + 0.20,
  );
  return { geometry, diameter: 1.2 * PORTRAIT_HEIGHT / height, width: portraitWidth, footCenter };
}

// CPU raycasting cannot follow shader-displaced points, so this invisible, binned silhouette is an approximate target.
// Its depth padding covers z relief and z jitter, not every sideways scatter offset.
function createInspectTarget(width, footCenter, samples) {
  const rows = 160;
  const columns = Math.round(rows * width / PORTRAIT_HEIGHT);
  const occupied = new Uint8Array(rows * columns);
  // Bin point locations into a coarse grid for the hitbox; the visible dots are still all separate.
  for (let i = 0; i < samples.count; i++) {
    const column = Math.floor(samples.getX(i) * columns);
    const row = Math.floor(samples.getY(i) * rows);
    occupied[row * columns + column] = 1;
  }

  // Each row's consecutive occupied cells become one thin box; separate runs leave larger silhouette gaps open.
  const box = new THREE.BoxGeometry(1, 1, DEPTH_SCALE + 0.11);
  const vertices = box.getAttribute('position');
  const positions = [];
  const indices = [];
  const rowHeight = PORTRAIT_HEIGHT / rows;
  for (let row = 0; row < rows; row++) {
    const centerY = PORTRAIT_BASE + (row + 0.5) * rowHeight;
    for (let column = 0; column < columns;) {
      const start = column++;
      if (!occupied[row * columns + start]) continue;
      while (column < columns && occupied[row * columns + column]) column++;
      const spanWidth = (column - start) * width / columns;
      const centerX = ((start + column) / (2 * columns) - footCenter) * width;
      const base = positions.length / 3;
      // Scale the box to one row and this run's width, move it into place, and append its offset triangles.
      for (let i = 0; i < vertices.count; i++) {
        positions.push(centerX + vertices.getX(i) * spanWidth, centerY + vertices.getY(i) * rowHeight, vertices.getZ(i));
      }
      for (const index of box.index.array) indices.push(base + index);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeBoundingBox();
  const target = new THREE.Mesh(
    geometry,
    // Double-sided faces still raycast when the player approaches from behind or is already inside.
    new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }),
  );
  target.name = 'Hologram inspect target';
  return target;
}

function createPointMaterial(photo, depth, diameter, width, footCenter, glitch) {
  const material = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    // Each dot adds light where its screen-space sprite overlaps another; source pixels are not grouped together.
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  // TSL (Three.js Shading Language) builds WGSL/GLSL expressions; swizzles select packed UVs, seed, and coverage.
  const sample = attribute('portraitSample', 'vec4');
  const coords = sample.xy;
  const seed = sample.z.toUint();
  // Hashes take an unsigned integer seed, so convert each source-pixel index before using it for this dot's flicker.
  const clock = time.mul(19);
  const phase = hash(seed).mul(Math.PI * 2);
  const packet = hash(clock.floor().toUint().add(coords.y.mul(27).floor().toUint().mul(2477)));
  const slip = packet.sub(0.5).mul(0.084).mul(glitch).mul(packet.greaterThan(0.69).select(1, 0));
  const dropout = hash(seed.add(clock.floor().toUint().mul(2147)));
  const scatter = dropout.lessThan(glitch.mul(0.28)).select(glitch, 0);
  const drift = time.mul(1.9).add(phase);
  const x = coords.x.sub(footCenter).mul(width).add(slip).add(drift.sin().mul(scatter.mul(0.045).add(0.00012)));
  const y = coords.y.mul(PORTRAIT_HEIGHT).add(PORTRAIT_BASE).add(drift.cos().mul(scatter.mul(0.023).add(0.00012)));
  const depthAt = (point) => texture(depth, point).level(0).r;
  // The depth map pushes each photo sample a little forward or back; it cannot reveal unseen sides.
  const z = depthAt(coords).sub(0.5).mul(DEPTH_SCALE).add(hash(seed.add(19)).sub(0.5).mul(scatter).mul(0.11));
  const center = vec4(x, y, z, 1);
  const viewCenter = modelViewMatrix.mul(center);

  // Vertex stage: place each shared quad at this sample, then offset corners along camera right/up to face the camera.
  const projectedHeight = cameraProjectionMatrix.element(1).element(1).mul(screenSize.y);
  const minDiameter = viewCenter.z.negate().mul(3.2).div(projectedHeight);
  const drawDiameter = minDiameter.max(diameter);
  const viewOffset = positionGeometry.xy.mul(drawDiameter).mul(0.5);
  material.vertexNode = cameraProjectionMatrix.mul(viewCenter.add(vec4(viewOffset, 0, 0)));

  // du/dv each step two texels; left/right and above/below depth differences estimate the surface slopes.
  const du = 2 / depth.image.width;
  const dv = 2 / depth.image.height;
  const slopeX = depthAt(coords.add(vec2(du, 0))).sub(depthAt(coords.sub(vec2(du, 0)))).mul(DEPTH_SCALE / (2 * du * width));
  // slopeY = (above depth - below depth) * DEPTH_SCALE / (2 * dv * PORTRAIT_HEIGHT).
  // 2*dv is their UV separation; portrait height converts it to scene-space vertical separation.
  const slopeY = depthAt(coords.add(vec2(0, dv))).sub(depthAt(coords.sub(vec2(0, dv)))).mul(DEPTH_SCALE / (2 * dv * PORTRAIT_HEIGHT));
  const localNormal = vec3(slopeX.negate(), slopeY.negate(), 1).normalize();
  const viewNormal = cameraViewMatrix.mul(vec4(modelNormalMatrix.mul(localNormal), 0)).xyz;
  const facing = viewNormal.dot(viewCenter.xyz.negate().normalize()).clamp(0, 1);
  const rim = varying(facing.oneMinus().pow(1.5));

  // Fragment stage: shade pixels covered by the camera-facing quad after the vertex stage placed it.
  const portraitColor = texture(photo, varying(coords)).rgb;
  const detail = portraitColor.dot(vec3(0.2126, 0.7152, 0.0722)).pow(0.76);
  const signal = mix(vec3(0.012, 0.085, 0.17), vec3(0.12, 0.85, 1.1), detail)
    .add(portraitColor.mul(vec3(0.22, 0.16, 0.15)))
    .add(vec3(0.10, 0.56, 0.78).mul(rim));
  const worldY = varying(modelWorldMatrix.mul(center).y);
  const scanline = worldY.mul(93).sub(time.mul(1.9)).fract();
  const scan = smoothstep(0.12, 0.5, scanline).mul(0.32).add(0.68);
  const flicker = time.mul(37.1).sin().mul(0.08).mul(glitch).add(0.92);
  // Sprite UVs measure distance from the center, fading the square quad into a soft circular dot.
  const dot = smoothstep(0.2, 1, uv().mul(2).sub(1).length()).oneMinus();
  // Keep each enlarged dot's total light about constant by reducing it with area (diameter squared).
  const footprint = varying(drawDiameter.div(diameter).pow(-2));
  const alpha = dot.mul(footprint).mul(varying(sample.w)).mul(varying(scatter.mul(-0.58).add(1)));
  const light = signal.mul(scan).mul(flicker);

  material.colorNode = vec4(light, alpha);
  material.mrtNode = mrt({ emissive: vec4(light.mul(2.2), alpha) });
  return material;
}
