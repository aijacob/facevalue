import glyphs from './glyphs.js';

const known = (font, text) => [...text].every((c) => glyphs[font][c]);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function measure(font, text, track = 0) {
  let w = 0; const g = glyphs[font];
  for (const c of text) w += (g[c]?.[0] ?? 600) + track;
  return Math.max(0, w - track) / 1000;
}

/** Outline path for a string at the origin on a 1000 unit em. */
export function outline(font, text, track = 0) {
  let x = 0, d = '';
  for (const c of text) {
    const g = glyphs[font][c]; if (!g) continue;
    d += g[1].replace(/M(-?\d+) (-?\d+)/g, (_, a, b) => `M${+a + x} ${b}`);
    x += g[0] + track;
  }
  return d;
}

/**
 * Draw a line of text as outlines, so the saved file needs no fonts.
 * Scripts the outline fonts do not cover fall back to live text in the viewer's own font.
 */
export function text(font, value, { x, y, size, anchor = 'start', track = 0, fit = Infinity, fill = 'currentColor', extra = '' }) {
  const str = String(value).trim(); if (!str) return '';
  if (!known(font, str) && known('display', str)) font = 'display';
  if (!known(font, str)) {
    const wide = [...str].length * size * 0.62, s = Math.min(size, (size * fit) / wide);
    const at = { start: 'start', middle: 'middle', end: 'end' }[anchor];
    return `<text x="${r1(x)}" y="${r1(y)}" font-size="${r1(s)}" font-weight="700" font-family="Georgia,'Times New Roman',serif" text-anchor="${at}" fill="${fill}" ${extra}>${esc(str)}</text>`;
  }
  const natural = measure(font, str, track) * size, s = natural > fit ? (size * fit) / natural : size;
  const w = measure(font, str, track) * s, left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
  return `<path transform="translate(${r1(left)} ${r1(y)}) scale(${(s / 1000).toFixed(5)})" fill="${fill}" ${extra} d="${outline(font, str, track)}"/>`;
}

/** Letters set along a circle, centred at the top. Falls back to a straight line for scripts without outlines. */
export function arc(font, value, { cx, cy, r, size, track = 0, sweep = 1.6, fill }) {
  const str = String(value).trim();
  if (!known(font, str)) font = 'display';
  if (!known(font, str)) return text(font, str, { x: cx, y: cy - r + size * 0.3, size, fit: r * sweep, anchor: 'middle', fill });
  const s = Math.min(size, (size * sweep * r) / (measure(font, str, track) * size));
  let at = (-measure(font, str, track) * s) / 2, out = '';
  for (const ch of str) {
    const w = (glyphs[font][ch][0] * s) / 1000, a = (at + w / 2) / r;
    if (glyphs[font][ch][1]) out += `<path transform="translate(${r1(cx + Math.sin(a) * r)} ${r1(cy - Math.cos(a) * r)}) rotate(${((a * 180) / Math.PI).toFixed(2)}) scale(${(s / 1000).toFixed(5)}) translate(${-glyphs[font][ch][0] / 2} 0)" d="${glyphs[font][ch][1]}"/>`;
    at += w + (track * s) / 1000;
  }
  return `<g fill="${fill}">${out}</g>`;
}

export const r1 = (n) => Math.round(n * 10) / 10;

const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = '  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');

export function words(n) {
  if (!Number.isSafeInteger(n) || n < 0) return '';
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[(n / 10) | 0] + (n % 10 ? '-' + ONES[n % 10] : '');
  if (n < 1000) return ONES[(n / 100) | 0] + ' hundred' + (n % 100 ? ' and ' + words(n % 100) : '');
  for (const [size, name] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']])
    if (n >= size) { const rest = n % size; return words(Math.floor(n / size)) + ' ' + name + (rest ? (rest < 100 ? ' and ' : ' ') + words(rest) : ''); }
}
