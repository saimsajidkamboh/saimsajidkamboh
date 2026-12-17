// Checks every SVG in profile/cards/ and the README that points to them.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { DOMParser } from '@xmldom/xmldom';
import { ROOT } from './lib/data.mjs';

const dir = path.join(ROOT, 'profile/cards');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.svg')).sort();
let bad = 0;
const fail = (f, msg) => { bad++; console.log(`  FAIL ${f}: ${msg}`); };

for (const f of files) {
  const svg = fs.readFileSync(path.join(dir, f), 'utf8');
  let doc;
  try {
    doc = new DOMParser({ onError: (lvl, msg) => { throw new Error(msg); } }).parseFromString(svg, 'image/svg+xml');
  } catch (e) { fail(f, 'not well-formed XML: ' + e.message); continue; }
  const root = doc.documentElement;
  if (root.nodeName !== 'svg') fail(f, 'root is not <svg>');
  if (!root.getAttribute('viewBox')) fail(f, 'missing viewBox');
  if (/<script|<foreignObject|\son[a-z]+=|:hover|@import|xlink:href|\shref=/.test(svg)) fail(f, 'contains script, hover, import or link');
  const plain = svg.replace(/data:[^)'"]+/g, 'data:').replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, '');
  if (/(https?:)?\/\/[^"'\s)]+|url\((?!data:|#)/.test(plain)) fail(f, 'references an outside file');
  if (/<text/.test(svg) && !/font\/woff2;base64/.test(svg)) fail(f, 'text without an embedded font');
  if (!/prefers-reduced-motion:no-preference/.test(svg)) fail(f, 'animation is not gated by prefers-reduced-motion');
  if (!/<title>/.test(svg)) fail(f, 'missing <title>');
  try { const m = await sharp(Buffer.from(svg)).metadata(); if (!m.width) fail(f, 'could not be read as an image'); } catch (e) { fail(f, 'renderer rejected it: ' + e.message); }
  const kb = (Buffer.byteLength(svg) / 1024).toFixed(0);
  console.log(`  ok   ${f.padEnd(24)} ${String(kb).padStart(4)} KB`);
}

const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
const refs = [...readme.matchAll(/(?:src|srcset)="([^"]+)"/g)].map((m) => m[1]);
for (const r of refs) if (!fs.existsSync(path.join(ROOT, r))) fail('README.md', `missing file ${r}`);
for (const m of readme.matchAll(/<img (?![^>]*alt="[^"]+")[^>]*>/g)) fail('README.md', 'image without alt text');
console.log(`  README.md: ${refs.length} image references, ${(readme.match(/<picture>/g) || []).length} pictures`);
console.log(bad ? `\n${bad} problem(s) found.` : `\nAll ${files.length} SVGs and the README passed.`);
process.exit(bad ? 1 : 0);
