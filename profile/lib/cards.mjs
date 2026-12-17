import crypto from 'node:crypto';
import { Card, fit, truncate, wrap, CW, esc } from './svg.mjs';
import { mulberry32 } from './theme.mjs';
import { layoutText } from './pixelfont.mjs';
import { drawIcon } from './icons.mjs';
import { fmtDate, fmtNum, levels, streaks, MONTHS } from './data.mjs';

const SQ = 'q';

/* ---------------------------------------------------------------- header */
export function header({ cfg, theme: t, grid }) {
  const c = new Card({ w: 1280, h: 420, theme: t, D: 13, title: `${cfg.name} - ${cfg.role}`, desc: `${cfg.name}, ${cfg.role}, ${cfg.location}. A face and a name drawn as squares like a contribution graph.` });
  c.frame(18);
  const rnd = mulberry32(7);

  // photo: 40x40 grid of rounded squares, empty squares come from a pattern
  const p = 9, s = 7.4, x0 = 40, y0 = 30, n = 40;
  const pid = c.id('e');
  c.defs.push(`<pattern id="${pid}" x="${x0}" y="${y0}" width="${p}" height="${p}" patternUnits="userSpaceOnUse"><rect width="${s}" height="${s}" rx="2" fill="${t.sq[0]}"/></pattern>`);
  c.add(`<rect x="${x0}" y="${y0}" width="${n * p}" height="${n * p}" fill="url(#${pid})"/>`);
  for (const g of grid) {
    if (g.t == null) continue;
    const strength = Math.pow(t.name === 'light' ? g.t : 1 - g.t, 0.9);
    const shade = Math.min(6, Math.max(0, Math.round(strength * 6)));
    c.rect(x0 + g.x * p, y0 + g.y * p, s, s, { rx: 2, anim: 'pop', delay: ((g.x + g.y) / 78) * 1.5, cls: `f${shade}` });
  }

  // name: 5x7 pixel font on a contribution-style grid
  const name = layoutText(cfg.name);
  const gx = 448, gy = 40, avail = 792, rows = 11;
  const pg = Math.max(8, Math.min(16, Math.floor(avail / (name.cols + 3))));
  const cols = Math.floor(avail / pg), sz = pg - 3;
  const startCol = 1, startRow = 2;
  const on = new Map(name.cells.map(([x, y]) => [`${x + startCol},${y + startRow}`, x]));
  const eid = c.id('e');
  c.defs.push(`<pattern id="${eid}" x="${gx}" y="${gy}" width="${pg}" height="${pg}" patternUnits="userSpaceOnUse"><rect width="${sz}" height="${sz}" rx="2.5" fill="${t.sq[0]}"/></pattern>`);
  c.add(`<rect x="${gx}" y="${gy}" width="${cols * pg}" height="${rows * pg}" fill="url(#${eid})"/>`);
  const lit = [], glint = [];
  for (let cy = 0; cy < rows; cy++) {
    for (let cx = 0; cx < cols; cx++) {
      const key = `${cx},${cy}`, isName = on.has(key);
      const r = rnd();
      const lvl = r < 0.55 ? 0 : r < 0.9 ? 1 : 2;
      const x = gx + cx * pg, y = gy + cy * pg;
      if (lvl) c.rect(x, y, sz, sz, { rx: 2.5, anim: 'pop', delay: (cx / cols) * 1.1 + rnd() * 0.15, cls: `${SQ}${lvl}` });
      if (isName) {
        const col = on.get(key);
        lit.push([x, y, 1.3 + col * 0.03]);
        glint.push([x, y, 2.5 + col * 0.04]);
      }
    }
  }
  for (const [x, y, d] of lit) c.rect(x, y, sz, sz, { rx: 2.5, anim: 'pop', delay: d, cls: `${SQ}3` });
  for (const [x, y, d] of glint) c.rect(x, y, sz, sz, { rx: 2.5, fill: '#FFF3EE', anim: 'glint', delay: d });

  const tx = gx;
  c.text(tx, 270, cfg.role, { size: fit(cfg.role, avail, 30), weight: 700, anim: 'fade', delay: 2.7 });
  c.text(tx, 310, cfg.location, { size: 20, fill: t.text2, anim: 'fade', delay: 2.9 });
  c.text(tx, 346, `@${cfg.username}`, { size: 18, fill: t.text2, anim: 'fade', delay: 3.1 });

  // legend
  const ly = 384, lx = 1240;
  c.text(lx, ly + 11, 'More', { size: 13, fill: t.text2, anchor: 'end' });
  const mw = 4 * 13 * CW + 8;
  for (let i = 4; i >= 0; i--) c.rect(lx - mw - 16 - (4 - i) * 17 - 0, ly, 13, 13, { rx: 3, cls: `${SQ}${i}` });
  c.text(lx - mw - 16 - 5 * 17 - 4, ly + 11, 'Less', { size: 13, fill: t.text2, anchor: 'end' });
  return c;
}

