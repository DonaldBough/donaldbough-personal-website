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

const DRINKS = {
  latte: { label: 'Latte', color: 0xc98f5f },
  matcha: { label: 'Matcha', color: 0x78a856 },
  black: { label: 'Black Coffee', color: 0x1d0f08 },
};

export function createHologram() {
  const object = new THREE.Group();
  const portrait = new THREE.Group();
  const glitch = uniform(0);
  portrait.scale.setScalar(1.045);
  object.add(createProjector(), portrait);

  const orderCup = createOrderCup();
  orderCup.position.set(-0.42, 0.92, 1.28);
  orderCup.visible = false;
  object.add(orderCup);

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

  const interactable = { object, ...content.hologram };
  let state = 'idle';
  let activeDrink = null;
  let orderStartedAt = null;

  const cupInteractable = {
    object: orderCup,
    title: 'Your Drink',
    body: 'An empty cup waiting for the next order.',
    onInteract: () => {
      if (state === 'ready') {
        const drink = DRINKS[activeDrink].label.toLowerCase();
        cupInteractable.body = `Slurp slurp. You drink the ${drink}.`;
        orderCup.liquid.visible = false;
        state = 'idle';
        activeDrink = null;
        interactable.body = content.hologram.body;
      } else if (state === 'making') {
        cupInteractable.body = 'Your drink is still being made. No slurping yet.';
      } else {
        cupInteractable.body = 'The cup is empty. Only the faint echo of slurp slurp remains.';
      }
    },
  };

  interactable.actions = Object.entries(DRINKS).map(([key, drink]) => ({
    label: drink.label,
    onSelect: () => {
      activeDrink = key;
      state = 'making';
      orderStartedAt = null;
      orderCup.visible = true;
      orderCup.liquid.visible = false;
      cupInteractable.body = `Your ${drink.label.toLowerCase()} is in progress.`;
      interactable.body = `Your ${drink.label.toLowerCase()} is being prepared at the espresso bar.`;
      return { body: interactable.body, close: true };
    },
  }));

  const baseUpdate = update;
  function updateWithOrders(dt, elapsed, context) {
    baseUpdate(dt, elapsed, context);
    if (state === 'making') {
      orderStartedAt ??= elapsed;
      if (elapsed - orderStartedAt >= 3.5) {
        state = 'ready';
        orderCup.liquid.material.color.setHex(DRINKS[activeDrink].color);
        orderCup.liquid.visible = true;
        cupInteractable.body = `Your ${DRINKS[activeDrink].label.toLowerCase()} is ready. Interact to slurp slurp.`;
        interactable.body = `Your ${DRINKS[activeDrink].label.toLowerCase()} is ready on the espresso bar.`;
      }
    }
  }

  return { object, interactables: [cupInteractable, interactable], update: updateWithOrders };
}

