import { MeshStandardNodeMaterial } from 'three/webgpu';
import { hash, materialEmissive, mx_noise_float, smoothstep, time, uniform, vec2 } from 'three/tsl';

// A slow, gentle brightness hum like a real gas tube.
function hum(seed) {
  return mx_noise_float(vec2(time.mul(0.55), seed.toFloat()), 0.03, 1);
}

// Rare short dips in brightness.
function flicker(seed, rate, chance, depth) {
  const clock = time.mul(rate);
  const bucket = clock.floor().toUint();
  const phase = clock.fract();
  const pulse = smoothstep(0.02, 0.13, phase).mul(smoothstep(0.48, 0.8, phase).oneMinus());
  const event = hash(bucket.add(seed.mul(65537))).lessThan(chance).select(1, 0);
  return pulse.mul(event).mul(depth).oneMinus();
}

export function createNeonSignMaterial(texture) {
  const material = new MeshStandardNodeMaterial({
    color: 0x000000, map: texture, emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: 1.6, transparent: true,
  });
  const seed = uniform(91, 'uint');
  material.emissiveNode = materialEmissive.mul(hum(seed)).mul(flicker(seed, 3, 0.05, 0.4));
  return material;
}
