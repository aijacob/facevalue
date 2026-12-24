// Draws the logo, the social card and the README pictures. Needs Playwright with Chromium, and ffmpeg for the GIF.
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { note, engravingSvg } from '../src/index.js';
import { decode } from '../src/decode.js';
import { outline, measure } from '../src/lettering.js';

const root = new URL('../', import.meta.url), at = (p) => fileURLToPath(new URL(p, root));
const uri = (svg) => 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
const tenny = decode(readFileSync(at('samples/tennyson.jpg'))), cat = decode(readFileSync(at('samples/chelsea.jpg')));
const crop = { x: 0.42, y: 0.05, zoom: 1.12 };

// Wordmark, cut from lines like the numbers on the note
const w = Math.round(measure('display', 'facevalue') * 100), d = outline('display', 'facevalue');
for (const [file, ink] of [['logo.svg', '#14342a'], ['logo-dark.svg', '#f4f1e2']]) {
  let cuts = '';
  for (let k = 0; k < 40; k++) { const t = 2.55 - Math.abs(k - 21) * 0.02; cuts += `M-5 ${(k * 3).toFixed(1)}q${w / 4} -9 ${w / 2 + 5} 0t${w / 2 + 5} 0v${t.toFixed(2)}q-${w / 4} 9 -${w / 2 + 5} 0t-${w / 2 + 5} 0z`; }
  writeFileSync(at('assets/' + file), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 0 ${w + 6} 112" role="img" aria-label="facevalue"><clipPath id="c"><path transform="translate(0 84) scale(.1)" d="${d}"/></clipPath><path clip-path="url(#c)" fill="${ink}" d="${cuts}"/><path transform="translate(0 84) scale(.1)" fill="none" stroke="${ink}" stroke-width="13" d="${d}"/></svg>\n`);
}

const browser = await chromium.launch(), page = await browser.newPage();
async function shot(html, width, height, path, scale = 1) {
  await page.setViewportSize({ width, height });
  await page.setContent(`<style>*{margin:0;box-sizing:border-box}body{width:${width}px;height:${height}px;overflow:hidden;position:relative}</style>${html}`);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete)); await page.screenshot({ path, scale: 'css' });
}
const poet = note(tenny, { name: 'Alfred Tennyson', value: 1850, unit: 'verses', motto: 'Better to have spent and lost', crop });
const kitty = note(cat, { name: 'Chelsea', value: 9, unit: 'lives', motto: 'Redeemable for tuna on demand', ink: 'cobalt', crop: { x: 0.42, y: 0.5 } });

// Photo, engraving, and the lines up close
const jpg = 'data:image/jpeg;base64,' + readFileSync(at('samples/tennyson.jpg')).toString('base64');
const plate = uri(engravingSvg(tenny, { shape: 'full', crop, color: '#14342a', paper: '#f4f1e2' }));
await shot(`<body style="background:#14342a;display:flex;gap:4px"><div style="width:532px;height:640px;overflow:hidden;position:relative"><img src="${jpg}" style="position:absolute;width:${532 * 1.12}px;left:${-532 * 0.12 * 0.42}px;top:${-640 * 0.12 * 0.05}px"></div><img src="${plate}" style="width:532px;height:640px"><div style="width:532px;height:640px;overflow:hidden;position:relative"><img src="${plate}" style="position:absolute;width:2660px;left:-1130px;top:-960px"></div>`, 1604, 640, at('assets/lines.png'));

