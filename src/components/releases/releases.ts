import { createSatteriMarkdownProcessor } from '@astrojs/markdown-satteri';
import previewsData from '../../../data/releases/previews.json';

export interface ReleaseLink {
  label: string;
  url: string;
}

export interface ReleaseMeta {
  version: string;
  tag: string;
  title: string;
  subtitle?: string;
  date: string;
  prerelease: boolean;
  latest: boolean;
  migration?: {
    banner: string;
    label: string;
    url: string;
  };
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

function replaceReleaseAssets(md: string): string {
  return md.replace(
    /^https:\/\/github\.com\/user-attachments\/assets\/70c25887-86a1-4d81-bd78-571cf1c09a18\s*$/m,
    '<video controls playsinline preload="none" poster="/video/layerfs-v1.0.0-release-poster.jpg" class="release-video"><source src="/video/layerfs-v1.0.0-release.mp4" type="video/mp4" /></video>',
  );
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
  [...byFolder.values()].map(async ({ meta, md }) => {
    const id = meta.tag;
    const cleaned = replaceReleaseAssets(stripPreamble(md));
    const { code } = await processor.render(cleaned);
    return {
      ...meta,
      id,
      html: scopeHtml(code, id),
    };
  }),
);

export const releases: ReleaseEntry[] = rendered.sort((a, b) => b.date.localeCompare(a.date));
export const previews: PreviewRelease[] = previewsData;
export const latestRelease = releases.find((r) => r.latest) ?? releases.find((r) => !r.prerelease);
export const prerelease = releases.find((r) => r.prerelease);
