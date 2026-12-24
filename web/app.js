/* global __WORKER__, __SAMPLES__ */
import { inks } from '../src/inks.js';
import { catalog as designs } from '../src/catalog.js';
import { profile } from '../src/github.js';

const $ = (id) => document.getElementById(id);
const samples = {
  tennyson: { src: __SAMPLES__.tennyson, name: 'Alfred Tennyson', value: '1850', unit: 'verses', motto: 'Better to have spent and lost', crop: { x: 0.42, y: 0.05, zoom: 1.12 }, ink: 'moss' },
  chelsea: { src: __SAMPLES__.chelsea, name: 'Chelsea', value: '9', unit: 'lives', motto: 'Redeemable for tuna on demand', crop: { x: 0.42, y: 0.5, zoom: 1 }, ink: 'cobalt' },
};
const state = { crop: { x: 0.5, y: 0.35, zoom: 1 }, size: [1, 1], svg: '', url: '', file: 'facevalue' };

const start = () => new Worker(URL.createObjectURL(new Blob([__WORKER__], { type: 'text/javascript' })));
const worker = start(), helper = start(); // one for the note, one for the small previews
const chosen = (name) => document.querySelector(`[name=${name}]:checked`)?.value;
const design = () => designs[chosen('design')] ?? designs.treasury;

let sent = 0, busy = false, again = false;

function draw() {
  if (busy) { again = true; return; }
  busy = true; again = false;
  const o = wish(), c = inks[o.ink];
  document.documentElement.style.setProperty('--ink', c.ink);
  document.documentElement.style.setProperty('--paper', c.paper);
  document.documentElement.style.setProperty('--pop', c.b);
  document.querySelector('meta[name=theme-color]').content = c.ink;
  worker.postMessage({ id: ++sent, only: $('only').checked, color: c.ink, paper: c.paper, o });
  clearTimeout(state.later); state.later = setTimeout(previews, 450);
}

/** Everything the form asks for. */
const wish = () => ({
  name: $('name').value, value: $('value').value.trim(), unit: $('unit').value, motto: $('motto').value, ink: chosen('ink') ?? 'moss', design: design().id, crop: { ...state.crop },
  shape: chosen('shape'), engraving: { lines: +$('lines').value, ink: +$('weight').value, relief: +$('bend').value },
});

/** Your face on every note, small. Skipped when nothing changed since the last round. */
function previews() {
  const o = wish(), key = JSON.stringify([{ ...o, design: 0 }, state.photo]);
  if (key === state.previewed) return;
  state.previewed = key; state.round = (state.round ?? 0) + 1;
  for (const id of Object.keys(designs)) helper.postMessage({ id: state.round, o: { ...o, design: id, shape: state.frame ? o.shape : undefined, engraving: { ...o.engraving, lines: 84 } } });
}
helper.onmessage = async ({ data: m }) => {
  if (m.error || m.id !== state.round) return;
  const url = URL.createObjectURL(new Blob([m.svg], { type: 'image/svg+xml' })), img = new Image();
  img.src = url;
  try { await img.decode(); const cv = $('notes').querySelector(`[data-note=${m.design}]`); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); document.body.dataset.previews = m.id; } catch { /* a missing preview is not worth a message */ }
  URL.revokeObjectURL(url);
};

worker.onmessage = ({ data: m }) => {
  busy = false;
  if (m.error) { say('That picture could not be engraved. Try another one.', true); if (again) draw(); return; }
  state.svg = m.svg;
  const old = state.url;
  state.url = URL.createObjectURL(new Blob([m.svg], { type: 'image/svg+xml' }));
  const img = $('note');
  img.onload = () => old && URL.revokeObjectURL(old);
  img.src = state.url;
  img.alt = $('only').checked ? 'Engraved portrait' : `A fictional banknote from the Bank of ${$('name').value || 'Your Name'}, worth ${$('value').value} ${$('unit').value}`;
  $('shapehint').hidden = !(chosen('shape') === 'cutout' && m.shape && m.shape !== 'cutout');
  document.body.dataset.ready = m.id;
  if (again) draw();
};
worker.onerror = () => { busy = false; say('Something went wrong while engraving. Reload the page and try again.', true); };

function say(text, bad = false) { $('status').textContent = text; $('status').className = bad ? 'status bad' : 'status'; }

async function open(source) {
  const url = typeof source === 'string' ? source : URL.createObjectURL(source);
  const img = new Image();
  if (/^https:/.test(url)) img.crossOrigin = 'anonymous';
  try {
    await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; });
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth || 800, img.naturalHeight || 800));
    const w = Math.max(1, Math.round((img.naturalWidth || 800) * k)), h = Math.max(1, Math.round((img.naturalHeight || 800) * k));
    const cv = Object.assign(document.createElement('canvas'), { width: w, height: h }), ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    const { data } = ctx.getImageData(0, 0, w, h);
    state.size = [w, h];
    state.photo = (state.photo ?? 0) + 1;
    helper.postMessage({ img: { data, width: w, height: h } });
    worker.postMessage({ img: { data, width: w, height: h } }, [data.buffer]);
  } finally { if (typeof source !== 'string') URL.revokeObjectURL(url); }
}

