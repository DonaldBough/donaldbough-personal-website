import * as THREE from 'three/webgpu';

// Procedural textures drawn with the 2D canvas API, so the studio needs few image assets.
// Each function returns a THREE.CanvasTexture.

export const SIGN_FONT = 'Yellowtail';

function createCanvas(width, height = width) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext('2d') };
}

function toTexture(canvas, { repeat = [1, 1], color = true } = {}) {
  // This wraps the canvas as a GPU texture; RepeatWrapping and repeat tile it, and anisotropy keeps it sharp at grazing angles.
  // SRGBColorSpace marks color data so lighting maths uses linear space; leave it off for data maps such as roughness or bump.
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat[0], repeat[1]);
  texture.anisotropy = 8;
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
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

// Old running-bond brick with patchy whitewash. Returns { map, bumpMap } that share a layout.
export function brickTextures(repeat) {
  const width = 1024;
  const height = 1024;
  const color = createCanvas(width, height);
  const bump = createCanvas(width, height);
  const rand = random(7);
  const rows = 16;
  const columns = 4;
  const brickH = height / rows;
  const brickW = width / columns;
  const mortar = 7;

  color.ctx.fillStyle = '#b8ab98';
  color.ctx.fillRect(0, 0, width, height);
  bump.ctx.fillStyle = '#202020';
  bump.ctx.fillRect(0, 0, width, height);

  for (let row = 0; row < rows; row++) {
    const shift = row % 2 ? brickW / 2 : 0;
    for (let col = -1; col <= columns; col++) {
      const x = col * brickW + shift + mortar / 2;
      const y = row * brickH + mortar / 2;
      const w = brickW - mortar;
      const h = brickH - mortar;
      const hue = 8 + rand() * 14;
      const light = 26 + rand() * 16;
      color.ctx.fillStyle = hsl(hue, 42 + rand() * 18, light);
      color.ctx.fillRect(x, y, w, h);
      // Burnt or faded faces.
      const g = color.ctx.createLinearGradient(x, y, x + w, y + h);
      g.addColorStop(0, `rgba(0,0,0,${rand() * 0.25})`);
      g.addColorStop(1, `rgba(255,220,180,${rand() * 0.12})`);
      color.ctx.fillStyle = g;
      color.ctx.fillRect(x, y, w, h);
      bump.ctx.fillStyle = `rgb(${200 + rand() * 40},${200 + rand() * 40},${200 + rand() * 40})`;
      bump.ctx.fillRect(x, y, w, h);
    }
  }
  addSpeckle(color.ctx, width, height, rand, 30000, 0.12);
  addSpeckle(bump.ctx, width, height, rand, 20000, 0.25);
  // Faded limewash patches give it the reclaimed farmhouse look.
  addGrime(color.ctx, width, height, rand, { count: 40, color: '235,225,205', maxAlpha: 0.35, maxRadius: 160 });
  addGrime(color.ctx, width, height, rand, { count: 120, maxAlpha: 0.12, maxRadius: 70 });
  return {
    map: toTexture(color.canvas, { repeat }),
    bumpMap: toTexture(bump.canvas, { repeat, color: false }),
  };
}