// Social thumbnail: 1280 by 640, readable when it is shown an inch wide
const font = (f) => `url(data:font/woff2;base64,${readFileSync(at('web/fonts/' + f)).toString('base64')})`;
const town = note(tenny, { name: 'Alfred Tennyson', value: 1850, unit: 'verses', motto: 'Better to have spent and lost', design: 'town', ink: 'saffron', crop });
const tall = note(cat, { name: 'Chelsea', value: 9, unit: 'lives', motto: 'Redeemable for tuna on demand', design: 'upright', ink: 'lagoon', crop: { x: 0.42, y: 0.5 } });
const lay = (svg, x, y, w, turn) => `<img src="${uri(svg)}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;transform:rotate(${turn}deg);box-shadow:0 18px 44px #000a">`;
await shot(`<style>@font-face{font-family:B;src:${font('bodoni-moda-latin-900-normal.woff2')}}@font-face{font-family:H;src:${font('hanken-grotesk-latin-600-normal.woff2')}}</style>
<body style="background:#14342a;color:#f4f1e2">${lay(town, 852, -36, 470, 7)}${lay(tall, 640, 30, 300, -6)}${lay(poet, 700, 352, 640, -4)}
<div style="position:absolute;left:56px;top:0;height:640px;width:560px;display:flex;flex-direction:column;justify-content:center">
<div style="font:900 104px/.95 B;letter-spacing:-.015em">Put your face on money</div>
<div style="font:600 29px/1.35 H;margin-top:30px;max-width:500px">Any photo, engraved in real vector lines. Free and open source.</div>
<div style="font:900 38px/1 B;margin-top:44px;color:#d9ae4c">facevalue</div></div>`, 1280, 640, at('docs/social.png'));

// The GIF: one note after another, each with its own ink and ornament
const dir = mkdtempSync(join(tmpdir(), 'fv-')), set = [
  [poet], [kitty],
  [note(tenny, { name: 'Old Port', value: 500, unit: 'coffees', motto: 'Accepted at most meetings', ink: 'oxblood', design: 'bond', crop })],
  [note(tenny, { name: 'Your Name', value: 1, unit: 'favour', ink: 'saffron', design: 'town', crop })],
  [note(cat, { name: 'Whiskers', value: 3, unit: 'naps', motto: 'Payable at once, in the sun', ink: 'violet', design: 'midnight', crop: { x: 0.42, y: 0.5 } })],
  [note(tenny, { name: 'Good Ideas', value: '∞', unit: 'ideas', motto: 'One in ten is any good', ink: 'lagoon', design: 'upright', crop })],
  [note(cat, { name: 'Good Boys', value: 7, unit: 'walks', motto: 'Must be paid before dinner', ink: 'rose', design: 'poster', crop: { x: 0.42, y: 0.5 } })],
];
for (const [i, [s]] of set.entries()) await shot(`<body style="background:#14342a;display:grid;place-items:center"><img src="${uri(s)}" style="max-width:1000px;max-height:520px;display:block">`, 1040, 560, join(dir, `${i}.png`));
// All six on one wall
const wall = (d, ink, who, x, y, w) => `<img src="${uri(note(who === 'cat' ? cat : tenny, who === 'cat' ? { name: 'Chelsea', value: 9, unit: 'lives', motto: 'Redeemable for tuna on demand', ink, design: d, crop: { x: 0.42, y: 0.5 } } : { name: 'Alfred Tennyson', value: 1850, unit: 'verses', motto: 'Better to have spent and lost', ink, design: d, crop }))}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px">`;
await shot(`<body style="background:#14342a">${wall('treasury', 'moss', 'poet', 24, 24, 640)}${wall('midnight', 'cobalt', 'cat', 24, 328, 640)}${wall('upright', 'lagoon', 'cat', 688, 24, 292)}${wall('town', 'saffron', 'poet', 1004, 24, 559)}${wall('bond', 'oxblood', 'cat', 24, 632, 435)}${wall('poster', 'rose', 'poet', 483, 632, 497)}${wall('town', 'olive', 'cat', 1004, 449, 559)}`, 1587, 873, at('assets/six.png'));
await browser.close();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '0.8', '-i', join(dir, '%d.png'), '-vf', 'split[a][b];[a]palettegen=stats_mode=single:max_colors=64[p];[b][p]paletteuse=new=1:dither=none', '-loop', '0', at('assets/notes.gif')]);
