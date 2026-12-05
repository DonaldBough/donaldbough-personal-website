import * as THREE from 'three/webgpu';

// Procedural textures drawn with the 2D canvas API.
// Each function returns a THREE.CanvasTexture.

function createCanvas(width, height = width) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext('2d') };
}

function toTexture(canvas, { repeat = [1, 1], colorSpace = THREE.SRGBColorSpace } = {}) {
  // This wraps the canvas as a GPU texture; RepeatWrapping and repeat tile it, and anisotropy keeps it sharp at grazing angles.
  // SRGBColorSpace marks color data so lighting maths uses linear space; leave it off for data maps such as roughness or bump.
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat[0], repeat[1]);
  texture.anisotropy = 8;
  texture.colorSpace = colorSpace;
  return texture;
}

// A small seeded random generator so textures look the same on every visit.
function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Scatter soft, semi-transparent blotches to break up flat colors.
function addGrime(ctx, width, height, rand, { count = 400, color = '0,0,0', maxAlpha = 0.06, maxRadius = 18 } = {}) {
  for (let i = 0; i < count; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const r = rand() * maxRadius + 1;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, `rgba(${color},${rand() * maxAlpha})`);
    gradient.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

function addSpeckle(ctx, width, height, rand, count, alpha) {
  for (let i = 0; i < count; i++) {
    const shade = rand() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${shade},${shade},${shade},${rand() * alpha})`;
    ctx.fillRect(rand() * width, rand() * height, 1.5, 1.5);
  }
}

let concreteMaps;
let architecturalMaps;
const concreteTiles = new Map();

export function concreteTextures(repeat, architectural = false) {
  if (architectural) architecturalMaps ??= drawConcrete(true);
  else concreteMaps ??= drawConcrete();
  const maps = architectural ? architecturalMaps : concreteMaps;
  const key = architectural + ':' + repeat.join(',');
  if (!concreteTiles.has(key)) {
    const data = { repeat, colorSpace: THREE.NoColorSpace };
    concreteTiles.set(key, {
      map: toTexture(maps.color, { repeat }),
      normalMap: toTexture(maps.normal, data),
      roughnessMap: toTexture(maps.roughness, data),
    });
  }
  return concreteTiles.get(key);
}

function drawConcrete(architectural = false) {
  const size = 512;
  const color = createCanvas(size);
  const height = createCanvas(size);
  const roughness = createCanvas(size);
  const rand = random(37);
  const fields = [[5, 7], [21, 13], [49, 8], [71, 63], [137, 119]].map(([cols, rows]) => ({
    cols, rows, values: Float32Array.from({ length: cols * rows }, () => rand() - 0.5),
  }));
  const albedo = color.ctx.createImageData(size, size);
  const relief = height.ctx.createImageData(size, size);
  const rough = roughness.ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [cloud, grit, grain, sand, fleck] = fields.map(field => sampleGrid(field, x / size, y / size));
      const speck = rand() - 0.5;
      // Cast faces have fine mineral grain and faint mold impressions, with a dry, high-roughness finish.
      const board = Math.floor(y / 64);
      const boardShade = architectural ? Math.sin(board * 2.13) * 3 : 0;
      const value = architectural
        ? 177 + 16 * cloud + 10 * grit + 7 * grain + 14 * sand + 25 * fleck + 19 * speck + boardShade
        : 174 + 36 * cloud + 26 * grit + 14 * grain + 19 * sand + 27 * fleck + 14 * speck;
      const bump = architectural
        ? 128 + 4 * grit + 9 * grain + 16 * sand + 26 * fleck + 12 * speck
        : 128 + 12 * grit + 31 * grain + 37 * sand + 50 * fleck + 10 * speck;
      const sheen = architectural ? 249 + 7 * fleck + 5 * sand : 214 + 37 * cloud - 33 * grit + 28 * sand + 21 * fleck;
      const i = (y * size + x) * 4;
      albedo.data.set([value + 2, value, value - 3, 255], i);
      relief.data.set([bump, bump, bump, 255], i);
      rough.data.set([sheen, sheen, sheen, 255], i);
    }
  }
  color.ctx.putImageData(albedo, 0, 0);
  height.ctx.putImageData(relief, 0, 0);
  roughness.ctx.putImageData(rough, 0, 0);

  // Pinholes left by air trapped against the casting mold.
  for (let i = 0; i < (architectural ? 1150 : 670); i++) {
    const rx = 0.35 + rand() ** 4 * 3.5;
    const ry = 0.6 * rx;
    const x = rx + 1 + rand() * (size - 2 * rx - 2);
    const y = ry + 1 + rand() * (size - 2 * ry - 2);
    for (const [ctx, opacity] of [[color.ctx, 0.38], [height.ctx, 0.56]]) {
      ctx.fillStyle = `rgba(35,32,30,${opacity})`;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (architectural) {
    // Thin board joints and shallow horizontal fibers left by timber shuttering.
    for (let y = 0; y < size; y += 64) {
      color.ctx.fillStyle = 'rgba(70,68,64,0.12)';
      color.ctx.fillRect(0, y, size, 1);
      height.ctx.fillStyle = 'rgb(118,118,118)';
      height.ctx.fillRect(0, y, size, 1);
    }
    for (let i = 0; i < 1300; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const length = 4 + rand() * 36;
      color.ctx.fillStyle = 'rgba(66,64,60,0.035)';
      color.ctx.fillRect(x, y, length, 0.65);
      height.ctx.fillStyle = 'rgba(85,85,85,0.09)';
      height.ctx.fillRect(x, y, length, 0.65);
    }
  }
  const normal = normalFromHeight(height.ctx.getImageData(0, 0, size, size), architectural ? 0.012 : 0.019);
  return { color: color.canvas, normal, roughness: roughness.canvas };
}

// Bake a tiled tangent-space normal from centered differences in the height field.
function normalFromHeight({ width, height, data }, scale) {
  const { canvas, ctx } = createCanvas(width, height);
  const image = ctx.createImageData(width, height);
  const at = (x, y) => data[4 * (((y + height) % height) * width + (x + width) % width)];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * scale;
      // Canvas rows run opposite to the texture's V axis.
      const dy = (at(x, y + 1) - at(x, y - 1)) * scale;
      const length = Math.hypot(dx, dy, 1);
      image.data.set([128 + 127 * dx / length, 128 + 127 * dy / length, 128 + 127 / length, 255],
        4 * (y * width + x));
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

export function brushedMetalTextures() {
  const size = 256;
  const { ctx } = createCanvas(size);
  const roughness = createCanvas(size);
  const relief = ctx.createImageData(size, size);
  const rough = roughness.ctx.createImageData(size, size);
  const rand = random(249);
  const toolMarks = Float32Array.from({ length: size }, () => rand() - 0.5);
  const grain = { cols: 9, rows: 83, values: Float32Array.from({ length: 9 * 83 }, () => rand() - 0.5) };
  const wear = { cols: 8, rows: 6, values: Float32Array.from({ length: 8 * 6 }, () => rand() - 0.5) };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const streak = sampleGrid(grain, x / size, y / size);
      const irregularity = sampleGrid(wear, x / size, y / size);
      const groove = toolMarks[y] * 38 + streak * 46;
      const sheen = 211 + irregularity * 70 + groove * 0.79;
      const i = (y * size + x) * 4;
      relief.data.set([127 + groove, 0, 0, 255], i);
      rough.data.set([sheen, sheen, sheen, 255], i);
    }
  }
  roughness.ctx.putImageData(rough, 0, 0);
  return {
    normalMap: toTexture(normalFromHeight(relief, 0.015), { repeat: [2, 2], colorSpace: THREE.NoColorSpace }),
    roughnessMap: toTexture(roughness.canvas, { repeat: [2, 2], colorSpace: THREE.NoColorSpace }),
  };
}

function sampleGrid({ cols, rows, values }, u, v) {
  const x = Math.floor(u * cols);
  const y = Math.floor(v * rows);
  const s = u * cols - x;
  const t = v * rows - y;
  const a = s * s * (3 - 2 * s);
  const b = t * t * (3 - 2 * t);
  const i = y * cols;
  const j = ((y + 1) % rows) * cols;
  const next = (x + 1) % cols;
  const top = values[i + x] + (values[i + next] - values[i + x]) * a;
  const bottom = values[j + x] + (values[j + next] - values[j + x]) * a;
  return top + (bottom - top) * b;
}

// Wavy grain lines and the odd knot inside one board.
function drawGrain(ctx, x, y, w, h, rand, { vertical = false, alpha = 0.18 } = {}) {
  const length = vertical ? h : w;
  const across = vertical ? w : h;
  for (let i = 0; i < across / 3; i++) {
    const offset = rand() * across;
    const wobble = rand() * 3 + 1;
    const frequency = 0.004 + rand() * 0.01;
    const phase = rand() * 10;
    ctx.strokeStyle = `rgba(${rand() > 0.5 ? '40,20,8' : '255,225,180'},${rand() * alpha})`;
    ctx.lineWidth = rand() * 1.6 + 0.4;
    ctx.beginPath();
    for (let t = 0; t <= length; t += 8) {
      const o = offset + Math.sin(t * frequency + phase) * wobble;
      if (vertical) ctx.lineTo(x + o, y + t);
      else ctx.lineTo(x + t, y + o);
    }
    ctx.stroke();
  }
  if (rand() < 0.35) {
    const kx = x + (vertical ? across * (0.3 + rand() * 0.4) : rand() * length);
    const ky = y + (vertical ? rand() * length : across * (0.3 + rand() * 0.4));
    for (let r = 10; r > 1; r -= 2) {
      ctx.strokeStyle = `rgba(45,22,8,${0.12 + (10 - r) * 0.04})`;
      ctx.beginPath();
      ctx.ellipse(kx, ky, vertical ? r * 0.7 : r * 1.8, vertical ? r * 1.8 : r * 0.7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

const hsl = (h, s, l) => `hsl(${h}, ${s}%, ${l}%)`;

// Wide, worn planks. One texture tile covers `tileMeters` meters; staggered seams hide the repeat.
export function woodPlankTexture({ repeat = [1, 1], planks = 6, hue = 28, light = 30, seed = 1, vertical = false } = {}) {
  const size = 1024;
  const { canvas, ctx } = createCanvas(size);
  const rand = random(seed);
  const plank = size / planks;
  for (let i = 0; i < planks; i++) {
    let along = -rand() * size;
    while (along < size) {
      const length = size * (0.45 + rand() * 0.6);
      const l = light + (rand() - 0.5) * 9;
      const color = hsl(hue + (rand() - 0.5) * 8, 38 + rand() * 14, l);
      const [x, y, w, h] = vertical ? [i * plank, along, plank, length] : [along, i * plank, length, plank];
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
      drawGrain(ctx, x, y, w, h, rand, { vertical });
      // Dark seam at each board end.
      ctx.fillStyle = 'rgba(25, 12, 5, 0.75)';
      if (vertical) ctx.fillRect(x, y, w, 3);
      else ctx.fillRect(x, y, 3, h);
      along += length;
    }
    ctx.fillStyle = 'rgba(25, 12, 5, 0.8)';
    if (vertical) ctx.fillRect(i * plank, 0, 3, size);
    else ctx.fillRect(0, i * plank, size, 3);
    ctx.fillStyle = 'rgba(255, 230, 190, 0.08)';
    if (vertical) ctx.fillRect(i * plank + 3, 0, 2, size);
    else ctx.fillRect(0, i * plank + 3, size, 2);
  }
  addGrime(ctx, size, size, rand, { count: 260, maxAlpha: 0.1, maxRadius: 80 });
  addSpeckle(ctx, size, size, rand, 5000, 0.05);
  return toTexture(canvas, { repeat });
}


// Simple framed placeholder "photo" until real images are added.
export function photoPlaceholderTexture(seed) {
  const { canvas, ctx } = createCanvas(512, 384);
  const hue = (seed * 67) % 360;
  const sky = ctx.createLinearGradient(0, 0, 0, 384);
  sky.addColorStop(0, `hsl(${hue}, 45%, 70%)`);
  sky.addColorStop(1, `hsl(${(hue + 40) % 360}, 40%, 35%)`);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 384);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = 'bold 28px Georgia';
  ctx.fillText(`PHOTO ${seed + 1}`, 24, 48);
  return toTexture(canvas);
}

// A phosphor terminal screen. Call draw() again to update the text.
export function createScreenTexture({ width = 768, height = 576 } = {}) {
  const { canvas, ctx } = createCanvas(width, height);
  const texture = toTexture(canvas);

  function draw(lines, cursorVisible) {
    const vignette = ctx.createRadialGradient(width / 2, height / 2, height * 0.2, width / 2, height / 2, width * 0.7);
    vignette.addColorStop(0, '#0a2528');
    vignette.addColorStop(1, '#051315');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#93ffe6';
    ctx.shadowColor = '#93ffe6';
    ctx.shadowBlur = 10;
    const fontSize = Math.round(height / 17);
    ctx.font = `bold ${fontSize}px "Courier New", monospace`;
    const lineHeight = Math.round(fontSize * 1.3);
    lines.forEach((line, i) => ctx.fillText(line, 40, 60 + i * lineHeight));
    if (cursorVisible) ctx.fillRect(40, 60 + lines.length * lineHeight - fontSize, fontSize * 0.55, fontSize);
    ctx.shadowBlur = 0;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    for (let y = 0; y < height; y += 3) ctx.fillRect(0, y, width, 1);
    texture.needsUpdate = true;
  }

  return { texture, draw };
}
