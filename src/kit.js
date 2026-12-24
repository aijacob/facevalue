import { engrave } from './engrave.js';
import { hash, random, rosette, line } from './guilloche.js';
import { text, words, r1 } from './lettering.js';

/** Shared parts every design is built from. */
export function kit(img, o, c, design) {
  const { w: W, h: H } = design, parts = [];
  const name = String(o.name || 'Your Name').slice(0, 48), value = String(o.value ?? '').slice(0, 12);
  const n = Number(value.replace(/[,\s]/g, '')), plain = value !== '' && Number.isSafeInteger(n) && n >= 0;
  const unit = String(o.unit || '').slice(0, 24), shown = plain ? n.toLocaleString('en-US') : value;
  const spelled = ((plain ? words(n) : value) + ' ' + unit).trim();
  const seed = hash(`${name}|${value}|${unit}`), r = random(seed), id = `f${seed.toString(36)}${design.id}`;
  const letter = () => r.pick([...'ABCDEFGHJKLMNPRSTUVWXYZ']), digits = () => String(r.int(1000, 9999));
  const k = {
    W, H, c, r, seed, id, name, shown: shown || unit.slice(0, 1) || '1', unit, spelled, parts, shape: null,
    title: o.title ? String(o.title).slice(0, 60) : `Bank of ${name}`,
    motto: o.motto ? String(o.motto).slice(0, 90) : '',
    serial: `${letter()}${letter()} ${digits()} ${digits()}`,
    rainbow: `url(#${id}a)`,
    add: (...s) => parts.push(...s),
    text: (font, v, at) => parts.push(text(font, v, at)),
    strokes: (d, color, width, extra = '') => parts.push(`<path transform="scale(.1)" fill="none" stroke="${color}" stroke-width="${width * 10}" stroke-linejoin="round" ${extra} d="${d}"/>`),
    fill: (d, color, extra = '') => parts.push(`<path fill="${color}" ${extra} d="${d}"/>`),
    rule: (d, color, width = 1) => parts.push(`<path fill="none" stroke="${color}" stroke-width="${width}" d="${d}"/>`),
    clip: (shape, draw) => { const cid = `${id}k${parts.length}`; parts.push(`<clipPath id="${cid}">${shape}</clipPath><g clip-path="url(#${cid})">`); draw(); parts.push('</g>'); },
  };

  /** A number cut from fine lines, with an outline and a halo that lifts it off the ornament. */
  k.number = ({ x, y, size, fit, anchor = 'middle', font = 'display', ink = c.ink, halo = c.paper, pitch = 4, edge = 22, weight = 1 }) => {
    const glyph = text(font, k.shown, { x, y, size, fit, anchor });
    const paint = (s) => glyph.replace('fill="currentColor"', s);
    if (!glyph.startsWith('<path')) { parts.push(glyph.replace('currentColor', ink)); return; }
    if (halo) parts.push(paint(`fill="${halo}" stroke="${halo}" stroke-width="${edge * 2.8}" stroke-linejoin="round"`));
    parts.push(paint(`fill="none" stroke="${ink}" stroke-width="${edge}" stroke-linejoin="round"`));
    if (halo) parts.push(paint(`fill="${halo}"`));
    const half = anchor === 'middle' ? fit / 2 : fit, x0 = anchor === 'end' ? x - fit : anchor === 'middle' ? x - half : x, cuts = [];
    for (let yy = y - size * 0.86; yy < y + size * 0.28; yy += pitch) {
      const top = [], bottom = [], q = yy / pitch;
      for (let i = 0; i <= 60; i++) {
        const u = i / 60, bow = pitch * 2.2 * Math.sin(u * Math.PI * 2.2 + q * 0.05), t = pitch * weight * (0.19 + 0.26 * (0.5 + 0.5 * Math.sin(u * 7 + q * 0.11)));
        top.push([x0 - 12 + u * (fit + 24), yy + bow - t]); bottom.push([x0 - 12 + u * (fit + 24), yy + bow + t]);
      }
      cuts.push(line([...top, ...bottom.reverse()], true));
    }
    k.clip(paint(''), () => parts.push(`<path transform="scale(.1)" fill="${ink}" d="${cuts.join('')}"/>`));
  };

  /** The engraved face, centred on x and y. The box keeps its size whichever frame is picked. */
  k.portrait = ({ x, y, w, h, ink = c.ink, paper = c.paper, negative = false, coarse = 1, frame = true, clip = '' }) => {
    const s = 1.075, e = engrave(img, { ...o.engraving, crop: o.crop, shape: o.shape ?? design.shape, negative, width: w / s, height: h / s, lines: ((o.engraving?.lines ?? 150) * h) / 516 / coarse });
    k.shape = e.shape;
    const left = x - w / 2, top = y - h / 2, place = `transform="translate(${r1(left)} ${r1(top)}) scale(${(s / 10).toFixed(5)})"`;
    if (e.shape === 'oval') {
      const ring = (g, extra) => `<ellipse cx="${x}" cy="${y}" rx="${w / 2 + g}" ry="${h / 2 + g}" ${extra}/>`;
      if (paper) parts.push(ring(frame ? 12 : 0, `fill="${paper}"`));
      if (frame) parts.push(ring(12, `fill="none" stroke="${ink}" stroke-width="2"`), ring(5, `fill="none" stroke="${ink}" stroke-width=".9"`));
    } else if (e.shape === 'full') {
      const box = (g, extra) => `<rect x="${r1(left - g)}" y="${r1(top - g)}" width="${w + g * 2}" height="${h + g * 2}" ${extra}/>`;
      if (paper) parts.push(clip || box(frame ? 8 : 0, `fill="${paper}"`));
      if (frame && !clip) parts.push(box(8, `fill="none" stroke="${ink}" stroke-width="2"`));
    } else if (e.outline && paper) parts.push(`<path ${place} fill="${paper}" d="${e.outline}"/>`);
    const lines = `<g ${place} fill="${ink}">${e.layers.map((l) => `<path d="${l.d}"/>`).join('')}</g>`;
    if (clip) k.clip(clip.replace(/fill="[^"]*"/, ''), () => parts.push(lines)); else parts.push(lines);
  };

  /** A dark lathe-cut disc with the number in the middle. */
  k.seal = (x, y, size = 1, { ink = c.ink, paper = c.paper, back = paper, lobes = 12 } = {}) => {
    if (back) parts.push(`<circle cx="${x}" cy="${y}" r="${50 * size}" fill="${back}"/>`);
    k.strokes(rosette({ x, y, inner: 33 * size, outer: 48 * size, lobes, waves: lobes * 3, strands: Math.round(8 * Math.sqrt(size)), wobble: 0.04 }), ink, 0.8 * Math.sqrt(size));
    parts.push(`<circle cx="${x}" cy="${y}" r="${33 * size}" fill="${ink}"/>`);
    parts.push(text('display', k.shown, { x, y: y + (k.shown.length > 3 ? 8 : 13) * size, size: 38 * size, fit: 52 * size, anchor: 'middle', fill: paper }));
  };

  /** Letters too small to read without a loupe. */
  k.micro = (x, y, w, fill = c.ink) => {
    const t = `${name} • not legal tender • no cash value • `.toUpperCase();
    parts.push(text('text', t.repeat(Math.ceil((w * 0.42) / t.length)).slice(0, Math.round(w * 0.354)), { x, y, size: 5.4, track: 60, fit: w, fill }));
  };
  k.sign = (x, y, w, fill = c.ink) => {
    parts.push(text('sign', name, { x, y: y - 26, size: 74, fit: w - 12, anchor: 'middle', fill }), `<path stroke="${fill}" stroke-width="1" d="M${x - w / 2} ${y}h${w}"/>`);
    parts.push(text('text', 'Signed, the face', { x, y: y + 19, size: 14, track: 30, anchor: 'middle', fill }));
  };
  return k;
}
