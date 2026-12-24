// Small image helpers. Everything works on Float32Array grids where 0 is black and 1 is white.

/** Crop, scale and convert RGBA pixels to a w by h grid of lightness. Transparent areas become white. */
export function sample(img, w, h, { x = 0.5, y = 0.5, zoom = 1 } = {}) {
  const { data, width: iw, height: ih } = img;
  const fit = Math.min(iw / w, ih / h) / Math.max(zoom, 0.05);
  const cw = w * fit, ch = h * fit;
  const slide = (pos, crop, full) => (crop <= full ? pos * (full - crop) : (full - crop) / 2);
  const x0 = slide(clamp(x), cw, iw), y0 = slide(clamp(y), ch, ih);
  const out = new Float32Array(w * h), inside = new Uint8Array(w * h);
  const n = Math.max(1, Math.min(8, Math.round(fit)));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let sum = 0, hit = 0;
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
      const px = x0 + (i + (a + 0.5) / n) * fit - 0.5, py = y0 + (j + (b + 0.5) / n) * fit - 0.5;
      if (px < -0.5 || py < -0.5 || px > iw - 0.5 || py > ih - 0.5) { sum += 1; continue; }
      hit++;
      sum += bilinear(data, iw, ih, px, py);
    }
    out[j * w + i] = sum / (n * n);
    inside[j * w + i] = hit * 2 >= n * n ? 1 : 0;
  }
  return { grid: out, inside };
}