/* ----------------------------------------------------------------- about */
export function about({ cfg, theme: t }) {
  const rows = cfg.about, n = rows.length, rowH = 56, top = 112;
  const H = top + (n - 1) * rowH + 52;
  const c = new Card({ w: 1280, h: H, theme: t, D: 11, title: 'About, as a git log', desc: rows.map((r) => r.message + (r.date ? ` (${r.date})` : '')).join('. ') });
  c.frame(16);
  c.text(40, 58, '$ git log --graph --oneline', { size: 19, fill: t.text2, anim: 'fade', delay: 0 });
  const gap = n > 1 ? Math.min(0.8, 2.4 / (n - 1)) : 0;
  if (n > 1) c.rect(62, top, 4, (n - 1) * rowH, { fill: t.sq[2], anim: 'grow', delay: 0.2 });
  rows.forEach((r, i) => {
    const cy = top + i * rowH, d = 0.3 + i * gap;
    const hash = crypto.createHash('sha1').update(r.message + '|' + (r.date || '')).digest('hex').slice(0, 7);
    c.rect(56, cy - 8, 16, 16, { rx: 4, anim: 'pop', delay: d, cls: `${SQ}${i === 0 ? 4 : 3}` });
    c.text(96, cy + 6, hash, { size: 17, fill: t.sq[3], weight: 700, anim: 'fade', delay: d });
    let mx = 96 + 7 * 17 * CW + 18;
    if (i === 0) {
      const bw = 14 * 15 * CW + 20;
      c.rect(mx, cy - 15, bw, 29, { rx: 6, fill: t.sq[3], anim: 'fade', delay: d });
      c.text(mx + 10, cy + 5, '(HEAD -> main)', { size: 15, fill: '#FBF3EC', weight: 700, anim: 'fade', delay: d });
      mx += bw + 14;
    }
    const dateW = r.date ? r.date.length * 15 * CW + 24 : 0;
    const maxW = 1240 - mx - dateW;
    const size = fit(r.message, maxW, 17, 12);
    c.text(mx, cy + 6, truncate(r.message, maxW, size), { size, anim: 'fade', delay: d + 0.05 });
    if (r.date) c.text(1240, cy + 6, r.date, { size: 15, fill: t.text2, anchor: 'end', anim: 'fade', delay: d + 0.05 });
  });
  return c;
}

/* ----------------------------------------------------------------- stack */
export function stack({ cfg, theme: t }) {
  const items = cfg.stack, per = 8, pitch = 150, tile = 138;
  const rows = Math.ceil(items.length / per), H = 84 + rows * pitch + 10;
  const c = new Card({ w: 1280, h: H, theme: t, D: 12, title: 'Stack', desc: `Tools and languages: ${items.map((i) => i.name).join(', ')}.` });
  c.frame(16);
  c.text(40, 54, '$ ls ./stack', { size: 19, fill: t.text2, anim: 'fade', delay: 0 });
  const x0 = (1280 - ((per - 1) * pitch + tile)) / 2;
  items.forEach((it, i) => {
    const x = x0 + (i % per) * pitch, y = 84 + Math.floor(i / per) * pitch;
    c.add(`<g class="flip${c.d(0.1 + i * 0.12)}">`);
    c.rect(x, y, tile, tile, { rx: 14, fill: t.sq[0], stroke: t.border, sw: 1.5 });
    drawIcon(c, it.icon, x + (tile - 52) / 2, y + 24, 52, t.sq[3]);
    c.text(x + tile / 2, y + 112, it.name, { size: fit(it.name, tile - 16, 15), anchor: 'middle' });
    c.add('</g>');
  });
  return c;
}

