#!/usr/bin/env node
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { basename, dirname, extname } from 'node:path';
import { parseArgs } from 'node:util';
import { note, engravingSvg, designs, inks, profile } from '../src/index.js';
import { decode } from '../src/decode.js';

const help = `facevalue: put a face on money

  facevalue photo.jpg --name "Ada" --value 500 --unit stars
  facevalue --github octocat
  facevalue photo.jpg --engraving

What it says
  --name TEXT       whose bank it is
  --value N         the number on the note (100)
  --unit TEXT       what it counts (faces)
  --motto TEXT      the small line under the amount
  --title TEXT      replaces "Bank of NAME"
  --github USER     use a GitHub picture, name and star count

How it looks
  --note NAME       ${Object.keys(designs).join(', ')}
  --all             save the face on every note at once
  --ink NAME        ${Object.keys(inks).join(', ')}
  --shape NAME      oval, full, or cutout for photos with a plain background
  --x, --y          which part of the photo to keep, 0 to 1 (0.5, 0.35)
  --zoom N          1 fits the photo, 2 is twice as close
  --lines N         fineness, 60 to 220 lines (150)
  --weight N        how much ink, 0 to 1 (0.5)
  --bend N          how far lines follow the face, 0 to 1 (0.55)

What you get
  --engraving       only the engraved picture, without the note
  --color HEX       ink colour for --engraving (#111)
  -o, --out FILE    where to save (NAME-note.svg)
`;

class Stop extends Error {}
const number = (v, key, lo, hi) => {
  if (v === undefined) return undefined;
  const n = Number(v);
  if (v === '' || !Number.isFinite(n) || n < lo || n > hi) throw new Stop(`--${key} needs a number from ${lo} to ${hi}.`);
  return n;
};
const oneOf = (v, key, list) => { if (v !== undefined && !list.includes(v)) throw new Stop(`--${key} can be ${list.join(', ')}.`); return v; };

async function main() {
  const string = { type: 'string' };
  let args;
  try {
    args = parseArgs({ allowPositionals: true, options: { name: string, value: string, unit: string, motto: string, title: string, github: string, ink: string, note: string, all: { type: 'boolean' }, shape: string, x: string, y: string, zoom: string, lines: string, weight: string, bend: string, color: string, engraving: { type: 'boolean' }, out: { type: 'string', short: 'o' }, help: { type: 'boolean', short: 'h' }, version: { type: 'boolean', short: 'v' } } });
  } catch (e) { throw new Stop(e.message.split('. ')[0] + '. Run facevalue --help to see the options.'); }
  const { values: v, positionals } = args;
  if (v.version) return console.log(JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8')).version);
  if (v.help || (!positionals.length && !v.github)) return console.log(help);
  if (positionals.length > 1) throw new Stop('One picture at a time, please.');

  const crop = { x: number(v.x, 'x', 0, 1) ?? 0.5, y: number(v.y, 'y', 0, 1) ?? 0.35, zoom: number(v.zoom, 'zoom', 0.2, 10) ?? 1 };
  const look = { lines: number(v.lines, 'lines', 60, 220), ink: number(v.weight, 'weight', 0, 1), relief: number(v.bend, 'bend', 0, 1) };
  const shape = oneOf(v.shape, 'shape', ['oval', 'cutout', 'full']), ink = oneOf(v.ink, 'ink', Object.keys(inks)), design = oneOf(v.note, 'note', Object.keys(designs));
  if (v.all && v.engraving) throw new Stop('Use --all or --engraving, not both.');
  if (v.color !== undefined && !/^#([\da-f]{3}|[\da-f]{6})$/i.test(v.color)) throw new Stop('--color needs a hex colour such as #14342a.');

  let who = {}, bytes;
  if (v.github !== undefined) who = await profile(v.github, { token: process.env.GITHUB_TOKEN });
  if (positionals.length) {
    bytes = await readFile(positionals[0]).catch(() => { throw new Stop(`Cannot open ${positionals[0]}.`); });
  } else {
    const res = await fetch(who.avatar).catch(() => null);
    if (!res?.ok) throw new Stop('Could not download that GitHub picture.');
    bytes = Buffer.from(await res.arrayBuffer());
  }
  let img;
  try { img = decode(bytes); } catch (e) { throw new Stop(e.message.startsWith('Only') ? e.message : 'That picture seems to be damaged, it could not be read.'); }

  const base = who.login ?? basename(positionals[0], extname(positionals[0]));
  const draw = (which) => note(img, { name: v.name ?? who.name ?? base, value: v.value ?? who.value ?? 100, unit: v.unit ?? who.unit ?? 'faces', ...(v.motto !== undefined && { motto: v.motto }), title: v.title, ink: ink ?? 'moss', shape, crop, engraving: look, design: which });
  const save = async (out, svg) => {
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, svg);
    console.log(`Saved ${out} (${Math.round(svg.length / 1024)} KB)`);
  };
  if (v.engraving) return save(v.out ?? `${base}-engraving.svg`, engravingSvg(img, { ...look, shape, crop, color: v.color }));
  if (!v.all) return save(v.out ?? `${base}-note.svg`, draw(design ?? 'treasury'));
  const stem = (v.out ?? `${base}.svg`).replace(/\.svg$/i, '');
  for (const id of Object.keys(designs)) await save(`${stem}-${id}.svg`, draw(id));
}

main().catch((e) => { console.error(e instanceof Stop || /GitHub/.test(e.message) ? e.message : e); process.exitCode = 1; });