function bilinear(d, w, h, x, y) {
  const x0 = Math.max(0, Math.min(w - 1, Math.floor(x))), y0 = Math.max(0, Math.min(h - 1, Math.floor(y)));
  const x1 = Math.min(w - 1, x0 + 1), y1 = Math.min(h - 1, y0 + 1);
  const fx = clamp(x - x0), fy = clamp(y - y0);
  const L = (xx, yy) => {
    const i = (yy * w + xx) * 4, a = d[i + 3] / 255;
    return ((0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255) * a + (1 - a);
  };
  return (L(x0, y0) * (1 - fx) + L(x1, y0) * fx) * (1 - fy) + (L(x0, y1) * (1 - fx) + L(x1, y1) * fx) * fy;
}

export const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Three box passes, close enough to a Gaussian. */
export function blur(src, w, h, sigma) {
  if (sigma < 0.3) return Float32Array.from(src);
  const r = Math.max(1, Math.round((Math.sqrt(4 * sigma * sigma + 1) - 1) / 2));
  let a = Float32Array.from(src), b = new Float32Array(a.length);
  for (let pass = 0; pass < 3; pass++) {
    box(a, b, w, h, r, 1, w);
    box(b, a, h, w, r, w, 1);
  }
  return a;
}

function box(src, dst, n, lines, r, step, stride) {
  const k = 1 / (2 * r + 1);
  for (let l = 0; l < lines; l++) {
    const o = l * stride, last = o + (n - 1) * step;
    let sum = src[o] * r;
    for (let i = 0; i <= r; i++) sum += src[o + Math.min(i, n - 1) * step];
    for (let i = 0; i < n; i++) {
      dst[o + i * step] = sum * k;
      sum += (i + r + 1 < n ? src[o + (i + r + 1) * step] : src[last]) - (i - r > 0 ? src[o + (i - r) * step] : src[o]);
    }
  }
}

/** Stretch so the darkest and lightest parts that count become 0 and 1. */
export function stretch(g, use, lo = 0.01, hi = 0.99) {
  const hist = new Uint32Array(512); let n = 0;
  for (let i = 0; i < g.length; i++) if (!use || use[i]) { hist[Math.min(511, (g[i] * 511) | 0)]++; n++; }
  if (!n) return g;
  let a = 0, b = 511, c = 0;
  for (let i = 0; i < 512; i++) { c += hist[i]; if (c >= n * lo) { a = i; break; } }
  c = 0;
  for (let i = 511; i >= 0; i--) { c += hist[i]; if (c >= n * (1 - hi)) { b = i; break; } }
  if (b - a < 12) return g;
  for (let i = 0; i < g.length; i++) g[i] = clamp((g[i] * 511 - a) / (b - a));
  return g;
}

/** Contrast-limited adaptive equalisation: pulls detail out of dark hair and flat light. */
export function clahe(g, w, h, use, tiles = 6, limit = 2.2) {
  const B = 128, tw = w / tiles, th = h / tiles, maps = [];
  for (let ty = 0; ty < tiles; ty++) for (let tx = 0; tx < tiles; tx++) {
    const hist = new Float32Array(B); let n = 0;
    for (let y = Math.floor(ty * th); y < Math.floor((ty + 1) * th); y++)
      for (let x = Math.floor(tx * tw); x < Math.floor((tx + 1) * tw); x++) {
        const i = y * w + x; if (use && !use[i]) continue;
        hist[Math.min(B - 1, (g[i] * B) | 0)]++; n++;
      }
    const map = new Float32Array(B);
    if (n < 30) { for (let i = 0; i < B; i++) map[i] = (i + 0.5) / B; maps.push(map); continue; }
    const cap = (limit * n) / B; let extra = 0;
    for (let i = 0; i < B; i++) if (hist[i] > cap) { extra += hist[i] - cap; hist[i] = cap; }
    let c = 0;
    for (let i = 0; i < B; i++) { c += hist[i] + extra / B; map[i] = c / n; }
    maps.push(map);
  }
  const out = new Float32Array(g.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const fx = clamp(x / tw - 0.5, 0, tiles - 1), fy = clamp(y / th - 0.5, 0, tiles - 1);
    const x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(tiles - 1, x0 + 1), y1 = Math.min(tiles - 1, y0 + 1);
    const b = Math.min(B - 1, (g[y * w + x] * B) | 0), ax = fx - x0, ay = fy - y0;
    out[y * w + x] = (maps[y0 * tiles + x0][b] * (1 - ax) + maps[y0 * tiles + x1][b] * ax) * (1 - ay)
      + (maps[y1 * tiles + x0][b] * (1 - ax) + maps[y1 * tiles + x1][b] * ax) * ay;
  }
  return out;
}

/**
 * Find a plain studio background by walking in from the edges. Returns 1 for subject, 0 for background,
 * or null when the background is too busy to separate this way.
 */
export function cutout(img, w, h, crop) {
  const { grid, inside } = sample(img, w, h, crop);
  const soft = blur(grid, w, h, 0.8), seen = new Uint8Array(w * h), queue = [];
  const top = [];
  for (let x = 0; x < w; x++) top.push(soft[x]);
  for (let y = 0; y < h * 0.5; y++) top.push(soft[y * w], soft[y * w + w - 1]);
  top.sort((a, b) => a - b);
  const mid = top[top.length >> 1];
  const plain = top.filter((v) => Math.abs(v - mid) < 0.06).length / top.length;
  if (plain < 0.72) return null;
  const add = (x, y, from) => {
    const i = y * w + x;
    if (seen[i] || Math.abs(soft[i] - mid) > 0.05 || Math.abs(soft[i] - from) > 0.012) return;
    seen[i] = 1; queue.push(i);
  };
  for (let x = 0; x < w; x++) add(x, 0, soft[x]);
  for (let y = 0; y < h * 0.8; y++) { add(0, y, soft[y * w]); add(w - 1, y, soft[y * w + w - 1]); }
  while (queue.length) {
    const i = queue.pop(), x = i % w, y = (i / w) | 0, v = soft[i];
    if (x) add(x - 1, y, v); if (x < w - 1) add(x + 1, y, v);
    if (y) add(x, y - 1, v); if (y < h - 1) add(x, y + 1, v);
  }
  const m = new Float32Array(w * h); let n = 0;
  for (let i = 0; i < m.length; i++) { m[i] = seen[i] || !inside[i] ? 0 : 1; n += m[i]; }
  const share = n / m.length;
  return share > 0.12 && share < 0.93 ? m : null;
}
