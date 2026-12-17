// Reads public data from the GitHub GraphQL API and saves it to profile/data/github.json.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, loadConfig } from './lib/data.mjs';

const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('GITHUB_TOKEN is not set: skipping the fetch. The cards will use sample data.');
  process.exit(0);
}

const cfg = loadConfig();
const login = cfg.username;

async function gql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-cards' },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(`GraphQL error: ${JSON.stringify(json.errors || json.message)}`);
  return json.data;
}

try {
  const first = await gql(`query($login:String!){ user(login:$login){ createdAt } }`, { login });
  const startYear = new Date(first.user.createdAt).getUTCFullYear();
  const thisYear = new Date().getUTCFullYear();
  // contributionsCollection spans at most one year per query, so ask once per year for commit totals
  let yearly = '';
  for (let y = startYear; y <= thisYear; y++) {
    yearly += `c${y}: contributionsCollection(from:"${y}-01-01T00:00:00Z", to:"${y}-12-31T23:59:59Z"){ totalCommitContributions }\n`;
  }
  const q = `query($login:String!){ user(login:$login){
    name createdAt
    followers{ totalCount }
    pullRequests{ totalCount }
    issues{ totalCount }
    repositories(ownerAffiliations:OWNER, isFork:false, privacy:PUBLIC, first:100, orderBy:{field:PUSHED_AT, direction:DESC}){
      totalCount
      nodes{ name description url stargazerCount primaryLanguage{ name }
        repositoryTopics(first:6){ nodes{ topic{ name } } }
        languages(first:10, orderBy:{field:SIZE, direction:DESC}){ edges{ size node{ name } } } }
    }
    contributionsCollection{ contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount } } } }
    ${yearly}
  } }`;
  const u = (await gql(q, { login })).user;
  const commits = Object.keys(u).filter((k) => /^c\d{4}$/.test(k)).reduce((s, k) => s + u[k].totalCommitContributions, 0);
  const repos = u.repositories.nodes;
  const langs = new Map();
  for (const r of repos) for (const e of r.languages.edges) langs.set(e.node.name, (langs.get(e.node.name) || 0) + e.size);
  const days = u.contributionsCollection.contributionCalendar.weeks.flatMap((w) => w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount })));
  const out = {
    login,
    stats: {
      commits,
      prs: u.pullRequests.totalCount,
      issues: u.issues.totalCount,
      stars: repos.reduce((s, r) => s + r.stargazerCount, 0),
      repos: u.repositories.totalCount,
      followers: u.followers.totalCount,
    },
    languages: [...langs].map(([name, size]) => ({ name, size })).sort((a, b) => b.size - a.size),
    repos: repos.map((r) => ({ name: r.name, description: r.description, url: r.url, stars: r.stargazerCount, language: r.primaryLanguage?.name || '', topics: r.repositoryTopics.nodes.map((n) => n.topic.name) })),
    days,
  };
  fs.mkdirSync(path.join(ROOT, 'profile/data'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'profile/data/github.json'), JSON.stringify(out));
  console.log(`Saved ${days.length} days, ${repos.length} repos, ${commits} commits.`);
} catch (err) {
  console.error(String(err.message || err));
  process.exit(1);
}
