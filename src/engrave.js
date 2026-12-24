import { sample, blur, stretch, clahe, cutout, clamp, smooth } from './raster.js';

export const engraveDefaults = {
  lines: 150,      // lines from top to bottom
  relief: 0.55,    // how far lines bend around the form, 0 to 1
  ink: 0.5,        // 0 light, 1 heavy
  detail: 0.55,    // local contrast
  angle: 14,       // tilt of the main lines in degrees
  hatch: true,     // cross lines in the shadows
  negative: false, // ink the light parts instead, for printing pale lines on a dark note
  shape: 'oval',   // oval, cutout (needs a plain background), full
  crop: { x: 0.5, y: 0.5, zoom: 1 },
};

/**
 * Turn a picture into engraved lines.
 * @param img { data, width, height } with RGBA pixels, like ImageData
 * @returns { width, height, layers: [{ d, lines }], shape } with filled SVG path data
 */
export function engrave(img, options = {}) {
  const given = Object.fromEntries(Object.entries(options).filter(([, v]) => v !== undefined));
  const o = { ...engraveDefaults, ...given, crop: { ...engraveDefaults.crop, ...given.crop } };
  const W = o.width ?? 400, H = o.height ?? 480;
  const gw = Math.round(W), gh = Math.round(H);
  const { grid, inside } = sample(img, gw, gh, o.crop);

  let mask = o.shape === 'cutout' ? cutout(img, gw, gh, o.crop) : null;
  const shape = mask ? 'cutout' : o.shape === 'full' ? 'full' : 'oval';
  const use = mask ? Uint8Array.from(mask) : inside;

  // Tone
  stretch(grid, use);
  const local = clahe(grid, gw, gh, use), wide = blur(grid, gw, gh, gw / 28);
  const mix = 0.15 + o.detail * 0.5;
  const tone = new Float32Array(grid.length);
  for (let i = 0; i < tone.length; i++) {
    const v = grid[i] * (1 - mix) + local[i] * mix + (grid[i] - wide[i]) * o.detail * 0.55;
    tone[i] = clamp(v);
  }
  stretch(tone, use, 0.015, 0.985);

  // Where ink is allowed
  const fade = new Float32Array(tone.length);
  if (shape === 'cutout') {
    const soft = blur(mask, gw, gh, 0.8);
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++)
      fade[y * gw + x] = smooth(0.35, 0.75, soft[y * gw + x]);
  } else if (shape === 'oval') {
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      const r = Math.hypot((x + 0.5) / gw * 2 - 1, (y + 0.5) / gh * 2 - 1);
      fade[y * gw + x] = r < 0.985 ? inside[y * gw + x] : 0;
    }
  } else for (let i = 0; i < fade.length; i++) fade[i] = inside[i];

  const gamma = 1.5 - o.ink * 0.95, dark = new Float32Array(tone.length);
  // A cut-out head needs a drawn edge on its lit side, or it melts into the paper
  const inner = shape === 'cutout' ? blur(mask, gw, gh, gw / 130) : null;
  for (let i = 0; i < dark.length; i++) {
    const edge = inner ? 0.42 * (1 - smooth(0.5, 0.86, inner[i])) : 0;
    dark[i] = Math.max(Math.pow(o.negative ? tone[i] * 0.92 : 1 - tone[i], gamma), o.negative ? 0 : edge) * fade[i];
  }

  // The lines ride over a smoothed copy of the picture, so they curve as if the face stood out of the paper
  const reliefMap = blur(grid, gw, gh, gw / 34);
  const gap = H / o.lines;
  const base = { W: gw, H: gh, dark, fade, relief: reliefMap, amount: o.relief * gap * 9 };
  const a = (o.angle * Math.PI) / 180;
  const layers = [family(base, { angle: a, gap, from: 0.03, to: 0.8, max: 0.7, stipple: 0.15, least: 0 })];
  if (o.hatch) {
    layers.push(family(base, { angle: a + 1.02, gap: gap * 1.04, from: 0.42, to: 1.02, max: 0.55 }));
    layers.push(family(base, { angle: a - 0.86, gap: gap * 1.1, from: 0.68, to: 1.12, max: 0.5 }));
  }
  return { width: W, height: H, shape, layers, outline: mask ? silhouette(blur(mask, gw, gh, 0.8), gw, gh) : '' };
}

/** Filled shape of a cut-out subject, so whatever is printed behind it does not show through. */
function silhouette(m, w, h) {
  let d = '';
  for (let y = 0; y < h; y += 2) {
    let from = -1;
    for (let x = 0; x <= w; x++) {
      const on = x < w && m[y * w + x] > 0.7;
      if (on && from < 0) from = x;
      if (!on && from >= 0) { if (x - from > 1) d += `M${from * 10} ${y * 10}h${(x - from) * 10}v21h${(from - x) * 10}z`; from = -1; }
    }
  }
  return d;
}

