// The docs sidebar: six sections, each one page (`href`) whose entries are the parts of
// that page (`#anchor` links); Integrations' entries are pages of their own. A section or entry without `href` is not written yet and
// shows "soon". Core ideas lists every idea in page3/ideas.ts, so a new idea appears here too.
import { ideas } from '../main/page3/ideas';
import { callAnchor, calls, families } from './sdk-calls';
import { integrations } from './integrations';
// An entry with `items` is a folder of its own (the SDK's families), drawn nested and
// open on its section's page.
export type DocItem = { title: string; href?: string; items?: DocItem[] };
export type DocSection = { section: string; blurb: string; href?: string; items: DocItem[] };

// Entries of a one-page section: each title links to its part of the page.
const parts = (href: string, items: [string, string][]): DocItem[] =>
  items.map(([title, id]) => ({ title, href: `${href}#${id}` }));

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
    blurb: 'The three JavaScript packages and every call in them.',
    href: '/docs/sdk/',
    items: [
      { title: 'Agent SDK', href: '/docs/sdk/agent/' },
      ...families.map((f) => ({
        title: f,
        href: `/docs/sdk/agent/#${f}`,
        items: parts('/docs/sdk/agent/', calls.filter(([cf]) => cf === f).map(([, m]) => [m, callAnchor(f, m)])),
      })),
      ...parts('/docs/sdk/agent/', [
        ['layerfs command', 'layerfs'],
        ['Errors and results', 'errors'],
      ]),
      { title: 'Integration SDK', href: '/docs/sdk/integration/' },
      ...parts('/docs/sdk/integration/', [
        ['@layerfs/runtime', 'runtime'],
        ['@layerfs/backend', 'backend'],
      ]),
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
        ['FAQ', 'faq'],
        ['Glossary', 'glossary'],
      ]),
      // a page of its own, outside the six sections' reading order
      { title: 'How LayerFS compares', href: '/docs/compare/' },
    ],
  },
];

// The written pages in reading order, for the previous / next links: a one-page section
// counts once, under its own name, followed by any entries that are pages of their own.
export const written = sections.flatMap((s) =>
  s.href
    ? [{ title: s.section, href: s.href }, ...s.items.filter((i) => i.href && !i.href.includes('#'))]
    : s.items.filter((i) => i.href),
) as Required<DocItem>[];

// Where a section's card on the docs home leads: its page, else its first written page.
export const entry = (s: DocSection) => s.href ?? s.items.find((i) => i.href)?.href;
