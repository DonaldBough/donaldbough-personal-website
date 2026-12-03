import * as THREE from 'three/webgpu';

// Procedural textures drawn with the 2D canvas API.
// Each function returns a THREE.CanvasTexture.

function createCanvas(width, height = width) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext('2d') };
}

function toTexture(canvas, { repeat = [1, 1] } = {}) {
  // This wraps the canvas as a GPU texture; RepeatWrapping and repeat tile it, and anisotropy keeps it sharp at grazing angles.
  // SRGBColorSpace marks color data so lighting maths uses linear space; leave it off for data maps such as roughness or bump.
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat[0], repeat[1]);
  texture.anisotropy = 8;
  texture.colorSpace = THREE.SRGBColorSpace;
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

export function concreteTextures(repeat) {
  concreteMaps ??= drawConcrete();
  const map = toTexture(concreteMaps.color, { repeat });
  const bumpMap = toTexture(concreteMaps.height, { repeat });
  bumpMap.colorSpace = THREE.NoColorSpace;
  return { map, bumpMap };
}

function drawConcrete() {
  const size = 512;
  const color = createCanvas(size);
  const height = createCanvas(size);
  const rand = random(37);
  const fields = [[5, 7], [21, 13], [49, 8], [71, 63], [137, 119]].map(([cols, rows]) => ({
    cols, rows, values: Float32Array.from({ length: cols * rows }, () => rand() - 0.5),
  }));
  const albedo = color.ctx.createImageData(size, size);
  const relief = height.ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [cloud, grit, grain, sand, fleck] = fields.map(field => sampleGrid(field, x / size, y / size));
      const speck = rand() - 0.5;
      const value = 169 + 39 * cloud + 29 * grit + 19 * grain + 27 * sand + 35 * fleck + 20 * speck;
      const bump = 128 + 13 * grit + 37 * grain + 42 * sand + 62 * fleck + 18 * speck;
      const i = (y * size + x) * 4;
      albedo.data.set([value + 2, value, value - 3, 255], i);
      relief.data.set([bump, bump, bump, 255], i);
    }
  }
  color.ctx.putImageData(albedo, 0, 0);
  height.ctx.putImageData(relief, 0, 0);

  // Pinholes left by air trapped against the casting mold.
  for (let i = 0; i < 670; i++) {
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
  return { color: color.canvas, height: height.canvas };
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
