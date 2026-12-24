import { rosette, braid, field, line } from './guilloche.js';
import { arc } from './lettering.js';
import { catalog } from './catalog.js';

const DISCLAIMER = 'THIS NOTE IS NOT LEGAL TENDER, WHICH HAS NEVER STOPPED ANYONE';
const T = Math.PI * 2;
const circles = (x, y, from, to, step) => { let d = ''; for (let r = from; r < to; r += step) { const pts = []; for (let i = 0; i < 180; i++) pts.push([x + Math.cos((i / 180) * T) * r, y + Math.sin((i / 180) * T) * r]); d += line(pts, true); } return d; };
const box = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}z`;


function treasury(k) {
  const { W, H, c, r } = k, M = 26, BAND = 40, px = 1192, py = 356, inner = box(M + BAND, M + BAND, W - 2 * (M + BAND), H - 2 * (M + BAND));
  k.clip(`<path d="${inner}"/>`, () => {
    k.strokes(field({ w: W, h: H, count: 74, seed: k.seed }), k.rainbow, 0.75, 'opacity=".5"');
    const lobes = r.pick([8, 10, 12, 14]), l2 = r.pick([5, 6, 7, 9]);
    k.strokes(rosette({ x: px, y: py, inner: 208, outer: 330, lobes, waves: lobes * r.int(5, 7), strands: 10, wobble: 0.07 }), k.rainbow, 0.9, 'opacity=".85"');
    k.strokes(rosette({ x: px, y: py, inner: 120, outer: 226, lobes: lobes * 2, waves: lobes * 6, strands: 8, wobble: 0.05 }), k.rainbow, 0.7, 'opacity=".5"');
    k.strokes(rosette({ x: 330, y: 392, inner: 60, outer: 218, lobes: l2, waves: l2 * r.int(7, 9), strands: 12, wobble: 0.16, sx: 1.28 }), k.rainbow, 0.8, 'opacity=".8"');
  });
  for (let y = M + BAND + 8; y < H - M - BAND - 30; y += 46) k.add(`<rect x="806" y="${y}" width="9" height="30" fill="url(#${k.id}t)"/>`);
  border(k, M, BAND, 46);
  for (const x of [66, W - 66]) for (const y of [60, H - 60]) k.seal(x, y);
  k.text('display', k.title, { x: 130, y: 146, size: 62, fit: 650, fill: c.ink });
  k.text('text', DISCLAIMER, { x: 131, y: 176, size: 14.5, track: 95, fit: 648, fill: c.ink });
  k.number({ x: 330, y: 476, size: 270, fit: 420 });
  k.fill(box(130, 536, 650, 48), c.ink);
  k.text('text', k.spelled.toUpperCase(), { x: 455, y: 569, size: 27, track: 70, fit: 616, anchor: 'middle', fill: c.paper });
  k.text('text', k.motto, { x: 455, y: 611, size: 17, track: 18, fit: 640, anchor: 'middle', fill: c.ink });
  k.text('text', k.serial, { x: 610, y: 240, size: 27, track: 60, fill: c.serial, fit: 170 });
  k.sign(690, 446, 180);
  k.portrait({ x: px, y: py, w: 430, h: 516 });
  k.add('<g transform="rotate(-90 1514 566)">'); k.text('text', k.serial, { x: 1514, y: 566, size: 21, track: 60, fill: c.serial }); k.add('</g>');
  k.micro(130, 632.6, 650);
}

function border(k, M, BAND, corner) {
  const { W, H, c, r } = k, x0 = M + BAND / 2, x1 = W - x0, y0 = M + BAND / 2, y1 = H - y0, pitch = r.int(26, 34), strands = r.int(6, 8);
  k.rule(box(M, M, W - 2 * M, H - 2 * M), c.ink, 2.4);
  k.rule(box(M + BAND, M + BAND, W - 2 * (M + BAND), H - 2 * (M + BAND)), c.ink, 1);
  k.strokes([[x0 + corner, y0, x1 - corner, y0], [x0 + corner, y1, x1 - corner, y1], [x0, y0 + corner, x0, y1 - corner], [x1, y0 + corner, x1, y1 - corner]]
    .map(([a, b, d, e]) => braid({ x0: a, y0: b, x1: d, y1: e, half: BAND / 2 - 4, pitch, strands })).join(''), c.ink, 0.85);
}

/** Tall and modern: the face on top, the number standing on the bottom edge. */
function upright(k) {
  const { W, H, c, r } = k, x = 384, y = 440, lobes = r.pick([9, 11, 13, 16]);
  k.fill(box(68, 0, W - 68, 880), `url(#${k.id}v)`);
  k.clip(`<path d="${box(68, 0, W - 68, H)}"/>`, () => {
    k.strokes(rosette({ x, y, inner: 250, outer: 560, lobes, waves: lobes * r.int(4, 6), strands: 16, wobble: 0.09 }), c.paper, 1, 'opacity=".62"');
    k.strokes(field({ w: W, h: 620, count: 44, seed: k.seed }).replace(/M(-?\d+) (-?\d+)/g, (_, a, b) => `M${a} ${+b + 8300}`), k.rainbow, 0.8, 'opacity=".55"');
  });
  k.fill(box(0, 0, 68, H), c.ink);
  k.strokes(braid({ x0: 34, y0: 0, x1: 34, y1: H, half: 24, pitch: r.int(30, 40), strands: 7 }), c.paper, 0.8, 'opacity=".8"');
  k.portrait({ x, y, w: 560, h: 620 });
  k.add(`<rect x="68" y="880" width="${W - 68}" height="4" fill="${c.ink}"/>`);
  k.text('sans', k.title, { x: 104, y: 70, size: 46, fit: 560, fill: c.paper, track: -12 });
  k.number({ x: 100, y: 1160, size: 330, fit: 400, anchor: 'start', font: 'sans', pitch: 5, edge: 16 });
  k.sign(586, 1140, 150);
  k.fill(box(104, 1214, 560, 3), c.ink);
  k.text('sans', capital(k.spelled), { x: 104, y: 1256, size: 30, fit: 560, fill: c.ink });
  k.text('text', k.motto, { x: 104, y: 1288, size: 18, track: 14, fit: 560, fill: c.ink });
  k.text('text', k.serial, { x: 104, y: 1346, size: 25, track: 60, fill: c.serial });
  k.text('text', 'NOT LEGAL TENDER', { x: 664, y: 1346, size: 15, track: 90, anchor: 'end', fill: c.ink });
  k.micro(104, 1370, 560);
}

