// Every listed plugin, read from data/plugins/<id>/ at build time. A folder that breaks a rule in schema.ts fails
// the build, naming the plugin and each broken rule.
import type { MarkdownInstance } from 'astro';
import { fill, isOfficial, rules, type Listing, type Version } from './schema';

const metas = import.meta.glob<Listing>('/data/plugins/*/plugin.json', { eager: true, import: 'default' });
const readmes = import.meta.glob<MarkdownInstance<Record<string, never>>>('/data/plugins/*/README.md', { eager: true });
const readmeRaw = import.meta.glob<string>('/data/plugins/*/README.md', { eager: true, query: '?raw', import: 'default' });
const installs = import.meta.glob<string>('/data/plugins/*/install.md', { eager: true, query: '?raw', import: 'default' });
const logos = import.meta.glob<string>('/data/plugins/*/logo.{svg,png}', { eager: true, query: '?url', import: 'default' });
// Logo sizes, for the size rule: the file inlined as a data: URL.
const logoData = import.meta.glob<string>('/data/plugins/*/logo.{svg,png}', { eager: true, query: '?inline', import: 'default' });

export type Plugin = Listing & {
  official: boolean;
  logo: string;
  Readme: MarkdownInstance<Record<string, never>>['Content'];
  // The install prompt filled in for each version, in the order of `versions`.
  installs: { version: Version; prompt: string }[];
};

const dir = (path: string) => path.split('/').at(-2)!;
const byDir = <T>(files: Record<string, T>) => Object.fromEntries(Object.entries(files).map(([p, v]) => [dir(p), [p, v] as const]));
// Bytes behind a data: URL (base64 or URL-encoded, as Vite inlines it).
const dataBytes = (url: string) => {
  const head = url.slice(0, url.indexOf(',')), body = url.slice(url.indexOf(',') + 1);
  return head.endsWith(';base64') ? Math.floor((body.length * 3) / 4) - (body.match(/=+$/)?.[0].length ?? 0) : decodeURIComponent(body).length;
};

export const plugins: Plugin[] = (() => {
  const readme = byDir(readmes), raw = byDir(readmeRaw), install = byDir(installs), logo = byDir(logos), data = byDir(logoData);
  const list = Object.entries(metas).map(([path, l]) => {
    const id = dir(path);
    if (l.id !== id) throw new Error(`data/plugins/${id}/plugin.json: id is "${l.id}", not its folder's name`);
    const lg = logo[id], prompt = install[id]?.[1] ?? '';
    const files = {
      readme: raw[id]?.[1],
      install: prompt,
      logo: lg ? { ext: lg[0].split('.').at(-1)!, bytes: dataBytes(data[id][1]) } : undefined,
    };
    const broken = rules(l, files).filter((r) => !r.ok);
    if (broken.length) throw new Error(`data/plugins/${id}: ${broken.map((r) => `${r.part}: ${r.label}`).join('; ')}`);
    return {
      ...l,
      official: isOfficial(l),
      logo: lg[1],
      Readme: readme[id][1].Content,
      installs: l.versions.map((v) => ({ version: v, prompt: fill(prompt, l, v) })),
    };
  });
  // Official plugins first, then by name.
  return list.sort((a, b) => Number(b.official) - Number(a.official) || a.name.localeCompare(b.name));
})();

// Every tag in use, most used first: the catalog's tag filter.
export const tags = (() => {
  const n = new Map<string, number>();
  for (const p of plugins) for (const t of p.tags) n.set(t, (n.get(t) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([t]) => t);
})();
