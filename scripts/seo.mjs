// After `astro build`: writes dist/sitemap.xml, dist/llms.txt and dist/llms-full.txt from the
// built pages, so all three list exactly what the site serves and use each page's own <title>
// and description. llms.txt (https://llmstxt.org) is a short index for language models;
// llms-full.txt is the docs, benchmarks and releases as plain text. Pages marked
// noindex (placeholders) are left out of all three.
// Usage: node scripts/seo.mjs (npm run build runs it).
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const SITE = 'https://layerfs.ai';
const DIST = new URL('../dist/', import.meta.url).pathname;
const NAV_TS = readFileSync(new URL('../src/components/nav.ts', import.meta.url), 'utf8');
const VERSION = NAV_TS.match(/export const VERSION = '([^']+)'/)?.[1];
if (!VERSION) throw new Error('seo.mjs: could not read VERSION from src/components/nav.ts');
// Not pages for readers: the social preview's render source and the 404 page.
const SKIP = new Set(['/github-preview/', '/404/']);

const decode = (s) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

function pages() {
  const out = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (name === 'index.html') {
        const path = '/' + relative(DIST, dir).split(sep).filter(Boolean).map((x) => x + '/').join('');
        if (SKIP.has(path)) continue;
        const html = readFileSync(p, 'utf8');
        if (/<meta name="robots" content="noindex"/.test(html)) continue;
        const title = decode((html.match(/<title>([^<]*)<\/title>/) || [])[1] || path).replace(/ · LayerFS( docs)?$/, '');
        const description = decode((html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '');
        out.push({ path, url: SITE + path, title, description, html });
      }
    }
  };
  walk(DIST);
  return out.sort((a, b) => a.path.localeCompare(b.path));
}

// A page's readable text as Markdown-ish plain text: the docs article if there is one, else
// <main>; headings, list items, code blocks and table cells keep their shape.
function text(html) {
  const doc = html.match(/<article class="doc[^"]*">([\s\S]*)<\/article>/);
  let s = doc ? doc[1] : (html.match(/<main>([\s\S]*)<\/main>/) || [, ''])[1];
  s = s
    .replace(/<(script|style|svg|header|nav|button|template)\b[\s\S]*?<\/\1>/g, '')
    .replace(/<pre\b[^>]*>([\s\S]*?)<\/pre>/g, (_, c) => '\n```\n' + decode(c.replace(/<[^>]+>/g, '')).replace(/\n+$/, '') + '\n```\n')
    .replace(/<h([1-4])\b[^>]*>([\s\S]*?)<\/h\1>/g, (_, n, c) => '\n\n' + '#'.repeat(Number(n)) + ' ' + c.replace(/<[^>]+>/g, ' ') + '\n')
    .replace(/<li\b[^>]*>/g, '\n- ')
    .replace(/<code\b[^>]*>([\s\S]*?)<\/code>/g, (_, c) => '`' + c.replace(/<[^>]+>/g, '') + '`')
    .replace(/<\/(td|th)>/g, ' | ')
    .replace(/<(br|\/p|\/div|\/tr|\/dt|\/dd|\/figcaption|\/section|\/article)\b[^>]*>/g, '\n')
    .replace(/<[^>]+>/g, ' ');
  // tidy: one space between words, no blank runs; code blocks keep their own lines
  const lines = [];
  let inCode = false;
  for (const raw of decode(s).split('\n')) {
    if (raw.trim() === '```') inCode = !inCode;
    const line = inCode ? raw.replace(/\s+$/, '') : raw.replace(/[ \t]+/g, ' ').trim();
    if (!line && (!lines.length || !lines[lines.length - 1])) continue;
    lines.push(line);
  }
  return lines.join('\n').replace(/\n- \n/g, '\n').trim();
}

const all = pages();
const by = (prefix) => all.filter((p) => p.path.startsWith(prefix));