// Poured architectural concrete: cool gray, mineral variation, formwork seams and tie holes.
export function concreteTexture(repeat, { seed = 31, dark = false } = {}) {
  const size = 1024;
  const color = createCanvas(size, size);
  const bump = createCanvas(size, size);
  const rand = random(seed);
  const base = dark ? 64 : 46;
  color.ctx.fillStyle = `rgb(${base},${base + 2},${base + 5})`;
  color.ctx.fillRect(0, 0, size, size);
  bump.ctx.fillStyle = '#777';
  bump.ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1800; i++) {
    const shade = base + (rand() - 0.5) * 20;
    color.ctx.fillStyle = `rgba(${shade},${shade + 2},${shade + 5},${0.025 + rand() * 0.055})`;
    color.ctx.fillRect(rand() * size, rand() * size, 3 + rand() * 9, 2 + rand() * 7);
  }
  addGrime(color.ctx, size, size, rand, { count: 180, color: '0,0,0', maxAlpha: dark ? 0.22 : 0.16, maxRadius: 130 });
  addGrime(color.ctx, size, size, rand, { count: 90, color: '170,180,190', maxAlpha: 0.08, maxRadius: 110 });
  addGrime(bump.ctx, size, size, rand, { count: 240, color: '20,20,20', maxAlpha: 0.22, maxRadius: 70 });

  // Board-formed horizontal bands.
  for (let y = 0; y <= size; y += size / 4) {
    color.ctx.fillStyle = 'rgba(0,0,0,0.28)';
    color.ctx.fillRect(0, y - 2, size, 4);
    color.ctx.fillStyle = 'rgba(255,255,255,0.05)';
    color.ctx.fillRect(0, y + 2, size, 2);
    bump.ctx.fillStyle = '#333';
    bump.ctx.fillRect(0, y - 3, size, 6);
  }
  // Large board lines carry the formwork; small repeated ties are omitted because they read as digital noise at architectural scale.

  return {
    map: toTexture(color.canvas, { repeat }),
    bumpMap: toTexture(bump.canvas, { repeat, color: false }),
  };
}
// Polished black concrete floor with subtle tile cuts and worn glossy patches.
export function polishedConcreteTexture(repeat) {
  const size = 1024;
  const { canvas, ctx } = createCanvas(size);
  const rand = random(43);
  ctx.fillStyle = '#101216';
  ctx.fillRect(0, 0, size, size);
  addSpeckle(ctx, size, size, rand, 12000, 0.08);
  addGrime(ctx, size, size, rand, { count: 190, color: '0,0,0', maxAlpha: 0.18, maxRadius: 110 });
  addGrime(ctx, size, size, rand, { count: 70, color: '120,135,150', maxAlpha: 0.08, maxRadius: 150 });
  const tile = size / 4;
  ctx.fillStyle = 'rgba(0,0,0,0.48)';
  for (let i = 0; i <= 4; i++) {
    ctx.fillRect(i * tile - 2, 0, 4, size);
    ctx.fillRect(0, i * tile - 2, size, 4);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let i = 0; i <= 4; i++) {
    ctx.fillRect(i * tile + 2, 0, 1, size);
    ctx.fillRect(0, i * tile + 2, size, 1);
  }
  return toTexture(canvas, { repeat });
}