const setDesign = (k) => { document.querySelector(`[name=design][value=${k}]`).checked = true; };
const setCrop = (c) => { state.crop = { ...c }; $('zoom').value = c.zoom; };
const setInk = (k) => { document.querySelector(`[name=ink][value=${k}]`).checked = true; };

/** Fit the page to the picked note: its proportions, its frame, and where the face can be dragged. */
function layout() {
  const d = design(), only = $('only').checked, [x, y, w, h] = only ? [0, 0, 1, 1] : [d.face[0] / d.w, d.face[1] / d.h, d.face[2] / d.w, d.face[3] / d.h];
  $('stage').style.aspectRatio = only ? '5 / 6' : `${d.w} / ${d.h}`;
  $('stage').classList.toggle('tall', only || d.h > d.w);
  Object.assign($('grip').style, { left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` });
  $('print').hidden = only;
  if (!state.frame) document.querySelector(`[name=shape][value=${d.shape}]`).checked = true;
  link();
}
/** Keep the address shareable once a GitHub name is in use. */
function link() {
  if (state.login && /^https?:/.test(location.protocol)) history.replaceState(null, '', `?${new URLSearchParams({ u: state.login, note: design().id, ink: chosen('ink') })}`);
}

async function useFile(file) {
  if (!file) return;
  if (file.type && !file.type.startsWith('image/')) return say('That is not a picture. Try a JPG or PNG.', true);
  say('Engraving your photo');
  try {
    await open(file); setCrop({ x: 0.5, y: 0.35, zoom: 1 });
    if (state.sample) { $('name').value = ''; $('value').value = '100'; $('unit').value = 'faces'; $('motto').value = 'Good for one favour, no questions asked'; $('name').placeholder = 'Your Name'; }
    state.sample = false; draw(); say('Drag the portrait to move it.');
  } catch { say('Your browser cannot open that picture. Save it as a JPG or PNG and try again.', true); }
}

async function useSample(key) {
  const s = samples[key];
  try {
    await open(s.src);
    for (const f of ['name', 'value', 'unit', 'motto']) $(f).value = s[f];
    setCrop(s.crop); setInk(s.ink); state.sample = true; draw(); say('');
  } catch { say('The sample could not be opened. Add a photo instead.', true); }
}

async function useGithub() {
  const user = $('user').value.trim(); if (!user) { $('user').focus(); return; }
  $('fetch').disabled = true; say('Asking GitHub');
  try {
    const p = await profile(user);
    try { await open(p.avatar); } catch { throw new Error('GitHub sent the name but not the picture. Try again, or add a photo.'); }
    $('name').value = p.name; $('value').value = String(p.value); $('unit').value = p.unit;
    if (state.sample) $('motto').value = 'Backed by nothing but commits';
    setCrop({ x: 0.5, y: 0.4, zoom: 1 }); state.sample = false; draw();
    say(`${p.value.toLocaleString('en-US')} ${p.unit}. That is your face value.`);
    state.login = p.login; link();
  } catch (e) { say(e.message, true); }
  $('fetch').disabled = false;
}

// Saving
const fileName = (ext) => `${($('name').value || 'facevalue').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'facevalue'}-${$('only').checked ? 'engraving' : 'note'}.${ext}`;
function save(blob, name) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
async function png() {
  const only = $('only').checked, w = only ? 2000 : design().w * 2, h = only ? 2400 : design().h * 2;
  const svg = state.svg.replace(/<svg ([^>]*)>/, (_, a) => `<svg ${a.replace(/ (width|height)="[^"]*"/g, '')} width="${w}" height="${h}">`);
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })), img = new Image();
  try {
    await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; });
    const cv = Object.assign(document.createElement('canvas'), { width: w, height: h });
    cv.getContext('2d').drawImage(img, 0, 0, w, h);
    return await new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error('empty'))), 'image/png'));
  } finally { URL.revokeObjectURL(url); }
}
const guard = (fn) => async () => { try { await fn(); } catch (e) { if (e.name !== 'AbortError') say('That did not work in this browser. Try saving as SVG.', true); } };
$('svg').onclick = guard(() => save(new Blob([state.svg], { type: 'image/svg+xml' }), fileName('svg')));
$('png').onclick = guard(async () => save(await png(), fileName('png')));
$('print').onclick = guard(async () => {
  const [w, h] = design().mm, across = Math.floor(202 / (w + 2)), down = Math.floor(289 / (h + 2));
  $('sheet').style.gridTemplate = `repeat(${down}, ${h}mm) / repeat(${across}, ${w}mm)`;
  $('sheet').replaceChildren(...Array.from({ length: across * down }, () => Object.assign(new Image(), { src: state.url, alt: '' })));
  await Promise.all([...$('sheet').children].map((i) => i.decode().catch(() => {})));
  window.print();
});
if (navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] }) && matchMedia('(pointer:coarse)').matches) {
  $('share').hidden = false;
  $('share').onclick = guard(async () => navigator.share({ files: [new File([await png()], fileName('png'), { type: 'image/png' })], title: 'My face value' }));
}