/** A nineteenth century share certificate: everything balanced around the middle. */
function bond(k) {
  const { W, H, c, r } = k, M = 30, B = 58, lobes = r.pick([8, 10, 12]);
  const inner = box(M + B, M + B, W - 2 * (M + B), H - 2 * (M + B));
  k.clip(`<path d="${inner}"/>`, () => {
    k.strokes(circles(W / 2, 1500, 760, 1700, 9), k.rainbow, 0.8, 'opacity=".38"');
    k.strokes(circles(W / 2, -700, 760, 1700, 9), k.rainbow, 0.8, 'opacity=".38"');
  });
  border(k, M, B, 72);
  for (const x of [M + B / 2 + 26, W - M - B / 2 - 26]) for (const y of [M + B / 2 + 26, H - M - B / 2 - 26]) {
    k.add(`<circle cx="${x}" cy="${y}" r="74" fill="${c.paper}"/>`);
    k.strokes(rosette({ x, y, inner: 14, outer: 70, lobes: 8, waves: 40, strands: 9, wobble: 0.05 }), c.ink, 0.8);
    k.add(`<circle cx="${x}" cy="${y}" r="13" fill="${c.ink}"/>`);
  }
  for (const x of [336, W - 336]) {
    k.add(`<ellipse cx="${x}" cy="392" rx="206" ry="164" fill="${c.paper}"/>`);
    k.strokes(rosette({ x, y: 392, inner: 84, outer: 160, lobes, waves: lobes * 5, strands: 14, wobble: 0.08, sx: 1.25 }), c.ink, 0.9);
    k.strokes(rosette({ x, y: 392, inner: 20, outer: 96, lobes: lobes / 2, waves: lobes * 3, strands: 10, wobble: 0.05, sx: 1.25 }), k.rainbow, 1);
    k.number({ x, y: 392 + (k.shown.length > 3 ? 28 : 60), size: k.shown.length > 3 ? 128 : 175, fit: 270, pitch: 3, edge: 30 });
  }
  k.add(arc('display', k.title, { cx: W / 2, cy: 1758, r: 1600, size: 60, sweep: 0.42, fill: c.ink }));
  k.portrait({ x: W / 2, y: 400, w: 340, h: 408 });
  k.fill(`M430 628h740l26 27-26 27h-740l-26-27z`, c.ink);
  k.text('text', k.spelled.toUpperCase(), { x: W / 2, y: 665, size: 28, track: 80, fit: 700, anchor: 'middle', fill: c.paper });
  k.text('text', DISCLAIMER, { x: W / 2, y: 702, size: 11.5, track: 90, fit: 700, anchor: 'middle', fill: c.ink });
  k.sign(290, 650, 210);
  k.text('text', k.serial, { x: 1310, y: 640, size: 27, track: 60, anchor: 'middle', fill: c.serial });
  k.text('text', k.motto, { x: 1310, y: 668, size: 16, track: 14, fit: 220, anchor: 'middle', fill: c.ink });
  k.micro(W / 2 - 330, 625, 660);
}

