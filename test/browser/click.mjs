// Uses the built page the way a person would. Needs Playwright with Chromium.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { chromium } from 'playwright';

const root = new URL('../../', import.meta.url), page0 = readFileSync(new URL('docs/index.html', root));
const server = createServer((_, res) => { res.setHeader('content-type', 'text/html'); res.end(page0); }).listen(0);
const home = `http://127.0.0.1:${server.address().port}/`;
const photo = readFileSync(new URL('samples/chelsea.jpg', root));
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
const page = await context.newPage(), problems = [], outside = [];
page.on('pageerror', (e) => problems.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && problems.push(m.text()));
page.on('request', (r) => /^https?:/.test(r.url()) && !r.url().startsWith(home) && outside.push(r.url()));
const settle = async () => { let a; do { a = await page.evaluate(() => document.body.dataset.ready); await page.waitForTimeout(450); } while (a !== await page.evaluate(() => document.body.dataset.ready)); };
const svg = () => page.evaluate(() => fetch(document.getElementById('note').src).then((r) => r.text()));
const status = () => page.textContent('#status');
const step = async (name, fn) => { await fn(); console.log('ok', name); };

await page.goto(home); await page.waitForFunction(() => document.body.dataset.ready); await settle();

await step('opens with a finished note', async () => assert.match(await svg(), /Bank of Alfred Tennyson/));
await step('adding a photo replaces the poet', async () => {
  await page.setInputFiles('#file', { name: 'me.jpg', mimeType: 'image/jpeg', buffer: photo }); await settle();
  assert.match(await svg(), /one hundred faces from the Bank of Your Name/); assert.match(await status(), /Drag/);
});
await step('typing changes the words, and cannot add markup', async () => {
  await page.fill('#name', 'Ada <b>"x"</b>'); await page.fill('#value', '1234'); await page.fill('#unit', 'ideas'); await settle();
  const s = await svg(); assert.match(s, /one thousand two hundred and thirty-four ideas/); assert.doesNotMatch(s, /<b>/);
  await page.fill('#name', 'Ada');
});
await step('dragging and arrow keys move the photo', async () => {
  await settle(); const a = await svg(), b = await page.locator('#grip').boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.mouse.move(b.x + b.width / 2 + 80, b.y + b.height / 2, { steps: 5 }); await page.mouse.up(); await settle();
  const c = await svg(); assert.notEqual(a, c);
  await page.focus('#grip'); await page.keyboard.press('ArrowLeft'); await settle(); assert.notEqual(c, await svg());
});
await step('every control redraws', async () => {
  for (const id of ['zoom', 'lines', 'weight', 'bend']) { const a = await svg(); await page.focus('#' + id); for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight'); await settle(); assert.notEqual(a, await svg(), id); }
  const a = await svg(); await page.check('[name=ink][value=violet]', { force: true }); await settle(); assert.notEqual(a, await svg());
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor), 'rgb(43, 24, 71)');
});
await step('a busy background explains itself', async () => {
  await page.check('[name=shape][value=cutout]', { force: true }); await settle(); assert.equal(await page.isVisible('#shapehint'), true);
  await page.check('[name=shape][value=oval]', { force: true }); await settle(); assert.equal(await page.isVisible('#shapehint'), false);
});
const download = async (id) => { const [d] = await Promise.all([page.waitForEvent('download'), page.click(id)]); return [d.suggestedFilename(), readFileSync(await d.path())]; };
await step('every note can be picked, has a preview and matches its paper', async () => {
  for (const [id, w, h] of [['upright', 700, 1400], ['bond', 1600, 800], ['midnight', 1600, 700], ['town', 1200, 860], ['poster', 1600, 700]]) {
    const a = await svg(); await page.check(`[name=design][value=${id}]`, { force: true }); await settle();
    const s = await svg(); assert.notEqual(a, s); assert.match(s, new RegExp(`viewBox="0 0 ${w} ${h}"`));
    const b = await page.locator('#stage').boundingBox(); assert.ok(Math.abs(b.width / b.height - w / h) < 0.02, id);
  }
  await page.waitForTimeout(3000);
  const painted = await page.evaluate(() => [...document.querySelectorAll('#notes canvas')].map((c) => new Set(c.getContext('2d').getImageData(0, 0, c.width, c.height).data).size));
  assert.ok(painted.length === 6 && painted.every((n) => n > 40), painted.join());
  const before = await svg(); await page.click('#shuffle'); await settle(); assert.notEqual(before, await svg());
  await page.check('[name=ink][value=violet]', { force: true }); await page.check('[name=design][value=treasury]', { force: true }); await settle();
});
await step('saves SVG and a full size PNG', async () => {
  const [n, s] = await download('#svg'); assert.equal(n, 'ada-note.svg'); assert.match(s.toString(), /^<svg /);
  const [m, p] = await download('#png'); assert.equal(m, 'ada-note.png'); assert.deepEqual([p.readUInt32BE(16), p.readUInt32BE(20)], [3200, 1400]); assert.ok(p.length > 300000);
});
await step('just the engraving', async () => {
  await page.check('#only'); await settle(); const [n, p] = await download('#png'); assert.equal(n, 'ada-engraving.png'); assert.equal(p.readUInt32BE(16), 2000); assert.equal(await page.isVisible('#print'), false);
  await page.uncheck('#only'); await settle();
});
await step('a sheet of each note fits one A4 page', async () => {
  for (const [id, count] of [['treasury', 4], ['upright', 4], ['bond', 3], ['midnight', 4], ['town', 8], ['poster', 4]]) {
    await page.check(`[name=design][value=${id}]`, { force: true }); await settle();
    await page.evaluate(() => { window.printed = false; window.print = () => { window.printed = true; }; }); await page.click('#print'); await page.waitForFunction(() => window.printed);
    assert.equal(await page.locator('#sheet img').count(), count, id);
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true }); assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) ?? []).length, 1, id);
  }
});
await step('files that are not pictures get a clear answer', async () => {
  await page.setInputFiles('#file', { name: 'a.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') }); assert.match(await status(), /not a picture/);
  await page.setInputFiles('#file', { name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('x') }); await page.waitForFunction(() => /cannot open/.test(document.getElementById('status').textContent));
});
await step('nothing left the device so far', async () => assert.deepEqual(outside, []));

