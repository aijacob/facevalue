import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';
import { decode } from '../src/decode.js';
import { root } from './helpers.js';

const bin = fileURLToPath(new URL('bin/facevalue.js', root)), photo = fileURLToPath(new URL('samples/chelsea.jpg', root));
const dir = mkdtempSync(join(tmpdir(), 'facevalue-'));
const run = (...args) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: dir });

test('saves a note next to where you run it', () => {
  const r = run(photo, '--name', 'Chelsea', '--value', '9', '--unit', 'lives');
  assert.equal(r.status, 0, r.stderr);
  assert.match(readFileSync(join(dir, 'chelsea-note.svg'), 'utf8'), /nine lives from the Bank of Chelsea/);
});
test('saves only the engraving into a new folder', () => {
  assert.equal(run(photo, '--engraving', '--color', '#aa0000', '-o', 'new/cat.svg').status, 0);
  assert.match(readFileSync(join(dir, 'new/cat.svg'), 'utf8'), /fill="#aa0000"/);
});
test('saves every note at once', () => {
  assert.equal(run(photo, '--all', '-o', 'set/cat.svg').status, 0);
  assert.equal(readdirSync(join(dir, 'set')).length, 6);
});
test('mistakes get a plain sentence, not a stack trace', () => {
  writeFileSync(join(dir, 'fake.jpg'), 'hello'); writeFileSync(join(dir, 'cut.jpg'), readFileSync(photo).subarray(0, 400));
  for (const [args, say] of [[['nope.jpg'], /Cannot open/], [['fake.jpg'], /Only JPG and PNG/], [['cut.jpg'], /damaged/], [[photo, '--ink', 'pink'], /--ink can be/], [[photo, '--note', 'dollar'], /--note can be/], [[photo, '--all', '--engraving'], /not both/], [[photo, '--zoom', ''], /--zoom needs/], [[photo, '--color', 'red"/>'], /hex/], [['--nope'], /Unknown option/]]) {
    const r = run(...args); assert.equal(r.status, 1, args.join(' ')); assert.match(r.stderr, say); assert.doesNotMatch(r.stderr, /\n\s+at /);
  }
});
test('phone photos are turned the right way up', () => {
  const data = Buffer.alloc(16 * 8 * 4, 255); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) data.fill(0, (y * 16 + x) * 4, (y * 16 + x) * 4 + 3); // left half black
  const plain = Buffer.from(jpeg.encode({ data, width: 16, height: 8 }, 95).data);
  const exif = Buffer.from('ffe1002245786966000049492a00080000000100120103000100000006000000' + '00000000', 'hex');
  const img = decode(Buffer.concat([plain.subarray(0, 2), exif, plain.subarray(2)]));
  assert.deepEqual([img.width, img.height], [8, 16]);
  assert.ok(img.data[(1 * 8 + 4) * 4] < 60 && img.data[(14 * 8 + 4) * 4] > 200, 'left becomes top');
});
test('reads PNG', () => {
  const p = new PNG({ width: 2, height: 1 }); p.data.set([1, 2, 3, 255, 4, 5, 6, 128]);
  assert.deepEqual([...decode(PNG.sync.write(p)).data], [1, 2, 3, 255, 4, 5, 6, 128]);
});
