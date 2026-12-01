import * as THREE from 'three/webgpu';
import { materials, mesh } from '../materials.js';
import { woodPlankTexture } from '../textures.js';
import { content } from '../../content.js';
import { createHackersDisplay, createHealthTechDisplay } from './keepsakes.js';

const SPINE_COLORS = [0x7a1f1f, 0x1f3f7a, 0x2f5a2a, 0x8a6f2a, 0x4a2f68, 0x74351e, 0x253f46];

// A rustic wooden bookcase with Donald's Goodreads books on two shelves.
export function createShelf() {
  const group = new THREE.Group();
  const interactables = [{ object: group, ...content.bookshelf }];
  const width = 1.4;
  const depth = 0.45;
  const height = 2.0;

  const boards = new THREE.MeshStandardMaterial({ map: woodPlankTexture({ planks: 3, light: 30, hue: 26, seed: 31, repeat: [1, 0.3] }), roughness: 0.7 });
  const back = mesh(new THREE.BoxGeometry(width, height, 0.02), boards);
  back.position.set(0, height / 2, -depth / 2 + 0.01);
  const crown = mesh(new THREE.BoxGeometry(width + 0.08, 0.06, depth + 0.04), materials.frameWood);
  crown.position.y = height + 0.03;
  group.add(back, crown);

  const postGeometry = new THREE.BoxGeometry(0.06, height, 0.06);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = mesh(postGeometry, materials.frameWood);
      post.position.set(sx * (width / 2 - 0.03), height / 2, sz * (depth / 2 - 0.03));
      group.add(post);
    }
  }

  [0.1, 0.6, 1.1, 1.6].forEach((y, level) => {
    const shelf = mesh(new THREE.BoxGeometry(width, 0.035, depth), boards);
    shelf.position.y = y;
    group.add(shelf);

    if (level === 1 || level === 3) {
      const rows = level === 1 ? content.books.slice(0, 7) : content.books.slice(7);
      const widths = rows.map((_, i) => 0.075 + ((i * 17) % 4) * 0.01);
      const totalWidth = widths.reduce((sum, w) => sum + w, 0) + (rows.length - 1) * 0.012;
      let x = -totalWidth / 2;

      rows.forEach(([title, author], i) => {
        const h = 0.31 + ((i * 11 + level) % 4) * 0.025;
        const book = createBook(title, author, widths[i], h, SPINE_COLORS[(i + level * 3) % SPINE_COLORS.length]);
        book.position.set(x + widths[i] / 2, y + 0.015, 0.01);
        if (i === rows.length - 1) book.rotation.z = -0.12;
        x += widths[i] + 0.012;
        group.add(book);
        interactables.push({ object: book, title, body: `${title} by ${author}` });
      });
    } else {
      const healthShelf = level === 2;
      const display = healthShelf ? createHealthTechDisplay() : createHackersDisplay();
      display.position.set(0, y + 0.0175, 0.055);
      group.add(display);
      interactables.push({ object: display, ...(healthShelf ? content.healthTech : content.purdueHackers) });
    }
  });

  return { object: group, interactables, solid: true };
}

function createBook(title, author, width, height, color) {
  const group = new THREE.Group();
  const depth = 0.28;
  const cover = mesh(
    new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshStandardMaterial({ color, roughness: 0.62 }),
  );
  cover.position.y = height / 2;
  const spine = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 0.92, height * 0.94),
    new THREE.MeshStandardMaterial({ map: bookSpineTexture(title, author, color), roughness: 0.58 }),
  );
  spine.position.set(0, height / 2, depth / 2 + 0.002);
  group.add(cover, spine);
  return group;
}

function bookSpineTexture(title, author, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(0, 24, canvas.width, 12);
  ctx.fillRect(0, canvas.height - 36, canvas.width, 12);

  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2 + 12);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#f3ead8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const long = title.length + author.length > 42;
  ctx.font = `bold ${long ? 25 : 31}px Georgia, serif`;
  ctx.fillText(title.toUpperCase(), 20, 0, 420);
  ctx.restore();

  ctx.fillStyle = 'rgba(243,234,216,0.86)';
  ctx.textAlign = 'center';
  ctx.font = '18px Georgia, serif';
  ctx.fillText(author, canvas.width / 2, canvas.height - 62, canvas.width - 14);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
