import { designs } from './designs.js';
import { inks } from './inks.js';
import { kit } from './kit.js';
export { designs, inks };

export const noteDefaults = { name: 'Your Name', value: 100, unit: 'faces', motto: 'Good for one favour, no questions asked', ink: 'moss', design: 'treasury' };

/** Draw a note and tell what was drawn. The same picture and words always give the same note. */
export function compose(img, options = {}) {
  const o = { ...noteDefaults, ...Object.fromEntries(Object.entries(options).filter(([, v]) => v !== undefined)) };
  const design = Object.hasOwn(designs, o.design) ? designs[o.design] : designs.treasury;
  const c = typeof o.ink === 'object' ? { ...inks.moss, ...o.ink } : inks[o.ink] ?? inks.moss;
  const k = kit(img, o, c, design), { w, h } = design;
  k.add(`<rect width="${w}" height="${h}" fill="${c.paper}"/>`);
  design.draw(k);
  const stops = (list) => list.map(([at, color]) => `<stop offset="${at}" stop-color="${color}"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${attr(`A fictional banknote for ${k.spelled} from the Bank of ${k.name}`)}"><defs>`
    + `<linearGradient id="${k.id}a" gradientUnits="userSpaceOnUse" x1="0" x2="${w * 10}" y1="0" y2="0">${stops([[0, c.a], [0.45, c.b], [1, c.a]])}</linearGradient>`
    + `<linearGradient id="${k.id}t" x1="0" x2="1" y1="0" y2="1">${stops([[0, c.a], [0.5, c.paper], [1, c.b]])}</linearGradient>`
    + `<linearGradient id="${k.id}v" x1="0" x2="1" y1="0" y2="1">${stops([[0, c.a], [1, c.b]])}</linearGradient></defs>${k.parts.join('')}</svg>`;
  return { svg, width: w, height: h, shape: k.shape };
}

export const note = (img, options) => compose(img, options).svg;

const attr = (s) => s.replace(/[&<>"]/g, (ch) => `&#${ch.charCodeAt(0)};`);
