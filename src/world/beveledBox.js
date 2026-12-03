import { ExtrudeGeometry, Shape } from 'three/webgpu';

export function beveledBox([width, height, depth], bevel) {
  const x = width / 2 - bevel;
  const y = height / 2 - bevel;
  const shape = new Shape();
  shape.moveTo(-x, -y);
  shape.lineTo(x, -y);
  shape.lineTo(x, y);
  shape.lineTo(-x, y);
  shape.closePath();
  const geometry = new ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1,
  });
  geometry.translate(0, 0, bevel - depth / 2);
  const uv = geometry.getAttribute('uv');
  const p = geometry.getAttribute('position');
  const n = geometry.getAttribute('normal');
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i));
    const ny = Math.abs(n.getY(i));
    const nz = Math.abs(n.getZ(i));
    if (ny >= nx && ny >= nz) uv.setXY(i, p.getX(i) / width + 0.5, p.getZ(i) / depth + 0.5);
    else if (nx >= nz) uv.setXY(i, p.getZ(i) / depth + 0.5, p.getY(i) / height + 0.5);
    else uv.setXY(i, p.getX(i) / width + 0.5, p.getY(i) / height + 0.5);
  }
  return geometry;
}
