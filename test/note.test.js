import test from 'node:test';
import assert from 'node:assert/strict';
import { note, compose, designs, inks, words } from '../src/index.js';
import { picture } from './helpers.js';

const img = picture(80, 96, (x, y) => (x + y) / 2);
const quick = { engraving: { lines: 60 } };

test('the same words give the same note and a new name gives a new one', () => {
  const a = note(img, { name: 'Ada', ...quick });
  assert.equal(a, note(img, { name: 'Ada', ...quick }));
  assert.notEqual(a.length, note(img, { name: 'Ida', ...quick }).length);
});

test('every note in every ink draws clean SVG with balanced tags', () => {
  for (const design of Object.keys(designs)) for (const ink of Object.keys(inks)) {
    const s = note(img, { name: 'Ada', design, ink, ...quick });
    assert.doesNotMatch(s, /NaN|undefined|Infinity/);
    const open = (s.match(/<(g|clipPath|defs|linearGradient|svg|text)(?=[ >])/g) ?? []).length, close = (s.match(/<\/(g|clipPath|defs|linearGradient|svg|text)>/g) ?? []).length;
    assert.equal(open, close);
  }
});

test('it always says it is not money', () => {
  // Spelled out as live text when the name has no outlines, and always in the outlines of its own line
  for (const design of Object.keys(designs)) assert.match(designs[design].draw.toString(), /DISCLAIMER|NOT LEGAL TENDER/, design);
  const label = note(img, { name: 'Ada', value: 5, unit: 'stars', ...quick }).match(/aria-label="([^"]+)"/)[1];
  assert.equal(label, 'A fictional banknote for five stars from the Bank of Ada');
});

test('text from strangers cannot add markup', () => {
  const bad = '"><script>alert(1)</script>漢';
  for (const design of Object.keys(designs)) {
    const s = note(img, { name: bad, unit: bad, motto: bad, title: bad, value: bad, design, ...quick });
    assert.doesNotMatch(s, /<script/i);
    assert.doesNotMatch(s, /="[^"]*">alert/);
  }
});

test('odd values still fit', () => {
  for (const design of Object.keys(designs)) for (const value of ['', 0, 1, 1234567890, '∞', '-5', '3.5', 'IOU'])
    for (const [name, unit] of [['Ada', 'stars'], ['محمد', ''], ['W'.repeat(80), 'W'.repeat(80)]]) assert.doesNotMatch(note(img, { value, name, unit, design, ...quick }), /NaN|undefined/, `${design} ${value}`);
});

test('each note has its own size and frame, and an unknown one falls back', () => {
  for (const d of Object.values(designs)) {
    const n = compose(img, { design: d.id, ...quick });
    assert.deepEqual([n.width, n.height, n.shape], [d.w, d.h, d.shape]);
    assert.ok(Math.abs(d.w / d.h - d.mm[0] / d.mm[1]) < 0.01, `${d.id} would print stretched`);
    assert.ok(d.face[0] >= 0 && d.face[0] + d.face[2] <= d.w && d.face[1] >= 0 && d.face[1] + d.face[3] <= d.h);
  }
  assert.equal(compose(img, { design: 'constructor', ...quick }).width, 1600);
});

test('numbers in words', () => {
  assert.equal(words(0), 'zero');
  assert.equal(words(42), 'forty-two');
  assert.equal(words(1850), 'one thousand eight hundred and fifty');
  assert.equal(words(1000001), 'one million and one');
  assert.equal(words(-1), '');
});