// Controls
$('inks').innerHTML = Object.entries(inks).map(([k, c]) => `<label title="${k}" style="background:linear-gradient(115deg,${c.ink} 50%,${c.a} 50% 76%,${c.b} 76%)"><input type="radio" name="ink" value="${k}" aria-label="${k[0].toUpperCase() + k.slice(1)}"></label>`).join('');
$('notes').innerHTML = Object.values(designs).map((d) => `<label><input type="radio" name="design" value="${d.id}"><canvas data-note="${d.id}" width="${Math.round((d.w / d.h) * 184)}" height="184"></canvas>${d.label}</label>`).join('');
$('only').onchange = () => { layout(); draw(); };
$('shuffle').onclick = () => {
  const other = (list, now) => { const rest = list.filter((k) => k !== now); return rest[Math.floor(Math.random() * rest.length)]; };
  $('only').checked = false; setDesign(other(Object.keys(designs), design().id)); setInk(other(Object.keys(inks), chosen('ink'))); layout(); draw();
};
$('form').onsubmit = (e) => e.preventDefault();
for (const id of ['name', 'value', 'unit', 'motto', 'lines', 'weight', 'bend']) $(id).addEventListener('input', draw);
$('zoom').addEventListener('input', () => { state.crop.zoom = +$('zoom').value; draw(); });
document.addEventListener('change', (e) => {
  if (e.target.name === 'shape') state.frame = true;
  if (e.target.name === 'design') $('only').checked = false;
  if (['ink', 'shape', 'design'].includes(e.target.name)) { layout(); draw(); }
});
$('file').onchange = (e) => { useFile(e.target.files[0]); e.target.value = ''; };
$('fetch').onclick = useGithub;
$('user').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); useGithub(); } };
document.querySelectorAll('[data-sample]').forEach((b) => (b.onclick = () => useSample(b.dataset.sample)));

// Moving the photo inside its frame
function nudge(dx, dy) { // in fractions of the frame
  const [, , w, h] = $('only').checked ? [0, 0, 400, 480] : design().face;
  const [iw, ih] = state.size, fit = Math.min(iw / w, ih / h) / state.crop.zoom, cw = w * fit, ch = h * fit;
  const move = (pos, d, crop, full) => (crop < full ? Math.min(1, Math.max(0, pos - (d * crop) / (full - crop))) : pos);
  state.crop.x = move(state.crop.x, dx, cw, iw); state.crop.y = move(state.crop.y, dy, ch, ih); draw();
}
let from = null;
$('grip').onpointerdown = (e) => { from = [e.clientX, e.clientY]; $('grip').setPointerCapture(e.pointerId); };
$('grip').onpointermove = (e) => {
  if (!from) return; const b = $('grip').getBoundingClientRect();
  nudge((e.clientX - from[0]) / b.width, (e.clientY - from[1]) / b.height); from = [e.clientX, e.clientY];
};
$('grip').onpointerup = $('grip').onpointercancel = () => { from = null; };
$('grip').onkeydown = (e) => {
  const d = { ArrowLeft: [-0.04, 0], ArrowRight: [0.04, 0], ArrowUp: [0, -0.04], ArrowDown: [0, 0.04] }[e.key];
  if (d) { e.preventDefault(); nudge(...d); }
};

let depth = 0;
const over = (on) => $('stage').classList.toggle('over', on);
addEventListener('dragenter', (e) => { if (e.dataTransfer?.types.includes('Files')) { depth++; over(true); } });
addEventListener('dragleave', () => { depth = Math.max(0, depth - 1); if (!depth) over(false); });
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => { e.preventDefault(); depth = 0; over(false); useFile(e.dataTransfer.files[0]); });
addEventListener('paste', (e) => { const f = [...(e.clipboardData?.files ?? [])][0]; if (f) useFile(f); });

const asked = new URLSearchParams(location.search), wanted = asked.get('u');
setDesign(Object.hasOwn(designs, asked.get('note') ?? '') ? asked.get('note') : 'treasury');
layout();
useSample('tennyson').then(() => { if (Object.hasOwn(inks, asked.get('ink') ?? '')) { setInk(asked.get('ink')); draw(); } if (wanted) { $('user').value = wanted.slice(0, 80); useGithub(); } });
