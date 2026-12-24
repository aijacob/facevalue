import test from 'node:test';
import assert from 'node:assert/strict';
import { engrave, engravingSvg } from '../src/index.js';
import { thin } from '../src/engrave.js';
import { area, picture, sample } from './helpers.js';

test('darker parts of a picture get more ink', () => {
  const e = engrave(picture(400, 480, (x) => x), { shape: 'full', hatch: false, relief: 0, angle: 0, detail: 0 });
  const by = [0, 0, 0, 0];
  for (const p of e.layers[0].d.split('M').slice(1)) {
    const n = p.match(/-?\d+/g).map(Number); let x = n[0], y = n[1]; const pts = [[x, y]];
    for (let i = 2; i + 1 < n.length; i += 2) pts.push([x += n[i], y += n[i + 1]]);
    for (let k = 0; k < 4; k++) { // line thickness in the middle of each quarter
      const at = 500 + k * 1000, ys = [];
      for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[0] - at) * (b[0] - at) < 0) ys.push(a[1] + ((at - a[0]) / (b[0] - a[0])) * (b[1] - a[1])); }
      if (ys.length === 2) by[k] += Math.abs(ys[0] - ys[1]);
    }
  }
  assert.ok(by[0] > by[1] && by[1] > by[2] && by[2] > by[3], by.join(' '));
});

test('more weight means more ink, and it never fills in solid', () => {
  const img = sample('tennyson'), ink = (w) => engrave(img, { ink: w }).layers.reduce((s, l) => s + area(l.d), 0);
  const light = ink(0), heavy = ink(1);
  assert.ok(heavy > light * 1.2, `${light} ${heavy}`);
  const black = engrave(picture(200, 240, (x, y) => (x + y) / 40), { shape: 'full', hatch: false });
  assert.ok(area(black.layers[0].d) < 400 * 480 * 0.75);
});

test('blank, tiny and transparent pictures do not break it', () => {
  for (const img of [picture(50, 60, () => 1), picture(50, 60, () => 0), picture(1, 1, () => 0.5), { data: new Uint8ClampedArray(400), width: 10, height: 10 }])
    for (const shape of ['oval', 'cutout', 'full']) assert.doesNotMatch(engravingSvg(img, { shape }), /NaN|undefined|Infinity/);
});

test('a plain background is removed and a busy one falls back to the oval', () => {
  const ball = picture(400, 480, (x, y) => (Math.hypot(x - 0.5, (y - 0.5) * 1.2) < 0.3 ? 0.3 : 0.9));
  const cut = engrave(ball, { shape: 'cutout' });
  assert.equal(cut.shape, 'cutout');
  assert.ok(cut.outline.length > 100);
  assert.equal(engrave(sample('chelsea'), { shape: 'cutout' }).shape, 'oval');
});

test('lines stay inside the picture', () => {
  for (const l of engrave(sample('chelsea'), { shape: 'full', relief: 1 }).layers) for (const p of l.d.split('M').slice(1)) {
    const [x, y] = p.match(/-?\d+/g).map(Number);
    assert.ok(x >= -40 && x <= 4040 && y >= -40 && y <= 4840, `${x} ${y}`);
  }
});

test('thinning keeps the corners', () => {
  assert.deepEqual(thin([[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], 0.01), [[0, 0], [2, 0], [2, 2]]);
});
