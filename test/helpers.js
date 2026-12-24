import { readFileSync } from 'node:fs';
import { decode } from '../src/decode.js';
export const root = new URL('../', import.meta.url);
export const sample = (name) => decode(readFileSync(new URL(`samples/${name}.jpg`, root)));
/** A flat or shaded test picture. */
export function picture(w, h, shade) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = shade(x / w, y / h), i = (y * w + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = v * 255; data[i + 3] = 255;
  }
  return { data, width: w, height: h };
}
/** Area covered by the filled, tenth-of-a-unit paths. */
export function area(d) {
  let total = 0;
  for (const part of d.split('M').slice(1)) {
    const n = part.match(/-?\d+/g).map(Number); let x = n[0], y = n[1], sum = 0; const x0 = x, y0 = y;
    for (let i = 2; i + 1 < n.length; i += 2) { const a = x + n[i], b = y + n[i + 1]; sum += x * b - a * y; x = a; y = b; }
    sum += x * y0 - x0 * y; total += Math.abs(sum) / 2;
  }
  return total / 100;
}
