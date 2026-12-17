// Draws every card twice (light and dark) into profile/cards/ and writes README.md.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, loadConfig, loadData, photoGrid } from './lib/data.mjs';
import { THEMES } from './lib/theme.mjs';
import * as K from './lib/cards.mjs';
import { readmeHtml } from './lib/readme.mjs';

export async function buildAll() {
  const cfg = loadConfig(), data = loadData();
  const grid = await photoGrid(cfg);
  const list = []; // {slug, make}
  const plan = [];
  const add = (slug, alt, width, make, href) => { const e = { slug, alt, width, make, href }; list.push(e); return e; };

  plan.push([add('header', `${cfg.name}, ${cfg.role}, ${cfg.location}`, '100%', (a) => K.header({ ...a, grid }))]);
  plan.push([add('about', 'About me, written as a git log: ' + cfg.about.map((r) => r.message).join('; '), '100%', K.about)]);
  plan.push([add('stack', 'Stack: ' + cfg.stack.map((s) => s.name).join(', '), '100%', K.stack)]);
  plan.push([
    add('stats', 'GitHub stats: commits, pull requests, issues, stars and repositories as towers of blocks', '49%', K.stats),
    add('languages', 'Languages: share of code per language on a 10 by 10 grid', '49%', K.languages),
  ]);
  plan.push([add('streak', 'Contribution graph for the last year with the longest streak highlighted, plus total contributions, current streak and longest streak', '100%', K.streak)]);
  plan.push([add('projects', 'Projects', '100%', K.projectsHeading)]);
  for (let i = 0; i < cfg.projects.length; i += 2) {
    plan.push(cfg.projects.slice(i, i + 2).map((p, j) => add(`project-${i + j + 1}`, `Project: ${p.name}. ${p.description || ''}`.trim(), '49%', (a) => K.project({ ...a, index: i + j }), p.url)));
  }
  plan.push(cfg.links.map((l, i) => add(`link-${i + 1}`, `${l.label}: ${l.text}`, '23%', (a) => K.link({ ...a, index: i }), l.url)));
  plan.push([add('footer', 'git push origin main. Everything up-to-date.', '100%', K.footer)]);

  const out = path.join(ROOT, 'profile/cards');
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const files = {};
  for (const e of list) {
    for (const name of ['light', 'dark']) {
      const card = e.make({ cfg, data, theme: THEMES[name] });
      const svg = await card.build();
      files[`${e.slug}-${name}`] = svg;
      fs.writeFileSync(path.join(out, `${e.slug}-${name}.svg`), svg);
    }
  }
  const src = (slug, theme) => `profile/cards/${slug}-${theme}.svg`;
  const readme = readmeHtml(plan, src, 'picture') + '\n';
  fs.writeFileSync(path.join(ROOT, 'README.md'), readme);
  return { cfg, data, plan, files, readme };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const r = await buildAll();
  console.log(`Rendered ${Object.keys(r.files).length} SVGs (${r.data.real ? 'real data' : 'sample data'}) and README.md`);
}
