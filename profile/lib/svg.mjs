import fs from 'node:fs';
import { createRequire } from 'node:module';
import subsetFont from 'subset-font';
import { ramp } from './theme.mjs';

const require = createRequire(import.meta.url);
const fontDir = require.resolve('@fontsource/jetbrains-mono/package.json').replace('package.json', 'files/');
const fontFile = (w) => fs.readFileSync(`${fontDir}jetbrains-mono-latin-${w}-normal.woff2`);
const subsetCache = new Map();

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const num = (v) => +(+v).toFixed(2);
export const CW = 0.6; // JetBrains Mono advance width / font size

export function fit(str, maxW, size, min = 11) {
  let s = size;
  while (s > min && str.length * s * CW > maxW) s -= 0.5;
  return s;
}
export function truncate(str, maxW, size) {
  const max = Math.floor(maxW / (size * CW));
  return str.length <= max ? str : str.slice(0, Math.max(1, max - 3)) + '...';
}
export function wrap(str, maxChars, maxLines = 3) {
  const words = str.split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > maxChars && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim();
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) { lines.length = maxLines; lines[maxLines - 1] = lines[maxLines - 1].slice(0, Math.max(1, maxChars - 3)) + '...'; }
  return lines;
}

async function fontFace(weight, chars) {
  const text = [...chars].sort().join('');
  const key = weight + ':' + text;
  if (!subsetCache.has(key)) {
    const buf = await subsetFont(fontFile(weight), text, { targetFormat: 'woff2' });
    subsetCache.set(key, Buffer.from(buf).toString('base64'));
  }
  return `@font-face{font-family:'JB';font-weight:${weight};src:url(data:font/woff2;base64,${subsetCache.get(key)}) format('woff2')}`;
}

export class Card {
  constructor({ w, h, theme, title, desc, D = 12, sample = false }) {
    Object.assign(this, { w, h, theme, title, desc, D, sample });
    this.parts = [];
    this.chars = new Set([' ']);
    this.weights = new Set();
    this.delays = new Set();
    this.defs = [];
    this.extraCss = '';
    this.ramp7 = ramp(theme, 7);
    this.uid = 0;
  }
  add(s) { this.parts.push(s); return this; }
  id(p = 'i') { return `${p}${++this.uid}`; }
  // delay class suffix (quantised to 0.05 s)
  d(sec) { const n = Math.max(0, Math.round(sec * 20)); this.delays.add(n); return n ? ` d${n}` : ''; }
  cls(anim, delay, extra = '') { return [anim, extra].filter(Boolean).join(' ') + (anim ? this.d(delay || 0) : ''); }

  frame(rx = 16) {
    const t = this.theme;
    this.add(`<rect x=".75" y=".75" width="${this.w - 1.5}" height="${this.h - 1.5}" rx="${rx}" fill="${t.card}" stroke="${t.border}" stroke-width="1.5"/>`);
  }
  rect(x, y, w, h, o = {}) {
    const a = [`x="${num(x)}"`, `y="${num(y)}"`, `width="${num(w)}"`, `height="${num(h)}"`];
    if (o.rx) a.push(`rx="${o.rx}"`);
    if (o.fill) a.push(`fill="${o.fill}"`);
    if (o.stroke) a.push(`stroke="${o.stroke}"`, `stroke-width="${o.sw || 1}"`);
    if (o.op != null) a.push(`opacity="${o.op}"`);
    const c = this.cls(o.anim, o.delay, o.cls);
    if (c) a.push(`class="${c}"`);
    this.add(`<rect ${a.join(' ')}/>`);
  }
  // text; weight 400 | 700
  text(x, y, str, o = {}) {
    const size = o.size || 16, weight = o.weight || 400;
    this.weights.add(weight);
    for (const ch of String(str)) this.chars.add(ch);
    const a = [`x="${num(x)}"`, `y="${num(y)}"`, `font-size="${size}"`, `fill="${o.fill || this.theme.text}"`];
    if (weight !== 400) a.push(`font-weight="${weight}"`);
    if (o.anchor) a.push(`text-anchor="${o.anchor}"`);
    const c = this.cls(o.anim, o.delay, o.cls);
    if (c) a.push(`class="${c}"`);
    this.add(`<text ${a.join(' ')}>${esc(str)}</text>`);
  }
  // per-character reveal ("typing")
  typed(x, y, str, o = {}) {
    const size = o.size || 16, weight = o.weight || 400, step = o.step || 0.06;
    this.weights.add(weight);
    let spans = '';
    [...str].forEach((ch, i) => {
      this.chars.add(ch);
      spans += `<tspan class="type${this.d((o.delay || 0) + i * step)}">${esc(ch)}</tspan>`;
    });
    this.add(`<text x="${num(x)}" y="${num(y)}" font-size="${size}" fill="${o.fill || this.theme.text}"${weight !== 400 ? ` font-weight="${weight}"` : ''} xml:space="preserve">${spans}</text>`);
  }
  sampleLabel() {
    if (!this.sample) return;
    this.text(this.w - 28, 38, 'Sample data', { size: 13, fill: this.theme.text2, anchor: 'end' });
  }

