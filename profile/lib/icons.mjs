import * as si from 'simple-icons';

const SI = {
  python: 'siPython', dart: 'siDart', html5: 'siHtml5', css: 'siCss', css3: 'siCss', javascript: 'siJavascript', php: 'siPhp',
  shopify: 'siShopify', meta: 'siMeta', github: 'siGithub', gmail: 'siGmail', flutter: 'siFlutter',
};

// Simple line icons (24x24 grid) for brands simple-icons does not ship.
const LINE = {
  excel: '<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M3.5 9.2h17M3.5 14.8h17M9.2 3.5v17"/>',
  word: '<path d="M5.5 3.5h9l4 4v13h-13z"/><path d="M14.5 3.5v4h4M8.5 11.5h7M8.5 15h7M8.5 18h4"/>',
  powerpoint: '<path d="M3.5 4.5h17M5.5 4.5v10.5h13V4.5M12 15v3.5M8 20.5h8"/><path d="M8.5 12l2.5-2.5 2 2 3-3.5"/>',
  canva: '<circle cx="12" cy="12" r="8.5"/><path d="M15.6 9.3a4.6 4.6 0 1 0 0 5.4"/>',
  meta: '<path d="M12 12c-1.5-2.5-3-4-5-4a4 4 0 0 0 0 8c2 0 3.5-1.5 5-4s3-4 5-4a4 4 0 0 1 0 8c-2 0-3.5-1.5-5-4"/>',
  github: '<path d="M9 19c-4 1-4-2-6-2.5M15 21v-3.2a2.8 2.8 0 0 0-.8-2.2c2.7-.3 5.5-1.3 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.3 4.3 0 0 0-.1-3.2s-1-.3-3.3 1.3a11.400 11.400 0 0 0-6 0C7.700 3.100 6.700 3.400 6.700 3.400a4.300 4.300 0 0 0-.1 3.200A4.600 4.600 0 0 0 5.300 9.800c0 4.700 2.800 5.700 5.500 6A2.800 2.800 0 0 0 10 18v3"/>',
  gmail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7.2l8.500 6 8.500-6"/>',
};
const MONO = { photoshop: 'Ps', illustrator: 'Ai', aftereffects: 'Ae', premierepro: 'Pr' };

// Draws icon at (x,y) with size s. Returns nothing; adds to card.
export function drawIcon(card, key, x, y, s, color, { anim, delay } = {}) {
  const k = SI[key] && si[SI[key]];
  const k2 = k ? 'brand' : null;
  const scale = s / 24;
  const wrapOpen = (extra = '') => `<g transform="translate(${x} ${y}) scale(${+scale.toFixed(3)})"${extra}>`;
  if (k2 && !(key === 'meta' && false)) {
    card.add(`${wrapOpen()}<path d="${k.path}" fill="${color}"/></g>`);
    return;
  }
  if (MONO[key]) {
    card.add(`${wrapOpen()}<rect x="2.5" y="2.5" width="19" height="19" rx="3" fill="none" stroke="${color}" stroke-width="1.7"/></g>`);
    card.text(x + s / 2, y + s * 0.66, MONO[key], { size: s * 0.4, weight: 700, fill: color, anchor: 'middle' });
    return;
  }
  const d = LINE[key] || '<rect x="4" y="4" width="16" height="16" rx="3"/>';
  card.add(`${wrapOpen(` fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"`)}${d}</g>`);
}
