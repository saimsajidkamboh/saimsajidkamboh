export const THEMES = {
  light: { name: 'light', card: '#FBF3EC', border: '#EAD3CC', text: '#1E0B0C', text2: '#7A5E5A', sq: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'], page: '#FFFFFF' },
  dark: { name: 'dark', card: '#140A0B', border: '#2E1A1C', text: '#FBF3EC', text2: '#A98F8B', sq: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'], page: '#0D1117' },
};

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (a) => '#' + a.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
export const mix = (a, b, t) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };

// n shades from weak to strong, sampled along the four filled accent steps
export function ramp(theme, n = 7) {
  const s = theme.sq.slice(1);
  return Array.from({ length: n }, (_, i) => {
    const p = (i / (n - 1)) * (s.length - 1);
    const k = Math.min(s.length - 2, Math.floor(p));
    return mix(s[k], s[k + 1], p - k);
  });
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