/* ----------------------------------------------------------------- stats */
export function stats({ data, theme: t }) {
  const st = data.stats;
  const items = [['commits', st.commits], ['PRs', st.prs], ['issues', st.issues], ['stars', st.stars], ['repos', st.repos]];
  const c = new Card({ w: 630, h: 410, theme: t, D: 12, sample: !data.real, title: 'GitHub stats', desc: items.map(([l, v]) => `${l}: ${fmtNum(v)}`).join(', ') + '. Tower heights use a log scale.' });
  c.frame(16);
  c.text(40, 46, '$ stats', { size: 19, fill: t.text2, anim: 'fade', delay: 0 });
  c.text(40, 68, 'tower height: log scale', { size: 13, fill: t.text2 });
  c.sampleLabel();
  const maxV = Math.max(...items.map((i) => i[1]), 1), MB = 8, base = 340, colW = 110;
  c.rect(40, base + 2, 550, 2, { fill: t.border });
  items.forEach(([label, v], i) => {
    const cx = 40 + colW * i + colW / 2;
    const n = v <= 0 ? 0 : Math.max(1, Math.round((Math.log10(v + 1) / Math.log10(maxV + 1)) * MB));
    const d0 = 0.2 + i * 0.25;
    for (let j = 0; j < n; j++) {
      const y = base - (j + 1) * 28 + 4, d = d0 + j * 0.07, k = j === n - 1 ? 4 : 3;
      c.rect(cx - 26, y, 24, 24, { rx: 4, anim: 'drop', delay: d, cls: `${SQ}${k}` });
      c.rect(cx + 2, y, 24, 24, { rx: 4, anim: 'drop', delay: d, cls: `${SQ}${k}` });
    }
    c.text(cx, base - n * 28 - 8, fmtNum(v), { size: 20, weight: 700, anchor: 'middle', anim: 'fade', delay: d0 + n * 0.07 + 0.1 });
    c.text(cx, base + 30, label, { size: 14, fill: t.text2, anchor: 'middle', anim: 'fade', delay: d0 });
  });
  c.text(40, 392, `${fmtNum(st.followers ?? 0)} followers`, { size: 13, fill: t.text2 });
  return c;
}

/* ------------------------------------------------------------- languages */
export function languages({ data, theme: t }) {
  const c = new Card({ w: 630, h: 400, theme: t, D: 12, sample: !data.real, title: 'Languages', desc: 'Share of code by language, one square per percent.' });
  c.frame(16);
  c.text(40, 46, '$ languages', { size: 19, fill: t.text2, anim: 'fade', delay: 0 });
  c.sampleLabel();
  const langs = data.languages || [];
  const total = langs.reduce((s, l) => s + l.size, 0);
  if (!total) { c.text(40, 120, 'No language data yet.', { size: 18, fill: t.text2 }); return c; }
  let entries = langs.slice(0, 4).map((l, i) => ({ name: l.name, size: l.size, fill: t.sq[4 - i], op: 1 }));
  const rest = langs.slice(4).reduce((s, l) => s + l.size, 0);
  if (rest > 0) entries.push({ name: 'Other', size: rest, fill: t.text2, op: 0.5 });
  // largest remainder so the 100 squares add up
  entries.forEach((e) => { e.pct = (e.size / total) * 100; e.cnt = Math.floor(e.pct); e.rem = e.pct - e.cnt; });
  let left = 100 - entries.reduce((s, e) => s + e.cnt, 0);
  [...entries].sort((a, b) => b.rem - a.rem).slice(0, left).forEach((e) => e.cnt++);
  let i = 0;
  for (const e of entries) for (let k = 0; k < e.cnt; k++, i++) {
    const r = Math.floor(i / 10), col = i % 10;
    c.rect(40 + col * 29, 80 + r * 29, 25, 25, { rx: 4, fill: e.fill, op: e.op < 1 ? e.op : undefined, anim: 'pop', delay: i * 0.026 });
  }
  entries.forEach((e, k) => {
    const y = 112 + k * 42, d = 0.4 + k * 0.4;
    c.rect(372, y - 14, 16, 16, { rx: 4, fill: e.fill, op: e.op < 1 ? e.op : undefined, anim: 'fade', delay: d });
    c.text(398, y, e.name, { size: fit(e.name, 120, 17), weight: 700, anim: 'fade', delay: d });
    c.text(590, y, `${e.pct.toFixed(1)}%`, { size: 15, fill: t.text2, anchor: 'end', anim: 'fade', delay: d });
  });
  return c;
}

