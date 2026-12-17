// Local preview: light and dark README at GitHub's width.
//   node profile/preview.mjs            -> writes profile/preview/index.html and serves it
//   node profile/preview.mjs --inline f -> writes one self-contained html file (images embedded)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { ROOT } from './lib/data.mjs';
import { readmeHtml } from './lib/readme.mjs';
import { buildAll } from './render.mjs';

const WIDTH = 880; // approximate width of the README column on github.com
const { plan } = await buildAll();

function page(src) {
  const panel = (mode) => `<section class="gh ${mode}"><h2>${mode === 'light' ? 'Light mode' : 'Dark mode'}</h2><div class="readme">${readmeHtml(plan, (slug, th) => src(slug, th), mode)}</div></section>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Profile README preview</title>
<style>
body{margin:0;font:14px/1.5 system-ui,sans-serif;background:#8b949e;color:#1f2328}
main{display:flex;flex-wrap:wrap;gap:24px;justify-content:center;padding:24px}
.gh{width:${WIDTH}px;max-width:100%;box-sizing:border-box;padding:24px;border-radius:8px}
.gh h2{margin:0 0 16px;font-size:14px;font-weight:600;opacity:.7}
.light{background:#fff;color:#1f2328}.dark{background:#0d1117;color:#e6edf3}
.readme img{max-width:100%;vertical-align:middle}
.note{width:100%;text-align:center;color:#fff;font-size:13px}
</style></head><body><main><p class="note">Cards shown at ${WIDTH}px, the approximate width of a GitHub README. Animations loop every 10 to 14 seconds.</p>${panel('light')}${panel('dark')}</main></body></html>`;
}

const inline = process.argv.indexOf('--inline');
if (inline > -1) {
  const out = process.argv[inline + 1];
  const uri = (slug, th) => 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(ROOT, `profile/cards/${slug}-${th}.svg`)).toString('base64');
  fs.writeFileSync(out, page((s, t) => uri(s, t)));
  console.log('Wrote', out);
} else {
  fs.mkdirSync(path.join(ROOT, 'profile/preview'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'profile/preview/index.html'), page((s, t) => `../cards/${s}-${t}.svg`));
  const types = { '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml' };
  const root = path.join(ROOT, 'profile');
  const port = Number(process.env.PORT || 4173);
  http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p === '/') { res.writeHead(302, { Location: '/preview/' }); return res.end(); }
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(root, p);
    if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  }).listen(port, () => console.log(`Preview: http://localhost:${port}/`));
}
