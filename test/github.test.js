import test from 'node:test';
import assert from 'node:assert/strict';
import { profile } from '../src/index.js';

const reply = (status, body) => ({ status, ok: status < 400, json: async () => body });
const fake = (user, pages) => async (url) => {
  if (!url.includes('/repos')) return reply(200, user);
  return reply(200, pages[Number(new URL(url).searchParams.get('page')) - 1] ?? []);
};
const user = { login: 'ada', name: null, avatar_url: 'https://avatars.githubusercontent.com/u/1?v=4', followers: 3, public_repos: 2 };

test('adds up stars over pages and skips forks', async () => {
  const full = Array.from({ length: 100 }, () => ({ fork: false, stargazers_count: 2 }));
  const p = await profile('https://github.com/ada/', { fetch: fake(user, [full, [{ fork: false, stargazers_count: 1 }, { fork: true, stargazers_count: 999 }]]) });
  assert.equal(p.value, 201); assert.equal(p.unit, 'stars'); assert.equal(p.name, 'ada'); assert.match(p.avatar, /\?v=4&s=800$/);
});
test('falls back to followers, then repositories', async () => {
  assert.equal((await profile('@ada', { fetch: fake(user, [[]]) })).unit, 'followers');
  assert.equal((await profile('ada', { fetch: fake({ ...user, followers: 0, public_repos: 1 }, [[]]) })).unit, 'repo');
});
test('explains what went wrong', async () => {
  await assert.rejects(profile('../etc'), /does not look like/);
  await assert.rejects(profile('ada', { fetch: async () => reply(404) }), /no user called ada/);
  await assert.rejects(profile('ada', { fetch: async () => reply(403) }), /limiting/);
  await assert.rejects(profile('ada', { fetch: async () => { throw new Error('x'); } }), /Could not reach/);
});