/** One set of near-parallel lines whose width carries the tone. */
function family({ W, H, dark, relief, amount }, { angle, gap, from, to, max, stipple = 0, least = 1.6 }) {
  const cos = Math.cos(angle), sin = Math.sin(angle), cx = W / 2, cy = H / 2;
  const reach = Math.hypot(W, H) / 2 + gap * 2;
  const at = (g, x, y) => {
    if (x < 0 || y < 0 || x > W - 1 || y > H - 1) return -1;
    const x0 = x | 0, y0 = y | 0, x1 = Math.min(W - 1, x0 + 1), y1 = Math.min(H - 1, y0 + 1), fx = x - x0, fy = y - y0;
    return (g[y0 * W + x0] * (1 - fx) + g[y0 * W + x1] * fx) * (1 - fy) + (g[y1 * W + x0] * (1 - fx) + g[y1 * W + x1] * fx) * fy;
  };
  const px = (u, v) => cx + u * cos - v * sin, py = (u, v) => cy + u * sin + v * cos;

  // Keep neighbouring lines from crossing: limit the bend to what the steepest slope allows
  let steep = 0;
  for (let y = 2; y < H - 2; y += 2) for (let x = 2; x < W - 2; x += 2) {
    const i = y * W + x, gx = (relief[i + 1] - relief[i - 1]) / 2, gy = (relief[i + W] - relief[i - W]) / 2;
    steep = Math.max(steep, Math.abs(-gx * sin + gy * cos));
  }
  const bend = Math.min(amount, steep ? 0.62 / steep : amount);
  const width = (d) => (d <= from ? 0 : Math.pow(clamp((d - from) / (to - from)), 0.85) * max * gap + gap * 0.07);

  const step = 1.1, paths = [];
  let lines = 0;
  for (let k = Math.floor(-(reach + bend) / gap); k <= Math.ceil((reach + bend) / gap); k++) {
    const v0 = k * gap;
    let v = v0, run = null;
    const flush = () => { if (run && run.top.length > Math.max(2, (least * gap) / step)) { paths.push(ribbon(run)); lines++; } run = null; };
    for (let u = -reach; u <= reach; u += step) {
      for (let n = 0; n < 3; n++) {
        const r = at(relief, clamp(px(u, v), 0, W - 1), clamp(py(u, v), 0, H - 1));
        v = v0 - bend * (r - 0.5);
      }
      const up = at(dark, px(u, v - gap * 0.27), py(u, v - gap * 0.27)), down = at(dark, px(u, v + gap * 0.27), py(u, v + gap * 0.27));
      let wu = up < 0 ? 0 : width(up) / 2, wd = down < 0 ? 0 : width(down) / 2;
      if (stipple) {
        // Light areas break into dashes and then dots, the way a hand engraver fades a line out
        const light = 1 - smooth(from, stipple, Math.max(up, down));
        if (light > 0) {
          const cut = Math.cos(u * (2 * Math.PI) / (gap * 1.7) + k * Math.PI) - (1 - light * 1.9);
          const keep = clamp(0.5 - cut * 1.4);
          wu *= keep; wd *= keep;
        }
      }
      if (wu + wd < gap * 0.055) { flush(); continue; }
      (run ??= { top: [], bottom: [] }).top.push([px(u, v - wu), py(u, v - wu)]);
      run.bottom.push([px(u, v + wd), py(u, v + wd)]);
    }
    flush();
  }
  return { d: paths.join(''), lines };
}

function ribbon({ top, bottom }) {
  return closed([...thin(top, 0.09), ...thin(bottom, 0.09).reverse()]);
}

/** Path data in tenths, relative, to keep files small. The caller scales by 0.1. */
function closed(pts) {
  let x = Math.round(pts[0][0] * 10), y = Math.round(pts[0][1] * 10), s = `M${x} ${y}l`, first = true;
  for (let i = 1; i < pts.length; i++) {
    const nx = Math.round(pts[i][0] * 10), ny = Math.round(pts[i][1] * 10), dx = nx - x, dy = ny - y;
    if (!dx && !dy) continue;
    s += (first || dx < 0 ? '' : ' ') + dx + (dy < 0 ? '' : ' ') + dy;
    x = nx; y = ny; first = false;
  }
  return s + 'z';
}

/** Douglas-Peucker: drop points that do not change the shape. */
export function thin(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length), stack = [[0, pts.length - 1]];
  keep[0] = keep[pts.length - 1] = 1;
  while (stack.length) {
    const [a, b] = stack.pop(); let far = 0, at = -1;
    const [ax, ay] = pts[a], dx = pts[b][0] - ax, dy = pts[b][1] - ay, len = Math.hypot(dx, dy) || 1e-9;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / len;
      if (d > far) { far = d; at = i; }
    }
    if (far > tol) { keep[at] = 1; stack.push([a, at], [at, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

/** A standalone SVG of just the engraving. */
export function engravingSvg(img, options = {}) {
  const e = engrave(img, options), color = options.color ?? '#111';
  const paper = options.paper ? `<rect width="${e.width}" height="${e.height}" fill="${options.paper}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${e.width} ${e.height}">${paper}<g fill="${color}" transform="scale(.1)">${e.layers.map((l) => `<path d="${l.d}"/>`).join('')}</g></svg>`;
}
