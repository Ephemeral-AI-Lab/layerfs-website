import { createSatteriMarkdownProcessor } from '@astrojs/markdown-satteri';
import previewsData from '../../../data/releases/previews.json';

export interface ReleaseLink {
  label: string;
  url: string;
}

export interface CompatibilityRow {
  area: string;
  before: string;
  after: string;
}

export interface KnownLimits {
  lead?: string;
  linkLabel?: string;
  linkUrl?: string;
  items: string[];
}

export interface ReleaseMeta {
  version: string;
  tag: string;
  title: string;
  subtitle?: string;
  date: string;
  prerelease: boolean;
  migration?: {
    banner: string;
    label: string;
    url: string;
  };
  compatibility?: CompatibilityRow[];
  knownLimits?: KnownLimits;
  links: ReleaseLink[];
}

export interface ReleaseEntry extends ReleaseMeta {
  id: string;
  html: string;
}

export interface PreviewRelease {
  version: string;
  tag: string;
  title: string;
  date: string;
  url: string;
}

const metas = import.meta.glob<ReleaseMeta>('/data/releases/*/meta.json', { eager: true, import: 'default' });
const bodies = import.meta.glob<string>('/data/releases/*/github-release.md', {
  eager: true,
  query: '?raw',
  import: 'default',
});

const dir = (path: string) => path.split('/').at(-2)!;

function stripPreamble(md: string): string {
  const withoutStatus = md.replace(/^# [^\n]+\r?\n\s*> \*\*Status:\*\*[\s\S]*?\r?\n---\r?\n+/, '');
  return withoutStatus.replace(/^# [^\n]+\r?\n+/, '');
}

const releaseVideo = (v: string) =>
  `<video controls playsinline preload="none" poster="/video/layerfs-v${v}-release-poster.jpg" class="release-video"><source src="/video/layerfs-v${v}-release.mp4" type="video/mp4" /></video>`;

// The release videos. 1.0's notes link it as a GitHub asset, replaced here by the site's copy; 2.0's notes
// have no video, so its film goes just before "What's new".
function replaceReleaseAssets(md: string, folder: string): string {
  if (folder === '2.0.0') return md.replace(/^## What's new/m, `${releaseVideo('2.0.0')}\n\n## What's new`);
  return md.replace(
    /^https:\/\/github\.com\/user-attachments\/assets\/70c25887-86a1-4d81-bd78-571cf1c09a18\s*$/m,
    releaseVideo('1.0.0'),
  );
}

function escapeCell(text: string): string {
  return text.replace(/\r?\n/g, ' ').replace(/(?<!\\)\|/g, '\\|');
}

function extraSectionsMd(meta: ReleaseMeta): string {
  const parts: string[] = [];
  if (meta.compatibility?.length) {
    parts.push('### 1.1.0 vs 2.0.0\n\n| Area | 1.1.0 | 2.0.0 |\n| --- | --- | --- |');
    for (const row of meta.compatibility) {
      parts.push(`| **${escapeCell(row.area)}** | ${escapeCell(row.before)} | ${escapeCell(row.after)} |`);
    }
  }
  if (meta.knownLimits?.items.length) {
    parts.push('\n## Known limits\n');
    const { lead, linkLabel, linkUrl, items } = meta.knownLimits;
    if (lead || (linkLabel && linkUrl)) {
      const link = linkLabel && linkUrl ? `[${linkLabel}](${linkUrl}).` : '';
      parts.push([lead, link].filter(Boolean).join(' ') + '\n');
    }
    for (const item of items) parts.push(`- ${item}`);
  }
  return parts.join('\n');
}

function scopeHtml(html: string, prefix: string): string {
  return html
    .replace(/<(h[1-6])\s+id="([^"]+)"/g, (_, tag, id) => `<${tag} id="${prefix}--${id}"`)
    .replace(/href="#([^"]+)"/g, (_, id) => `href="#${prefix}--${id}"`)
    .replace(/<table>([\s\S]*?)<\/table>/g, '<div class="table"><table>$1</table></div>');
}

const byFolder = new Map<string, { meta: ReleaseMeta; md: string }>();
for (const [path, meta] of Object.entries(metas)) {
  const folder = dir(path);
  const mdEntry = Object.entries(bodies).find(([p]) => dir(p) === folder);
  if (!mdEntry) throw new Error(`Missing github-release.md for data/releases/${folder}`);
  byFolder.set(folder, { meta, md: mdEntry[1] });
}

const processor = await createSatteriMarkdownProcessor({ gfm: true });

const rendered = await Promise.all(
  [...byFolder.entries()].map(async ([folder, { meta, md }]) => {
    const id = meta.tag;
    const cleaned = replaceReleaseAssets(stripPreamble(md), folder);
    const { code } = await processor.render(cleaned);
    let html = scopeHtml(code, id);
    const extraMd = extraSectionsMd(meta);
    if (extraMd) {
      const extra = scopeHtml((await processor.render(extraMd)).code, id);
      const anchor = `<h2 id="${id}--verification"`;
      html = html.includes(anchor) ? html.replace(anchor, `${extra}\n${anchor}`) : `${html}\n${extra}`;
    }
    return { ...meta, id, html };
  }),
);

export const releases: ReleaseEntry[] = rendered.sort((a, b) => b.date.localeCompare(a.date));
export const previews: PreviewRelease[] = previewsData;
export const latestRelease = releases.find((r) => !r.prerelease);
export const prerelease = releases.find((r) => r.prerelease);