/* ---------------------------------------------------------------- streak */
export function streak({ data, theme: t }) {
  const days = data.days, lv = levels(days), S = streaks(days);
  const total = days.reduce((s, d) => s + d.count, 0);
  const H = 360;
  const c = new Card({ w: 1280, h: H, theme: t, D: 14, sample: !data.real, title: 'Contribution streak', desc: `${fmtNum(total)} contributions in the last year. Current streak ${S.current.len} days, longest streak ${S.longest.len} days.` });
  c.frame(16);
  c.text(40, 46, '$ contributions --last-year', { size: 19, fill: t.text2, anim: 'fade', delay: 0 });
  c.sampleLabel();
  const px = 16, sz = 13, gx = 70, gy = 128;
  const utc = (s) => Date.parse(s + 'T00:00:00Z');
  const first = utc(days[0].date), startSun = first - new Date(first).getUTCDay() * 86400000;
  const pos = days.map((d) => { const k = Math.round((utc(d.date) - startSun) / 86400000); return { w: Math.floor(k / 7), r: k % 7 }; });
  const weeks = pos[pos.length - 1].w + 1;
  // month labels
  let lastW = -9, lastM = -1;
  days.forEach((d, i) => {
    const m = new Date(utc(d.date)).getUTCMonth();
    if (pos[i].r === 0 && m !== lastM) {
      if (pos[i].w - lastW >= 3) { c.text(gx + pos[i].w * px, gy - 12, MONTHS[m], { size: 12, fill: t.text2 }); lastW = pos[i].w; }
      lastM = m;
    }
  });
  [['Mon', 1], ['Wed', 3], ['Fri', 5]].forEach(([l, r]) => c.text(gx - 10, gy + r * px + 11, l, { size: 12, fill: t.text2, anchor: 'end' }));
  days.forEach((d, i) => {
    c.rect(gx + pos[i].w * px, gy + pos[i].r * px, sz, sz, { rx: 3, anim: 'pop', delay: pos[i].w * 0.022 + pos[i].r * 0.01, cls: `${SQ}${lv[i]}` });
  });
  // longest streak lights up one day at a time
  const L = S.longest;
  if (L.len > 0) {
    const step = Math.min(0.08, 1.4 / L.len);
    for (let i = L.s; i <= L.e; i++) {
      c.rect(gx + pos[i].w * px - 1, gy + pos[i].r * px - 1, sz + 2, sz + 2, { rx: 4, fill: t.sq[4], stroke: t.text, sw: 1.5, anim: 'pop', delay: 1.9 + (i - L.s) * step });
    }
  }
  // legend
  const ly = gy + 7 * px + 28;
  c.text(gx, ly + 11, 'Less', { size: 13, fill: t.text2 });
  for (let i = 0; i < 5; i++) c.rect(gx + 40 + i * 17, ly, 13, 13, { rx: 3, cls: `${SQ}${i}` });
  c.text(gx + 40 + 5 * 17 + 4, ly + 11, 'More', { size: 13, fill: t.text2 });
  const ring = gx + 40 + 5 * 17 + 4 + 4 * 13 * CW + 30;
  c.rect(ring, ly - 1, 15, 15, { rx: 4, fill: t.sq[4], stroke: t.text, sw: 1.5 });
  c.text(ring + 24, ly + 11, 'longest streak', { size: 13, fill: t.text2 });

  // numbers
  const sx = gx + weeks * px + 44;
  const range = (a, b) => (a < 0 ? 'no active streak' : a === b ? fmtDate(days[a].date) : `${fmtDate(days[a].date)} - ${fmtDate(days[b].date)}`);
  const blocks = [
    [fmtNum(total), 'total contributions', `${fmtDate(days[0].date)} - ${fmtDate(days[days.length - 1].date)}`, 44],
    [`${S.current.len} ${S.current.len === 1 ? 'day' : 'days'}`, 'current streak', range(S.current.s, S.current.e), 30],
    [`${L.len} ${L.len === 1 ? 'day' : 'days'}`, 'longest streak', range(L.s, L.e), 30],
  ];
  blocks.forEach(([big, label, dates, size], i) => {
    const y = 96 + i * 100, d = 0.6 + i * 0.4;
    c.text(sx, y, big, { size, weight: 700, fill: i === 0 ? t.sq[3] : t.text, anim: 'fade', delay: d });
    c.text(sx, y + 24, label, { size: 15, anim: 'fade', delay: d });
    c.text(sx, y + 44, dates, { size: fit(dates, 1240 - sx, 13, 10), fill: t.text2, anim: 'fade', delay: d });
  });
  return c;
}

/* -------------------------------------------------------------- projects */
export function projectsHeading({ cfg, theme: t }) {
  const n = cfg.projects.length;
  const c = new Card({ w: 1280, h: 100, theme: t, D: 12, title: 'Projects', desc: `${n} projects.` });
  c.frame(16);
  c.text(40, 60, 'Projects', { size: 30, weight: 700, anim: 'fade', delay: 0.1 });
  c.text(40 + 8 * 30 * CW + 18, 60, `${n} ${n === 1 ? 'project' : 'projects'}`, { size: 17, fill: t.text2, anim: 'fade', delay: 0.3 });
  const rnd = mulberry32(11);
  for (let i = 0; i < 30; i++) {
    const lvl = 1 + Math.floor(rnd() * 3.99);
    c.rect(1240 - (30 - i) * 17 + 4, 44, 13, 13, { rx: 3, anim: 'pop', delay: 0.2 + i * 0.05, cls: `${SQ}${lvl}` });
  }
  return c;
}