/** Pale lines on a dark sheet. The face is cut in light instead of shadow. */
function midnight(k) {
  const { W, H, c, r } = k, x = 1254, y = 350, l = r.pick([5, 7, 8, 9]);
  k.fill(box(0, 0, W, H), c.ink);
  k.strokes(field({ w: W, h: H, count: 60, seed: k.seed }), k.rainbow, 0.9, 'opacity=".55"');
  k.strokes(rosette({ x, y, inner: 300, outer: 620, lobes: l, waves: l * r.int(8, 11), strands: 18, wobble: 0.13 }), k.rainbow, 1, 'opacity=".9"');
  k.portrait({ x, y, w: 540, h: 600, ink: c.paper, paper: c.ink, negative: true });
  k.fill(box(0, 0, 14, H), `url(#${k.id}t)`);
  k.text('display', k.title, { x: 74, y: 118, size: 64, fit: 700, fill: c.paper });
  k.text('text', DISCLAIMER, { x: 75, y: 150, size: 14.5, track: 95, fit: 698, fill: c.paper });
  k.number({ x: 70, y: 460, size: 340, fit: 640, anchor: 'start', ink: c.paper, halo: c.ink, pitch: 5, edge: 12, weight: 0.85 });
  k.text('text', k.spelled.toUpperCase(), { x: 74, y: 548, size: 30, track: 70, fit: 660, fill: c.paper });
  k.text('text', k.motto, { x: 74, y: 580, size: 18, track: 18, fit: 660, fill: c.paper });
  k.text('text', k.serial, { x: 74, y: 640, size: 25, track: 60, fill: c.b });
  k.sign(640, 646, 210, c.paper);
  k.micro(74, 684, 660, c.paper);
}

/** Small-town emergency money: flat colour, rays, a blackletter banner and a face cut like a woodblock. */
function town(k) {
  const { W, H, c, r } = k, x = 600, y = 410, rays = r.pick([18, 22, 26, 30]) * 2;
  k.fill(box(0, 0, W, H), c.paper); k.fill(box(24, 24, W - 48, H - 48), c.ink); k.fill(box(38, 38, W - 76, H - 76), c.paper);
  k.clip(`<path d="${box(50, 50, W - 100, H - 100)}"/>`, () => {
    k.fill(box(50, 50, W - 100, H - 100), c.b, 'opacity=".5"');
    let d = '';
    for (let i = 0; i < rays; i += 2) { const p = (a) => `${Math.round(x + Math.cos(a) * 1100)} ${Math.round(y + Math.sin(a) * 1100)}`; d += `M${x} ${y}L${p((i / rays) * T)}L${p(((i + 1) / rays) * T)}z`; }
    k.fill(d, c.a, 'opacity=".62"');
    k.fill('M50 700q90-70 190-30t190-20 200 10 190-24 170 34 160-10v150h-1100z', c.a);
    k.fill('M50 740q120-50 240-14t240-16 260 14 360-16v110h-1100z', c.ink);
  });
  const arch = (g) => `M${x - 210 - g} ${y + 260 + g}V${y - 50}a${210 + g} ${210 + g} 0 0 1 ${420 + g * 2} 0V${y + 260 + g}z`;
  k.fill(arch(22), c.ink); k.fill(arch(12), c.b); k.fill(arch(5), c.ink);
  k.portrait({ x, y, w: 420, h: 520, coarse: 1.55, frame: false, clip: `<path fill="${c.paper}" d="${arch(0)}"/>` });
  for (const bx of [150, W - 150]) {
    k.fill(box(bx - 76, 74, 152, 152), c.ink); k.fill(box(bx - 68, 82, 136, 136), c.paper); k.fill(box(bx - 62, 88, 124, 124), c.a);
    k.text('black', k.shown, { x: bx, y: k.shown.length > 3 ? 165 : 182, size: 100, fit: 108, anchor: 'middle', fill: c.paper });
  }
  const side = (sx, a, b) => { k.fill(`M${sx - 92} 300h184v150h-184z`, c.ink); k.fill(box(sx - 86, 306, 172, 138), c.paper); a(sx); b(sx); };
  side(168, (sx) => k.text('black', 'Good for', { x: sx, y: 362, size: 36, fit: 156, anchor: 'middle', fill: c.ink }), (sx) => k.text('black', `${k.shown} ${k.unit}`, { x: sx, y: 412, size: 40, fit: 152, anchor: 'middle', fill: c.serial }));
  side(W - 168, (sx) => k.text('text', k.serial, { x: sx, y: 356, size: 20, track: 30, fit: 156, anchor: 'middle', fill: c.serial }), (sx) => k.text('sign', k.name, { x: sx, y: 415, size: 58, fit: 144, anchor: 'middle', fill: c.ink }));
  k.fill('M96 640h1008l-34 46 34 46H96l34-46z', c.ink); k.fill('M116 648h968l-28 38 28 38H116l28-38z', c.paper);
  k.text('black', k.title, { x, y: 706, size: 66, fit: 850, anchor: 'middle', fill: c.ink });
  k.text('text', k.motto, { x, y: 768, size: 21, track: 30, fit: 900, anchor: 'middle', fill: c.paper });
  k.text('text', 'NOT LEGAL TENDER, NOT EVEN IN THIS TOWN', { x, y: 794, size: 14, track: 90, anchor: 'middle', fill: c.paper });
}