const cors = { 'access-control-allow-origin': '*' };
await context.route('https://api.github.com/**', (r) => { const u = r.request().url();
  if (u.includes('nobody')) return r.fulfill({ status: 404, headers: cors, json: {} });
  return r.fulfill({ headers: cors, json: u.includes('/repos') ? [{ fork: false, stargazers_count: 1200 }, { fork: true, stargazers_count: 9 }] : { login: 'octocat', name: 'The Octocat', avatar_url: 'https://avatars.githubusercontent.com/u/1?v=4', followers: 1, public_repos: 2 } }); });
await context.route('https://avatars.githubusercontent.com/**', (r) => r.fulfill({ headers: cors, contentType: 'image/jpeg', body: photo }));
await step('a GitHub name fills in the note', async () => {
  await page.fill('#user', 'octocat'); await page.press('#user', 'Enter'); await page.waitForFunction(() => /face value/.test(document.getElementById('status').textContent)); await settle();
  assert.match(await svg(), /one thousand two hundred stars from the Bank of The Octocat/); assert.match(page.url(), /\?u=octocat&note=poster&ink=violet$/);
  await page.fill('#user', 'nobody'); await page.click('#fetch'); await page.waitForFunction(() => /no user called nobody/.test(document.getElementById('status').textContent));
});
await step('a shared link opens that person', async () => {
  await page.goto(home + '?u=octocat&note=town&ink=rose'); await page.waitForFunction(() => /face value/.test(document.getElementById('status').textContent)); await settle(); const s = await svg(); assert.match(s, /Octocat/); assert.match(s, /viewBox="0 0 1200 860"/);
});
await step('fits a phone', async () => { for (const width of [320, 390, 768]) { await page.setViewportSize({ width, height: 800 }); assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width); } });
assert.deepEqual(problems, []);
await browser.close(); server.close(); console.log('all good');