  css() {
    const t = this.theme, D = this.D;
    const q = t.sq.map((c, i) => `.q${i}{fill:${c}}`).join('');
    const f = this.ramp7.map((c, i) => `.f${i}{fill:${c}}`).join('');
    const dl = [...this.delays].sort((a, b) => a - b).map((n) => `.d${n}{animation-delay:${+(n / 20).toFixed(2)}s}`).join('');
    return `text,tspan{font-family:'JB','JetBrains Mono',ui-monospace,Menlo,Consolas,monospace}` +
      q + f +
      `.pop,.flip,.drop,.grow{transform-box:fill-box;transform-origin:center}.grow{transform-origin:50% 0}.glint{opacity:0}` +
      `@keyframes pop{0%{opacity:0;transform:scale(0)}3%{opacity:1;transform:scale(1.3)}5%{opacity:1;transform:scale(1)}90%{opacity:1;transform:scale(1)}94%,100%{opacity:0;transform:scale(0)}}` +
      `@keyframes flip{0%{opacity:0;transform:scaleX(0)}1%{opacity:1}6%{opacity:1;transform:scaleX(1)}90%{opacity:1;transform:scaleX(1)}94%,100%{opacity:0;transform:scaleX(0)}}` +
      `@keyframes drop{0%{opacity:0;transform:translateY(-34px)}4%{opacity:1;transform:translateY(3px)}6%{transform:translateY(0)}90%{opacity:1;transform:translateY(0)}94%,100%{opacity:0;transform:translateY(8px)}}` +
      `@keyframes fade{0%{opacity:0;transform:translateX(-12px)}5%{opacity:1;transform:translateX(0)}90%{opacity:1;transform:translateX(0)}94%,100%{opacity:0;transform:translateX(0)}}` +
      `@keyframes type{0%{opacity:0}0.6%{opacity:1}90%{opacity:1}94%,100%{opacity:0}}` +
      `@keyframes grow{0%{opacity:1;transform:scaleY(0)}28%{opacity:1;transform:scaleY(1)}90%{opacity:1;transform:scaleY(1)}94%,100%{opacity:0;transform:scaleY(1)}}` +
      `@keyframes glint{0%{opacity:0}2.5%{opacity:.8}7%{opacity:0}100%{opacity:0}}` +
      `@media (prefers-reduced-motion:no-preference){.pop,.flip,.drop,.fade,.type,.grow,.glint{animation-duration:${D}s;animation-iteration-count:infinite;animation-fill-mode:both;animation-timing-function:linear}` +
      `.pop{animation-name:pop}.flip{animation-name:flip}.drop{animation-name:drop}.fade{animation-name:fade}.type{animation-name:type}.grow{animation-name:grow}.glint{animation-name:glint}}` +
      dl + this.extraCss;
  }

  async build() {
    const faces = [];
    for (const w of [...this.weights].sort()) faces.push(await fontFace(w, this.chars));
    const css = faces.join('') + this.css();
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}" height="${this.h}" viewBox="0 0 ${this.w} ${this.h}" role="img" aria-label="${esc(this.title)}">` +
      `<title>${esc(this.title)}</title><desc>${esc(this.desc || this.title)}</desc>` +
      `<style>${css}</style>` + (this.defs.length ? `<defs>${this.defs.join('')}</defs>` : '') +
      this.parts.join('') + `</svg>`;
  }
}