/** Loud and flat: a number too big for the paper and rings that interfere with each other. */
function poster(k) {
  const { W, H, c, r } = k, x = 890, y = 350, x2 = r.int(1180, 1420), y2 = r.int(60, 640), step = r.int(10, 13);
  k.fill(box(0, 0, 520, H), c.a); k.fill(box(520, 0, 740, H), c.paper); k.fill(box(1260, 0, 340, H), c.b);
  k.strokes(circles(x, y, 300, 1250, step), c.ink, 1.5, 'opacity=".5"');
  k.clip(`<path d="${box(520, 0, W - 520, H)}"/>`, () => k.strokes(circles(x2, y2, 20, 900, step + 1), c.ink, 1.5, 'opacity=".42"'));
  k.portrait({ x, y, w: 580, h: 580 });
  k.clip(`<path d="${box(0, 0, W, H)}"/>`, () => k.number({ x: -14, y: 624, size: 780, fit: 610, anchor: 'start', font: 'sans', pitch: 8, edge: 9, halo: c.paper }));
  k.fill(box(1212, 48, 340, 604), c.ink);
  k.text('sans', k.title, { x: 1240, y: 104, size: 40, fit: 284, track: -10, fill: c.paper });
  k.fill(box(1240, 128, 284, 3), c.paper);
  const parts = wrap(capital(k.spelled), 17);
  parts.slice(0, 7).forEach((t, i) => k.text('sans', t, { x: 1240, y: 172 + i * 36, size: 31, fit: 284, track: -8, fill: c.paper }));
  wrap(k.motto, 34).slice(0, 3).forEach((t, i) => k.text('text', t, { x: 1240, y: 462 + i * 23, size: 17, track: 10, fit: 284, fill: c.paper }));
  k.text('sign', k.name, { x: 1240, y: 574, size: 62, fit: 270, fill: c.paper });
  k.text('text', k.serial, { x: 1240, y: 616, size: 21, track: 50, fill: c.b });
  k.text('text', 'NOT LEGAL TENDER', { x: 1240, y: 636, size: 10.5, track: 110, fill: c.paper });
  k.text('sans', 'Not legal tender', { x: 26, y: 46, size: 24, fill: c.ink });
}

const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function wrap(text, width) {
  const out = ['']; for (const w of String(text).split(' ')) { const last = out[out.length - 1]; if (last && (last + ' ' + w).length > width) out.push(w); else out[out.length - 1] = last ? last + ' ' + w : w; }
  return out;
}

const draw = { treasury, upright, bond, midnight, town, poster };
export const designs = Object.fromEntries(Object.entries(catalog).map(([id, d]) => [id, { ...d, draw: draw[id] }]));