// Deep-space backdrop visible through the observatory window: dense stars over a very dark blue-black gradient.
export function starfieldTexture({ width = 1536, height = 768, seed = 91 } = {}) {
  const { canvas, ctx } = createCanvas(width, height);
  const rand = random(seed);
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, '#01030b');
  gradient.addColorStop(0.45, '#020817');
  gradient.addColorStop(1, '#000106');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // Faint cold nebula wash, intentionally subtle so the planet remains the focal point.
  for (let i = 0; i < 9; i++) {
    const x = rand() * width;
    const y = rand() * height * 0.75;
    const r = width * (0.08 + rand() * 0.16);
    const nebula = ctx.createRadialGradient(x, y, 0, x, y, r);
    nebula.addColorStop(0, `rgba(${40 + rand() * 30},${70 + rand() * 40},${130 + rand() * 70},${0.025 + rand() * 0.04})`);
    nebula.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = nebula;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  for (let i = 0; i < 1300; i++) {
    const brightness = 120 + rand() * 135;
    const blue = brightness + rand() * 35;
    ctx.fillStyle = `rgba(${brightness},${brightness + rand() * 18},${blue},${0.25 + rand() * 0.75})`;
    const size = rand() < 0.965 ? 1 : 2;
    ctx.fillRect(rand() * width, rand() * height, size, size);
  }
  for (let i = 0; i < 42; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const r = 1.2 + rand() * 2.4;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
    glow.addColorStop(0, 'rgba(210,230,255,0.9)');
    glow.addColorStop(0.25, 'rgba(150,190,255,0.3)');
    glow.addColorStop(1, 'rgba(150,190,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
  }
  const texture = toTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

// Banded ringed-planet surface, painted procedurally so no external asset is required.
export function ringedPlanetTexture({ width = 1024, height = 512, seed = 137 } = {}) {
  const { canvas, ctx } = createCanvas(width, height);
  const rand = random(seed);
  const bands = [
    ['#6f756d', 0.00], ['#a99573', 0.10], ['#d1c0a0', 0.20], ['#7d8d94', 0.31],
    ['#c4b28c', 0.42], ['#8c765d', 0.54], ['#c9bda8', 0.67], ['#78888f', 0.80], ['#4c5963', 1.00],
  ];
  for (let i = 0; i < bands.length - 1; i++) {
    const [color, start] = bands[i];
    const end = bands[i + 1][1];
    ctx.fillStyle = color;
    ctx.fillRect(0, start * height, width, (end - start) * height + 1);
  }
  // Soft turbulent streaks break up the flat bands while retaining a gas-giant read.
  for (let i = 0; i < 180; i++) {
    const y = rand() * height;
    const h = 2 + rand() * 9;
    const x = rand() * width;
    const w = width * (0.08 + rand() * 0.36);
    ctx.fillStyle = rand() > 0.5 ? `rgba(235,225,200,${0.025 + rand() * 0.09})` : `rgba(20,28,38,${0.025 + rand() * 0.08})`;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Broad polar/night shading baked into the texture gives the unlit MeshBasic sphere dimensional form.
  const shade = ctx.createLinearGradient(0, 0, 0, height);
  shade.addColorStop(0, 'rgba(255,242,210,0.14)');
  shade.addColorStop(0.45, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,4,18,0.42)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);
  const texture = toTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

// Soft cream plaster with gentle trowel mottling.
export function plasterTexture(repeat) {
  const size = 512;
  const { canvas, ctx } = createCanvas(size);
  const rand = random(3);
  ctx.fillStyle = '#e9dcc3';
  ctx.fillRect(0, 0, size, size);
  addGrime(ctx, size, size, rand, { count: 160, color: '160,130,95', maxAlpha: 0.08, maxRadius: 90 });
  addGrime(ctx, size, size, rand, { count: 120, color: '255,250,235', maxAlpha: 0.12, maxRadius: 70 });
  addSpeckle(ctx, size, size, rand, 6000, 0.05);
  return toTexture(canvas, { repeat });
}

// Vertical beadboard paneling for the wainscot.
export function beadboardTexture(repeat) {
  const size = 512;
  const { canvas, ctx } = createCanvas(size);
  const rand = random(11);
  const board = size / 8;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = hsl(26 + rand() * 6, 40, 24 + rand() * 6);
    ctx.fillRect(i * board, 0, board, size);
    drawGrain(ctx, i * board, 0, board, size, rand, { vertical: true, alpha: 0.14 });
    ctx.fillStyle = 'rgba(20, 10, 4, 0.7)';
    ctx.fillRect(i * board, 0, 3, size);
    ctx.fillStyle = 'rgba(255, 220, 170, 0.1)';
    ctx.fillRect(i * board + board / 2, 0, 2, size);
  }
  addGrime(ctx, size, size, rand, { count: 80, maxAlpha: 0.1, maxRadius: 60 });
  return toTexture(canvas, { repeat });
}

// A hand-painted sign: cursive title over a weathered board.
export function paintedSignTexture(lines, { width = 1024, height = 512, background = '#2f4a35', ink = '#f3e6c4', seed = 5 } = {}) {
  const { canvas, ctx } = createCanvas(width, height);
  const rand = random(seed);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);
  addGrime(ctx, width, height, rand, { count: 120, maxAlpha: 0.18, maxRadius: 90 });
  addGrime(ctx, width, height, rand, { count: 60, color: '255,240,210', maxAlpha: 0.08, maxRadius: 60 });
  ctx.strokeStyle = ink;
  ctx.lineWidth = 10;
  ctx.strokeRect(22, 22, width - 44, height - 44);
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const { text, size, y, font = `"${SIGN_FONT}", cursive` } of lines) {
    ctx.font = `${size}px ${font}`;
    ctx.fillText(text, width / 2, y, width - 80);
  }
  addSpeckle(ctx, width, height, rand, 6000, 0.12);
  return toTexture(canvas);
}