export function project({ cfg, data, theme: t, index }) {
  const p = { ...cfg.projects[index] };
  const live = data.real && p.repo ? (data.repos || []).find((r) => r.name.toLowerCase() === p.repo.toLowerCase()) : null;
  if (live) { p.description = p.description || live.description || ''; p.language = p.language || live.language; if (!p.tags?.length) p.tags = live.topics; }
  const hasMeta = !!(p.language || (p.tags || []).length);
  const H = hasMeta ? 210 : 172;
  const c = new Card({ w: 630, h: H, theme: t, D: 12 + (index % 3) * 0.5, title: p.name, desc: `${p.name}. ${p.description || ''}` });
  c.frame(16);
  const d0 = index * 0.15;
  c.text(40, 62, truncate(p.name, 550, fit(p.name, 550, 24, 15)), { size: fit(p.name, 550, 24, 15), weight: 700, anim: 'fade', delay: d0 + 0.1 });
  wrap(p.description || '', Math.floor(550 / (16 * CW)), 2).forEach((ln, i) => c.text(40, 98 + i * 24, ln, { size: 16, fill: t.text2, anim: 'fade', delay: d0 + 0.3 + i * 0.1 }));
  let x = 40;
  if (p.language) {
    c.rect(x, 138, 13, 13, { rx: 3, cls: `${SQ}3`, anim: 'pop', delay: d0 + 0.6 });
    c.text(x + 22, 150, p.language, { size: 15, anim: 'fade', delay: d0 + 0.6 });
    x += 22 + p.language.length * 15 * CW + 24;
  }
  for (const tag of (p.tags || []).slice(0, 4)) {
    const w = tag.length * 13 * CW + 20;
    if (x + w > 590) break;
    c.rect(x, 134, w, 24, { rx: 5, fill: t.sq[1], anim: 'fade', delay: d0 + 0.7 });
    c.text(x + 10, 151, tag, { size: 13, fill: t.text, anim: 'fade', delay: d0 + 0.7 });
    x += w + 8;
  }
  const rnd = mulberry32(31 + index);
  for (let i = 0; i < 39; i++) {
    const r = rnd(), lvl = r < 0.3 ? 0 : r < 0.6 ? 1 : r < 0.85 ? 2 : 3;
    if (lvl) c.rect(40 + i * 14, H - 30, 10, 10, { rx: 2.5, anim: 'pop', delay: 0.4 + i * 0.04 + d0, cls: `${SQ}${lvl}` });
  }
  return c;
}

/* ----------------------------------------------------------------- links */
export function link({ cfg, theme: t, index }) {
  const l = cfg.links[index];
  const c = new Card({ w: 320, h: 96, theme: t, D: 11 + index * 0.5, title: `${l.label}: ${l.text}`, desc: `Link to ${l.text}.` });
  c.frame(14);
  c.add(`<g class="flip${c.d(0.1 + index * 0.15)}">`);
  c.rect(20, 20, 56, 56, { rx: 12, fill: t.sq[0], stroke: t.border, sw: 1.5 });
  drawIcon(c, l.icon, 32, 32, 32, t.sq[3]);
  c.add('</g>');
  c.text(92, 44, l.label, { size: 20, weight: 700, anim: 'fade', delay: 0.4 + index * 0.15 });
  const w = 320 - 92 - 16, s = fit(l.text, w, 13, 9);
  c.text(92, 68, truncate(l.text, w, s), { size: s, fill: t.text2, anim: 'fade', delay: 0.55 + index * 0.15 });
  return c;
}

/* ---------------------------------------------------------------- footer */
export function footer({ theme: t }) {
  const c = new Card({ w: 1280, h: 160, theme: t, D: 11, title: 'git push origin main', desc: 'git push origin main. Everything up-to-date.' });
  c.frame(16);
  c.typed(40, 52, '$ git push origin main', { size: 20, fill: t.text, step: 0.07, delay: 0.2 });
  const n = 48, pitch = 25;
  for (let i = 0; i < n; i++) c.rect(40 + i * pitch, 78, 20, 20, { rx: 4, anim: 'pop', delay: 1.9 + i * 0.03, cls: `${SQ}${i < n - 1 ? 3 : 4}` });
  c.text(40, 132, 'Everything up-to-date', { size: 20, weight: 700, fill: t.sq[3], anim: 'fade', delay: 3.5 });
  return c;
}