writeFileSync(
  join(DIST, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    all.map((p) => `  <url><loc>${p.url}</loc></url>`).join('\n') +
    '\n</urlset>\n',
);

// The docs in sidebar order (src/components/docs/nav.ts): Quick start, Concepts, API, Others.
const DOCS_ORDER = [
  '/docs/introduction/',
  '/docs/installation/',
  '/docs/quickstart/',
  '/docs/files-or-workspace/',
  '/docs/concepts/home/',
  '/docs/concepts/machine/',
  '/docs/concepts/machine/host/',
  '/docs/concepts/machine/docker/',
  '/docs/concepts/machine/lima/',
  '/docs/concepts/machine/apple-container/',
  '/docs/concepts/sandbox/',
  '/docs/concepts/workspace/',
  '/docs/concepts/store/',
  '/docs/concepts/store/sqlite/',
  '/docs/concepts/store/postgresql/',
  '/docs/concepts/store/cloudflare/',
  '/docs/concepts/backup/',
  '/docs/concepts/backup/r2/',
  '/docs/concepts/backup/s3/',
  '/docs/concepts/project/',
  '/docs/concepts/branch/',
  '/docs/concepts/commit/',
  '/docs/concepts/file/',
  '/docs/concepts/merging/',
  '/docs/help/',
  '/docs/platform/',
  '/docs/migration/',
  '/docs/compare/',
  '/docs/sdk/cli/',
  '/docs/sdk/home/',
  '/docs/sdk/machine/',
  '/docs/sdk/sandbox/',
  '/docs/sdk/workspace/',
  '/docs/sdk/store/',
  '/docs/sdk/backup/',
  '/docs/sdk/project/',
  '/docs/sdk/branch/',
  '/docs/sdk/commit/',
  '/docs/sdk/file/',
];
const docs = DOCS_ORDER.map((d) => all.find((p) => p.path === d)).filter(Boolean);
const link = (p) => `- [${p.title}](${p.url})${p.description ? ': ' + p.description : ''}`;
const home = all.find((p) => p.path === '/');

const full = [...docs, ...by('/benchmarks/'), ...by('/releases/')];
const what = by('/releases/').length ? 'the docs, benchmarks and releases' : 'the docs and benchmarks';
writeFileSync(
  join(DIST, 'llms.txt'),
  `# LayerFS

> ${home.description}

LayerFS (${VERSION}), MIT-licensed, source at https://github.com/Ephemeral-AI-Lab/layerfs.
It runs natively on macOS (process Sandboxes or --host over loopback NFS, plus docker, apple-container, and lima VMs)
and Linux (namespaces Sandboxes or --host over FUSE, plus docker), and routes SQLite Store calls on Windows through
a WSL2 worker (no Sandbox on Windows). Front ends are the native layerfs CLI, @layerfs/node (Node 22+), and
@layerfs/mcp, configured through LAYERFS_ROOT (default ~/.layerfs).
The core ideas: ephemeral computing (compute exists only while a command runs), agents in named Sandboxes or --host
mounts sharing one Store (local SQLite or cross-machine PostgreSQL), multiagent coordination on Branches with same-file
conflicts refused, a recursive filesystem (forks copy no files), deduplicated and compressed storage with explicit
compaction, and instant bootstrap (dependencies come with every mount).

## Docs

${docs.map(link).join('\n')}

## Benchmarks

${by('/benchmarks/').map(link).join('\n')}

## Optional

${[...by('/releases/').map(link), `- [Full text of ${what}](${SITE}/llms-full.txt)`].join('\n')}
`,
);

writeFileSync(
  join(DIST, 'llms-full.txt'),
  `# LayerFS: full text\n\n> ${home.description}\n\n` +
    full.map((p) => `---\n\nSource: ${p.url}\n\n${text(p.html)}\n`).join('\n'),
);

console.log(`seo: sitemap.xml ${all.length} pages · llms.txt · llms-full.txt ${full.length} pages`);