// Glowing neon lettering on a transparent background.
export function neonSignTexture(text, color, { width = 2048, height = 512, font = `"${SIGN_FONT}", cursive` } = {}) {
  const { canvas, ctx } = createCanvas(width, height);
  const texture = toTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.font = `${height * 0.72}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.shadowColor = color;
    // A warm halo and a narrow bright core leave space between the script strokes.
    for (const [blur, lineWidth, style] of [[34, 18, color], [15, 11, color], [5, 7, '#ff9ed3'], [0, 3, '#fff2fb']]) {
      ctx.shadowBlur = blur;
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = style;
      ctx.strokeText(text, width / 2, height * 0.52);
    }
    texture.needsUpdate = true;
  }
  draw();
  return { texture, draw };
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

// A glowing amber-phosphor terminal screen. Call draw() again to update the text.
export function createScreenTexture({ color = '#ffb347', background = '#120a02', width = 768, height = 576 } = {}) {
  const { canvas, ctx } = createCanvas(width, height);
  const texture = toTexture(canvas);

  function draw(lines, cursorVisible) {
    const vignette = ctx.createRadialGradient(width / 2, height / 2, height * 0.2, width / 2, height / 2, width * 0.7);
    vignette.addColorStop(0, '#2a1604');
    vignette.addColorStop(1, background);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = color;
    ctx.shadowColor = color;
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

// One corn plant on a transparent background: a stalk, arching leaves, a tassel and an ear.
export function cornTexture() {
  const width = 256;
  const height = 512;
  const { canvas, ctx } = createCanvas(width, height);
  const rand = random(21);
  const mid = width / 2;
  ctx.lineCap = 'round';

  ctx.strokeStyle = '#7c8a3a';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(mid, height);
  ctx.quadraticCurveTo(mid + 6, height * 0.5, mid - 2, 40);
  ctx.stroke();

  for (let i = 0; i < 11; i++) {
    const y = height * (0.92 - i * 0.075);
    const side = i % 2 ? 1 : -1;
    const reach = 70 + rand() * 50;
    const droop = 40 + rand() * 60;
    ctx.fillStyle = hsl(62 + rand() * 18, 42 + rand() * 15, 30 + rand() * 14);
    ctx.beginPath();
    ctx.moveTo(mid, y);
    ctx.quadraticCurveTo(mid + side * reach * 0.6, y - 50, mid + side * reach, y + droop * 0.3 - 20 + droop * 0.6);
    ctx.quadraticCurveTo(mid + side * reach * 0.5, y - 30, mid, y + 14);
    ctx.fill();
  }

  // Golden tassel and a husked ear.
  ctx.strokeStyle = '#d8b25a';
  ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.moveTo(mid - 2, 46);
    ctx.quadraticCurveTo(mid + (i - 3) * 9, 20, mid + (i - 3) * 16, 8 + rand() * 20);
    ctx.stroke();
  }
  ctx.fillStyle = '#a7a447';
  ctx.beginPath();
  ctx.ellipse(mid + 14, height * 0.5, 9, 34, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9c06a';
  ctx.beginPath();
  ctx.ellipse(mid + 22, height * 0.47, 4, 12, 0.35, 0, Math.PI * 2);
  ctx.fill();

  const texture = toTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

// Tilled soil between the rows.
export function soilTexture(repeat) {
  const size = 512;
  const { canvas, ctx } = createCanvas(size);
  const rand = random(17);
  ctx.fillStyle = '#4a3423';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 32) {
    ctx.fillStyle = 'rgba(20, 10, 4, 0.35)';
    ctx.fillRect(0, y, size, 10);
  }
  addGrime(ctx, size, size, rand, { count: 200, color: '120,100,50', maxAlpha: 0.2, maxRadius: 40 });
  addSpeckle(ctx, size, size, rand, 9000, 0.15);
  return toTexture(canvas, { repeat });
}
