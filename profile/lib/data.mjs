import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { mulberry32 } from './theme.mjs';

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const loadConfig = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'profile/config.json'), 'utf8'));

const iso = (d) => d.toISOString().slice(0, 10);
const utc = (s) => new Date(s + 'T00:00:00Z');
export const fmtDate = (s) => { const d = utc(s); return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`; };
export const fmtNum = (n) => Math.round(n).toLocaleString('en-US');

function sampleData() {
  const rnd = mulberry32(2020);
  const today = new Date(); today.setUTCHours(0, 0, 0, 0);
  const start = new Date(today); start.setUTCDate(start.getUTCDate() - 364); start.setUTCDate(start.getUTCDate() - start.getUTCDay());
  const days = [];
  for (let d = new Date(start), i = 0; d <= today; d.setUTCDate(d.getUTCDate() + 1), i++) {
    const week = Math.floor(i / 7);
    const busy = 0.35 + 0.35 * Math.sin(week / 6) ** 2;
    let c = rnd() < busy ? 1 + Math.floor(rnd() * rnd() * 14) : 0;
    if (i > 150 && i < 176) c = Math.max(c, 1 + Math.floor(rnd() * 5)); // a visible streak
    days.push({ date: iso(d), count: c });
  }
  return {
    real: false,
    stats: { commits: 842, prs: 37, issues: 12, stars: 29, repos: 18, followers: 24 },
    languages: [{ name: 'Dart', size: 520 }, { name: 'Python', size: 240 }, { name: 'JavaScript', size: 150 }, { name: 'HTML', size: 60 }, { name: 'CSS', size: 30 }],
    repos: [],
    days,
  };
}

export function loadData() {
  const f = path.join(ROOT, 'profile/data/github.json');
  if (fs.existsSync(f)) {
    try {
      const j = JSON.parse(fs.readFileSync(f, 'utf8'));
      if (j && j.stats && j.days?.length) return { real: true, ...j };
    } catch { /* fall through to sample */ }
  }
  return sampleData();
}

export function streaks(days) {
  let best = { len: 0, s: -1, e: -1 }, run = 0, s0 = 0;
  days.forEach((d, i) => {
    if (d.count > 0) { if (!run) s0 = i; run++; if (run > best.len) best = { len: run, s: s0, e: i }; } else run = 0;
  });
  let e = days.length - 1;
  if (e >= 0 && days[e].count === 0) e--; // today may not have a contribution yet
  let s = e;
  while (s >= 0 && days[s].count > 0) s--;
  const cur = e >= 0 && days[e].count > 0 ? { len: e - s, s: s + 1, e } : { len: 0, s: -1, e: -1 };
  return { longest: best, current: cur };
}

export function levels(days) {
  const nz = days.map((d) => d.count).filter((c) => c > 0).sort((a, b) => a - b);
  const q = (p) => nz[Math.min(nz.length - 1, Math.floor(nz.length * p))] ?? 0;
  const [a, b, c] = [q(0.25), q(0.5), q(0.75)];
  return days.map((d) => (d.count === 0 ? 0 : d.count <= a ? 1 : d.count <= b ? 2 : d.count <= c ? 3 : 4));
}

// Photo -> 40x40 grid. Returns array of {x,y,t} (t = 0..1 darkness; null = background)
export async function photoGrid(cfg, n = 40) {
  const file = path.join(ROOT, cfg.photo);
  const meta = await sharp(file).metadata();
  const c = cfg.photoCrop || { x: 0, y: 0, size: 1 };
  const size = Math.round(Math.min(meta.width * c.size, meta.height));
  const left = Math.max(0, Math.min(meta.width - size, Math.round(meta.width * c.x)));
  const top = Math.max(0, Math.min(meta.height - size, Math.round(meta.height * c.y)));
  const { data } = await sharp(file).extract({ left, top, width: size, height: size }).flatten({ background: '#fff' })
    .greyscale().resize(n, n, { fit: 'fill', kernel: 'lanczos3' }).sharpen({ sigma: 1.2, m1: 0.5, m2: 2 }).raw().toBuffer({ resolveWithObject: true });
  const lum = Array.from(data);
  // background = near-white cells connected to the border
  const bg = new Array(n * n).fill(false);
  const stack = [];
  for (let i = 0; i < n; i++) stack.push([i, 0], [i, n - 1], [0, i], [n - 1, i]);
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= n || y >= n || bg[y * n + x] || lum[y * n + x] < 236) continue;
    bg[y * n + x] = true;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  // stretch the foreground between its 2nd and 98th percentile so skin, hair and beard separate clearly
  const fg = lum.filter((_, i) => !bg[i]).sort((a, b) => a - b);
  const lo = fg[Math.floor(fg.length * 0.02)] ?? 0, hi = fg[Math.floor(fg.length * 0.98)] ?? 255;
  return lum.map((v, i) => ({ x: i % n, y: Math.floor(i / n), t: bg[i] ? null : 1 - Math.pow(Math.min(1, Math.max(0, (v - lo) / (hi - lo || 1))), 1.15) }));
}
