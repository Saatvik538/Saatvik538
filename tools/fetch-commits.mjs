// Downloads the list of public commits authored by one GitHub user and saves
// it to data/commits.json. Uses GitHub's commit search, which covers the
// default branch of every public repository.
//
//   GITHUB_TOKEN=... node fetch-commits.mjs
import { writeFileSync } from 'node:fs';
import { profile } from './content.mjs';

const token = process.env.GITHUB_TOKEN;
const headers = {
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': 'profile-readme-tools',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function search(query, page) {
  const url = `https://api.github.com/search/commits?q=${encodeURIComponent(query)}&sort=author-date&order=asc&per_page=100&page=${page}`;
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers });
    if (res.ok) {
      const body = await res.json();
      if (body.incomplete_results) throw new Error('GitHub returned incomplete search results; try again later');
      return body;
    }
    // The search API allows a limited number of requests a minute.
    if ((res.status === 403 || res.status === 429) && attempt < 4) {
      await sleep(20000 * attempt);
      continue;
    }
    throw new Error(`GitHub search failed: ${res.status} ${await res.text()}`);
  }
}

// Search returns at most 1000 results per query, so a date range holding
// more than that is split in two.
async function fetchRange(from, to) {
  const query = `author:${profile.login} author-date:${from}..${to}`;
  const first = await search(query, 1);
  if (first.total_count > 1000) {
    const a = Date.parse(from);
    const b = Date.parse(to);
    if (b - a < 86400000) throw new Error(`More than 1000 commits on ${from}`);
    const mid = new Date(a + Math.floor((b - a) / 2 / 86400000) * 86400000).toISOString().slice(0, 10);
    const next = new Date(Date.parse(mid) + 86400000).toISOString().slice(0, 10);
    return [...(await fetchRange(from, mid)), ...(await fetchRange(next, to))];
  }
  const items = [...first.items];
  for (let page = 2; items.length < first.total_count; page++) {
    const more = (await search(query, page)).items;
    if (more.length === 0) break;
    items.push(...more);
  }
  return items;
}

// Two days ahead, so commits made today count in every time zone.
const until = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
const items = await fetchRange('2008-01-01', until);
const skip = new Set(profile.skipRepos.map((r) => r.toLowerCase()));
const seen = new Set();
const commits = items
  // Private repositories never appear in the graphics, whatever the token can see.
  .filter((c) => !c.repository.private && !skip.has(c.repository.full_name.toLowerCase()))
  .filter((c) => !seen.has(c.sha) && seen.add(c.sha))
  .map((c) => ({ repo: c.repository.full_name, date: c.commit.author.date }))
  .sort((a, b) => Date.parse(a.date) - Date.parse(b.date) || a.repo.localeCompare(b.repo));

if (commits.length === 0) throw new Error('No public commits found; keeping the existing data');
const out = new URL('./data/commits.json', import.meta.url);
writeFileSync(out, `[\n${commits.map((c) => JSON.stringify(c)).join(',\n')}\n]\n`);
console.log(`${commits.length} public commits in ${new Set(commits.map((c) => c.repo)).size} repositories`);
