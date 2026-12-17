import { esc } from './svg.mjs';

// plan: array of rows; each row = array of {slug, alt, width, href?}
// mode: 'picture' (README) | 'light' | 'dark' (preview)
export function readmeHtml(plan, src, mode = 'picture') {
  const img = (c) => {
    const w = `width="${c.width}"`;
    let tag;
    if (mode === 'picture') {
      tag = `<picture><source media="(prefers-color-scheme: dark)" srcset="${src(c.slug, 'dark')}"><img alt="${esc(c.alt)}" src="${src(c.slug, 'light')}" ${w}></picture>`;
    } else {
      tag = `<img alt="${esc(c.alt)}" src="${src(c.slug, mode)}" ${w}>`;
    }
    return c.href ? `<a href="${esc(c.href)}">${tag}</a>` : tag;
  };
  const rows = plan.map((row) => row.map(img).join('\n'));
  return `<div align="center">\n${rows.join('\n')}\n</div>`;
}
