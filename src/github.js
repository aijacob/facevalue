/** Read what a note needs from a public GitHub profile. */
export async function profile(user, { fetch: get = globalThis.fetch, token } = {}) {
  const login = String(user).trim().replace(/^@|^https?:\/\/(www\.)?github\.com\//gi, '').replace(/\/.*$/, '');
  if (!/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(login)) throw new Error('That does not look like a GitHub username.');
  const headers = { accept: 'application/vnd.github+json', ...(token ? { authorization: `Bearer ${token}` } : {}) };
  const api = async (path) => {
    let res;
    try { res = await get(`https://api.github.com/${path}`, { headers }); } catch { throw new Error('Could not reach GitHub. Check your connection and try again.'); }
    if (res.status === 404) throw new Error(`GitHub has no user called ${login}.`);
    if (res.status === 403 || res.status === 429) throw new Error('GitHub is limiting requests from your network. Try again in an hour, or add a photo instead.');
    if (!res.ok) throw new Error(`GitHub answered with an error (${res.status}). Try again in a moment.`);
    return res.json();
  };
  const u = await api(`users/${login}`);
  let stars = 0;
  for (let page = 1; page <= 10; page++) {
    const repos = await api(`users/${login}/repos?per_page=100&page=${page}`);
    for (const r of repos) if (!r.fork) stars += r.stargazers_count;
    if (repos.length < 100) break;
  }
  const [value, unit] = stars ? [stars, 'star'] : u.followers ? [u.followers, 'follower'] : [u.public_repos ?? 0, 'repo'];
  return { login: u.login, name: u.name || u.login, avatar: `${u.avatar_url}${u.avatar_url.includes('?') ? '&' : '?'}s=800`, value, unit: value === 1 ? unit : unit + 's' };
}
