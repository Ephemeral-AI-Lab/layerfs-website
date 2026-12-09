// The docs sidebar: six sections, each one page (`href`) whose entries are the parts of
// that page (`#anchor` links); SDK families and Integrations' entries are pages of their own.
// Core ideas lists every idea in page3/ideas.ts, and SDK lists the 2.0 families from sdk-calls.ts.
import { ideas } from '../main/page3/ideas';
import { ADMIN_FAMILIES, WORK_FAMILIES, callAnchor } from './sdk-calls';
import type { SdkFamily } from './sdk-data';
import { integrations } from './integrations';

// An entry with `items` is a folder of its own (the SDK's families), drawn nested and
// open on its own page. `group` draws a section sublabel above the entry in the sidebar.
export type DocItem = { title: string; href?: string; group?: string; items?: DocItem[] };
export type DocSection = { section: string; blurb: string; href?: string; items: DocItem[] };

// Entries of a one-page section: each title links to its part of the page.
const parts = (href: string, items: [string, string][]): DocItem[] =>
  items.map(([title, id]) => ({ title, href: `${href}#${id}` }));

const familyItem = (f: SdkFamily, group?: string): DocItem => ({
  title: f.id,
  href: `/docs/sdk/${f.id}/`,
  ...(group ? { group } : {}),
  items: parts(
    `/docs/sdk/${f.id}/`,
    f.calls.map((c) => [c.method, callAnchor(f.id, c.method)]),
  ),
});

// The anchor of an idea's section on the Core ideas page.
export const anchor = (id: string) => `idea-${id}`;

export const sections: DocSection[] = [
  {
    section: 'Core ideas',
    blurb: 'The ideas behind LayerFS, one at a time.',
    href: '/docs/core-ideas/',
    items: parts('/docs/core-ideas/', ideas.map((i, k) => [`${k + 1}. ${i.title}`, anchor(i.id)])),
  },
  {
    section: 'Concepts',
    blurb: 'The words LayerFS uses, on one page.',
    href: '/docs/concepts/',
    items: parts('/docs/concepts/', [
      ['Home, machines and Stores', 'home'],
      ['Project and Store', 'project'],
      ['Branch', 'branch'],
      ['Commit and Layer', 'commit'],
      ['Sandbox and Workspace', 'sandbox'],
      ['Merge and conflicts', 'merge'],
      ['History', 'history'],
    ]),
  },
  {
    section: 'SDK reference',
    blurb: 'CLI, Node and MCP calls across all 10 families.',
    href: '/docs/sdk/',
    items: [
      { title: 'Overview', href: '/docs/sdk/' },
      ...WORK_FAMILIES.map((f, idx) => familyItem(f, idx === 0 ? 'Work' : undefined)),
      ...ADMIN_FAMILIES.map((f, idx) => familyItem(f, idx === 0 ? 'Admin' : undefined)),
      { title: 'CLI', href: '/docs/sdk/cli/', group: 'Guides' },
      { title: 'Coming from 1.1.0', href: '/docs/migration/' },
    ],
  },
  {
    section: 'Platform and limits',
    blurb: 'Where LayerFS runs, and what it does not do.',
    href: '/docs/platform/',
    items: parts('/docs/platform/', [
      ['Supported platforms', 'platforms'],
      ['Durability', 'durability'],
      ['Concurrency model', 'concurrency'],
      ['Limits', 'limits'],
      ['Unsupported & known limits', 'unsupported'],
      ["What isn't saved", 'not-saved'],
    ]),
  },
  {
    section: 'Integrations',
    blurb: 'LayerFS inside the tools agents already run in.',
    href: '/docs/integrations/',
    items: integrations.map((i) => ({ title: `LayerFS × ${i.name}`, href: i.href })),
  },
  {
    section: 'Help',
    blurb: 'Fixes, answers and definitions.',
    href: '/docs/help/',
    items: [
      ...parts('/docs/help/', [
        ['Troubleshooting', 'troubleshooting'],
        ['Diagnostics (doctor)', 'doctor'],
        ['FAQ', 'faq'],
        ['Glossary', 'glossary'],
      ]),
      // a page of its own, outside the six sections' reading order
      { title: 'How LayerFS compares', href: '/docs/compare/' },
    ],
  },
];

// The written Docs pages in reading order, for the previous / next links: exclude anchor
// links, section overview duplicates, and non-/docs/ routes such as /plugins/* pages.
export const written = sections.flatMap((s) => {
  const items = s.items.filter(
    (i) => i.href && i.href.startsWith('/docs/') && !i.href.includes('#') && i.href !== s.href,
  );
  return s.href ? [{ title: s.section, href: s.href }, ...items] : items;
}) as Required<DocItem>[];

// Where a section's card on the docs home leads: its page, else its first written page.
export const entry = (s: DocSection) => s.href ?? s.items.find((i) => i.href)?.href;
