// Fine-line ornament: the curves a geometric lathe would cut. All numbers come from the seed, so every name gets its own.

const T = Math.PI * 2;

export function hash(text) {
  let h = 0x811c9dc5;
  for (const c of String(text)) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

export function random(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  next.pick = (list) => list[Math.floor(next() * list.length)];
  return next;
}

/** Polyline in tenths of a unit. Wrap it in scale(.1). */
export function line(pts, close) {
  let x = Math.round(pts[0][0] * 10), y = Math.round(pts[0][1] * 10), s = `M${x} ${y}l`, first = true;
  for (let i = 1; i < pts.length; i++) {
    const nx = Math.round(pts[i][0] * 10), ny = Math.round(pts[i][1] * 10), dx = nx - x, dy = ny - y;
    if (!dx && !dy) continue;
    s += (first || dx < 0 ? '' : ' ') + dx + (dy < 0 ? '' : ' ') + dy;
    x = nx; y = ny; first = false;
  }
  return s + (close ? 'z' : '');
}

/** A ring of interlaced curves between two radii. The lobes make its outline scalloped. */
export function rosette({ x, y, inner, outer, lobes, waves, strands, wobble = 0.12, sx = 1, sy = 1 }) {
  const out = [], n = Math.max(240, waves * 11);
  for (let s = 0; s < strands; s++) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const t = (i / n) * T, edge = 1 + wobble * Math.cos(lobes * t);
      const hi = outer * edge, lo = inner * (1 + wobble * 0.6 * Math.cos(lobes * t + Math.PI));
      const r = (hi + lo) / 2 + ((hi - lo) / 2) * Math.sin(waves * t + (s / strands) * T);
      pts.push([x + Math.cos(t) * r * sx, y + Math.sin(t) * r * sy]);
    }
    out.push(line(pts, true));
  }
  return out.join('');
}

/** A woven strip. Give it a start and an end and it fits a whole number of repeats between them. */
export function braid({ x0, y0, x1, y1, half, pitch, strands, swell = 0.35 }) {
  const len = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / len, uy = (y1 - y0) / len;
  const reps = Math.max(2, Math.round(len / pitch)), n = reps * 12, out = [];
  for (let s = 0; s < strands; s++) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, a = t * reps * T;
      const h = half * (1 - swell + swell * Math.cos(a / 2 * 2 + Math.PI) ** 2);
      const v = h * Math.sin(a + (s / strands) * T);
      pts.push([x0 + ux * len * t - uy * v, y0 + uy * len * t + ux * v]);
    }
    out.push(line(pts));
  }
  return out.join('');
}

/** The pale field behind everything: long waves that bunch up and open out across the sheet. */
export function field({ w, h, count, seed }) {
  const r = random(seed), out = [];
  const f1 = r.int(2, 3), f2 = r.int(4, 6), p1 = r() * T, p2 = r() * T, turn = 1.4 + r() * 1.6;
  for (let k = 0; k < count; k++) {
    const t = k / (count - 1), pts = [];
    for (let i = 0; i <= 160; i++) {
      const u = i / 160, squeeze = 0.62 + 0.38 * Math.cos(u * T * f1 + p1);
      const y = h / 2 + (t - 0.5) * h * 1.35 * squeeze + h * 0.17 * Math.sin(u * T * f1 + p1 + t * turn) + h * 0.045 * Math.sin(u * T * f2 + p2 + t * 5);
      pts.push([u * w, y]);
    }
    out.push(line(pts));
  }
  return out.join('');
}