function createOrderCup() {
  const group = new THREE.Group();
  const ceramic = new THREE.MeshStandardMaterial({ color: 0xf0ede5, roughness: 0.48 });
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.009, 24), ceramic);
  saucer.position.y = 0.005;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.036, 0.06, 24, 1, true), ceramic);
  cup.position.y = 0.04;
  const liquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.006, 24),
    new THREE.MeshStandardMaterial({ color: 0x1d0f08, roughness: 0.25 }),
  );
  liquid.position.y = 0.067;
  liquid.visible = false;
  group.add(saucer, cup, liquid);
  group.liquid = liquid;
  return group;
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
  // photo/depth are textures; width sets portrait-local width, diameter sets base dot size, footCenter centers u, and glitch drives motion.
  // A node material lets the same TSL graph compile to WGSL on WebGPU or GLSL on WebGL2.
  const material = new THREE.MeshBasicNodeMaterial({
    // Use alpha from each sprite to fade its square corners.
    transparent: true,
    // Add the light where screen-space dots overlap; source-photo pixels remain separate.
    blending: THREE.AdditiveBlending,
    // Keep one transparent dot from writing depth that hides later dots.
    depthWrite: false,
  });
  // TSL means Three.js Shading Language: these nodes compile to WGSL or GLSL instead of evaluating as ordinary JavaScript math.
  // Each instance's vec4 stores photo u/v, source-pixel index, and mask coverage in that order.
  const sample = attribute('portraitSample', 'vec4');
  // Pick the first two vec4 fields: the normalized source-photo coordinates.
  const coords = sample.xy;
  // The third field is a source-pixel index stored as a float; hash expects its seed as an unsigned integer.
  const seed = sample.z.toUint();
  // The shader's elapsed-time value, sped up to create short glitch intervals.
  const clock = time.mul(19);
  // Give each dot a repeatable starting phase between zero and one full sine-wave turn.
  const phase = hash(seed).mul(Math.PI * 2);
  // Hash a changing time bucket plus a coarse image row, so dots in one horizontal band share a glitch decision.
  const packet = hash(clock.floor().toUint().add(coords.y.mul(27).floor().toUint().mul(2477)));
  // About 31% of bands slip in positive x; the packet sets the offset and glitch scales its size.
  const slip = packet.sub(0.5).mul(0.084).mul(glitch).mul(packet.greaterThan(0.69).select(1, 0));
  // A per-dot hash changes each time bucket, selecting which points get scattered.
  const dropout = hash(seed.add(clock.floor().toUint().mul(2147)));
  // Hashes below 28% of glitch enable extra per-dot scatter; zero removes it, but band slip and tiny drift remain.
  const scatter = dropout.lessThan(glitch.mul(0.28)).select(glitch, 0);
  // This is an angle (time times speed plus per-dot phase); the sine/cosine below turn it into motion.
  const drift = time.mul(1.9).add(phase);
  // Center photo u around the feet, map it into portrait-local x using width, then add band slip and motion.
  const x = coords.x.sub(footCenter).mul(width).add(slip).add(drift.sin().mul(scatter.mul(0.045).add(0.00012)));
  // Convert photo v to portrait-local height above its base, then add vertical motion.
  const y = coords.y.mul(PORTRAIT_HEIGHT).add(PORTRAIT_BASE).add(drift.cos().mul(scatter.mul(0.023).add(0.00012)));
  // Sample mip level 0, the full-resolution base depth image, and read its grayscale red channel.
  const depthAt = (point) => texture(depth, point).level(0).r;
  // The depth map pushes each photo sample a little forward or back; it cannot reveal unseen sides.
  // Center grayscale around zero, scale it to relief depth, and add a smaller per-dot z glitch.
  const z = depthAt(coords).sub(0.5).mul(DEPTH_SCALE).add(hash(seed.add(19)).sub(0.5).mul(scatter).mul(0.11));
  // Pack local x, y, z and point-coordinate w=1 for the matrix transform.
  const center = vec4(x, y, z, 1);
  // Transform this point center from the portrait's local space into camera/view space.
  const viewCenter = modelViewMatrix.mul(center);

  // Vertical projection scale times viewport height supplies the denominator for the screen-size calculation.
  const projectedHeight = cameraProjectionMatrix.element(1).element(1).mul(screenSize.y);
  // This view-space diameter projects to about 1.6 pixels across; NDC-to-pixel conversion uses half the viewport height.
  const minDiameter = viewCenter.z.negate().mul(3.2).div(projectedHeight);
  // Use whichever is larger: that distance-based 1.6-pixel floor or the supplied baseline diameter.
  const drawDiameter = minDiameter.max(diameter);
  // This quad has four corners/two triangles; instancing reuses the same plane geometry for all photo samples.
  // Its corners range from -1 to +1, so scale them to half-diameter offsets along camera right and up.
  const viewOffset = positionGeometry.xy.mul(drawDiameter).mul(0.5);
  // Vertex stage: offset each corner in view-space x/y (camera right/up); zero z/w keeps the center depth unchanged.
  // Move that corner around the center, then project it from view space into clip space.
  material.vertexNode = cameraProjectionMatrix.mul(viewCenter.add(vec4(viewOffset, 0, 0)));

  // Two texels in normalized horizontal texture coordinates.
  const du = 2 / depth.image.width;
  // Two texels in normalized vertical texture coordinates.
  const dv = 2 / depth.image.height;
  // (Right depth - left depth) times relief scale, divided by the samples' portrait-local horizontal separation.
  const slopeX = depthAt(coords.add(vec2(du, 0))).sub(depthAt(coords.sub(vec2(du, 0)))).mul(DEPTH_SCALE / (2 * du * width));
  // slopeY = (above depth - below depth) * DEPTH_SCALE / (2 * dv * PORTRAIT_HEIGHT).
  // 2*dv is their UV separation; times portrait height, it is their portrait-local vertical separation.
  const slopeY = depthAt(coords.add(vec2(0, dv))).sub(depthAt(coords.sub(vec2(0, dv)))).mul(DEPTH_SCALE / (2 * dv * PORTRAIT_HEIGHT));
  // A height-field normal points opposite its x/y slopes and out along local z.
  const localNormal = vec3(slopeX.negate(), slopeY.negate(), 1).normalize();
  // Transform the normal local-to-world and then world-to-view; w=0 marks it as a direction, not a position.
  const viewNormal = cameraViewMatrix.mul(vec4(modelNormalMatrix.mul(localNormal), 0)).xyz;
  // Dot surface normal with direction toward the camera: one faces the viewer, zero is edge-on.
  const facing = viewNormal.dot(viewCenter.xyz.negate().normalize()).clamp(0, 1);
  // Invert and sharpen facing so edge-on samples glow more, then pass that value to the fragment stage.
  const rim = varying(facing.oneMinus().pow(1.5));

  // Fragment stage: shade pixels covered by the camera-facing quad after the vertex stage placed it.
  // Sample the original photo color once the point's source UV reaches the fragment stage.
  const portraitColor = texture(photo, varying(coords)).rgb;
  // Estimate brightness with weighted red/green/blue contributions, then lift darker detail with power 0.76.
  const detail = portraitColor.dot(vec3(0.2126, 0.7152, 0.0722)).pow(0.76);
  // Mix deep blue into cyan according to photo brightness.
  const signal = mix(vec3(0.012, 0.085, 0.17), vec3(0.12, 0.85, 1.1), detail)
    // Add some of the original photo colors back into that cyan glow.
    .add(portraitColor.mul(vec3(0.22, 0.16, 0.15)))
    // Add cyan rim light where the estimated surface turns edge-on to the camera.
    .add(vec3(0.10, 0.56, 0.78).mul(rim));
  // Pass each center's world-space height to fragments so scanlines stay aligned with the room.
  const worldY = varying(modelWorldMatrix.mul(center).y);
  // Repeat a world-height pattern and scroll it upward as time advances.
  const scanline = worldY.mul(93).sub(time.mul(1.9)).fract();
  // Soften each scanline; it varies between 0.68 and 1 to keep the portrait visible between bright bands.
  const scan = smoothstep(0.12, 0.5, scanline).mul(0.32).add(0.68);
  // A small sine flicker varies brightness, with the glitch value controlling its strength.
  const flicker = time.mul(37.1).sin().mul(0.08).mul(glitch).add(0.92);
  // Sprite UVs belong to this quad, not the photo: remap them around the center, then fade by radial distance.
  const dot = smoothstep(0.2, 1, uv().mul(2).sub(1).length()).oneMinus();
  // Pass area compensation to fragments: doubling sprite diameter makes four times the area, so divide by size squared.
  const footprint = varying(drawDiameter.div(diameter).pow(-2));
  // Final alpha combines the round sprite, size compensation, mask edge coverage, and reduced alpha during scatter.
  const alpha = dot.mul(footprint).mul(varying(sample.w)).mul(varying(scatter.mul(-0.58).add(1)));
  // Combine the cyan photo tint, animated scanline, and subtle flicker into the fragment's emitted color.
  const light = signal.mul(scan).mul(flicker);

  // Regular scene-color output, with alpha for transparent additive blending.
  material.colorNode = vec4(light, alpha);
  // Separate emissive-buffer output, boosted so the selective post-processing bloom can see the hologram.
  material.mrtNode = mrt({ emissive: vec4(light.mul(2.2), alpha) });
  // Hand the completed TSL material back to the hologram mesh.
  return material;
}
