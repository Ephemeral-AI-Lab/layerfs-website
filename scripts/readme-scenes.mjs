// Export the README images: the six core-idea scenes (page 2 of the home page) as self-contained animated SVGs,
// plus every idea's pixel icon and the LayerFS mark. GitHub shows a README image through <img>, which loads nothing
// outside the file, so the pixel agents are embedded as data URIs (downscaled to 3× the size
// they are drawn at) and each scene gets its own card background.
//
//   npm run build && node scripts/readme-scenes.mjs ../layerfs/docs/assets/readme
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const out = process.argv[2];
if (!out) throw new Error('usage: node scripts/readme-scenes.mjs <output dir>');
mkdirSync(out, { recursive: true });

const html = readFileSync('dist/index.html', 'utf8');
const ideas = readFileSync('src/components/main/page3/ideas.ts', 'utf8');
// Core ideas in page order: every `id:` whose entry has no `supporting: true`.
const core = [...ideas.matchAll(/id: '(\w+)',([\s\S]*?)(?=\n  \{|\n\];)/g)].filter((m) => !m[2].includes('supporting: true')).map((m) => m[1]);

// Each scene's <svg viewBox="0 0 300 110">…</svg>, nested <svg> elements included.
function scenes() {
  const found = [];
  let at = 0;
  for (;;) {
    const start = html.indexOf('<svg viewBox="0 0 300 110"', at);
    if (start < 0) return found;
    let depth = 0, i = start;
    const tag = /<\/?svg\b/g;
    tag.lastIndex = start;
    for (let m; (m = tag.exec(html)); ) {
      depth += m[0] === '<svg' ? 1 : -1;
      if (depth === 0) { i = html.indexOf('>', m.index) + 1; break; }
    }
    found.push(html.slice(start, i));
    at = i;
  }
}

const found = scenes();
if (found.length !== core.length) throw new Error(`found ${found.length} scenes for ${core.length} core ideas`);

const cache = new Map();
async function agent(name, h) {
  const key = `${name}@${h}`;
  if (!cache.has(key)) {
    const png = await sharp(join('public/agents', `${name}.png`)).resize({ height: Math.max(24, Math.round(h * 3)) }).png({ palette: true }).toBuffer();
    cache.set(key, `data:image/png;base64,${png.toString('base64')}`);
  }
  return cache.get(key);
}

// Each idea's pixel icon, as on the page 2 cards, and the LayerFS mark (Mark.astro).
for (const m of ideas.matchAll(/id: '(\w+)',[\s\S]*?color: '(#[0-9A-Fa-f]+)',\s*path: '([^']+)'/g)) {
  const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 10 10" width="28" height="28" shape-rendering="crispEdges"><rect x="-1" y="-1" width="10" height="10" fill="${m[2]}"/><path fill="#FFFFFF" d="${m[3]}"/></svg>\n`;
  writeFileSync(join(out, `icon-${m[1]}.svg`), icon);
}
const mark = readFileSync('src/components/Mark.astro', 'utf8').match(/<svg[\s\S]*<\/svg>/)[0]
  .replace(/<svg [^>]*>/, '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 200 200">')
  .replaceAll('{pale}', '"#93B1E0"').replaceAll('{blue}', '"#2F5BB5"');
writeFileSync(join(out, 'layerfs-mark.svg'), mark + '\n');

for (const [k, svg] of found.entries()) {
  let s = svg
    .replace('<svg viewBox="0 0 300 110" class="h-full w-full"', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 110" width="600" height="220"')
    .replace(/ data-still="[^"]*"/, '')
    .replace('font-family="IBM Plex Mono, monospace"', 'font-family="IBM Plex Mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"');
  // The card: the page's terminal paper and a hairline border, so it reads on a dark theme too.
  s = s.replace(/^(<svg[^>]*>)/, '$1<rect x="0.5" y="0.5" width="299" height="109" rx="3" fill="#FDFCFA" stroke="#ECE9E2"/>');
  const refs = [...s.matchAll(/<image href="\/agents\/(\w+)\.png"([^>]*?)height="([\d.]+)"/g)];
  for (const m of refs) s = s.replace(`href="/agents/${m[1]}.png"${m[2]}height="${m[3]}"`, `href="${await agent(m[1], Number(m[3]))}"${m[2]}height="${m[3]}"`);
  const left = s.match(/href="\/[^"]*"/g);
  if (left) throw new Error(`scene ${core[k]} still loads ${left.join(', ')}`);
  const file = join(out, `idea-${String(k + 1).padStart(2, '0')}-${core[k]}.svg`);
  writeFileSync(file, s + '\n');
  console.log(file, (s.length / 1024).toFixed(1), 'KB');
}
