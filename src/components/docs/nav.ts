// The docs navigation: two tabs (Docs, CLI Reference), each with its own
// sidebar of sections. A section is a plain heading over page links; an item with `items` is a
// folding group (Backups in Stores, each command family in CLI Reference). Links with a
// `#anchor` point into a page and are left out of the previous / next order.
import { callAnchor } from './sdk-calls';
import { getFamily } from './sdk-data';
import { FAMILY_ORDER, conceptHref, getConcept, kindHref, kindsOf } from './concepts/concepts';

export type NavItem = { title: string; href?: string; items?: NavItem[] };
export type NavSection = { title: string; items: NavItem[] };
export type TabId = 'docs' | 'cli';
export type NavTab = { id: TabId; label: string; href: string; sections: NavSection[] };

// The anchor of an idea's section on the Introduction page.
export const anchor = (id: string) => `idea-${id}`;

const concept = (id: string, title = getConcept(id)!.title): NavItem => ({ title, href: conceptHref(id) });
// A concept's Overview page, then one page per platform or provider.
const withKinds = (id: string): NavItem[] => [
  concept(id, 'Overview'),
  ...kindsOf(id).map((k) => ({ title: k.planned ? `${k.title} (planned)` : k.title, href: kindHref(k) })),
];

const docs: NavSection[] = [
  {
    title: 'Getting started',
    items: [
      { title: 'Introduction', href: '/docs/introduction/' },
      { title: 'Installation', href: '/docs/installation/' },
      { title: 'Agent skills', href: '/docs/skills/' },
      { title: 'Quickstart', href: '/docs/quickstart/' },
      { title: 'Files or Workspace?', href: '/docs/files-or-workspace/' },
    ],
  },
  { title: 'Home', items: [concept('home', 'Overview')] },
  { title: 'Machines', items: withKinds('machine') },
  { title: 'Sandboxes', items: [concept('sandbox', 'Overview'), concept('workspace')] },
  { title: 'Stores', items: [...withKinds('store'), { title: 'Backups', items: withKinds('backup') }] },
  {
    title: 'Version control',
    items: ['project', 'branch', 'commit', 'file', 'merging'].map((id) => concept(id)),
  },
  {
    title: 'Help',
    items: [
      { title: 'Troubleshooting', href: '/docs/help/#troubleshooting' },
      { title: 'Doctor and logs', href: '/docs/help/#doctor' },
      { title: 'FAQ', href: '/docs/help/#faq' },
      { title: 'Glossary', href: '/docs/help/#glossary' },
      { title: 'Platform and limits', href: '/docs/platform/' },
      { title: 'Coming from 1.1.0', href: '/docs/migration/' },
      { title: 'How LayerFS compares', href: '/docs/compare/' },
    ],
  },
];

const cli: NavSection[] = [
  {
    title: 'The layerfs command',
    items: [
      { title: 'Overview', href: '/docs/sdk/cli/' },
      { title: 'Command syntax', href: '/docs/sdk/cli/#syntax' },
      { title: 'Switches and environment', href: '/docs/sdk/cli/#switches' },
      { title: 'Output and exit codes', href: '/docs/sdk/cli/#exits' },
    ],
  },
  {
    title: 'Commands',
    items: FAMILY_ORDER.map((id) => {
      const f = getFamily(id);
      if (!f) throw new Error(`nav.ts: missing family "${id}"`);
      return {
        title: id,
        items: [
          { title: 'All commands', href: `/docs/sdk/${id}/` },
          ...f.calls.map((c) => ({ title: c.method.replace(/_/g, '-'), href: `/docs/sdk/${id}/#${callAnchor(id, c.method)}` })),
        ],
      };
    }),
  },
];

export const tabs: NavTab[] = [
  { id: 'docs', label: 'Docs', href: '/docs/introduction/', sections: docs },
  { id: 'cli', label: 'CLI Reference', href: '/docs/sdk/cli/', sections: cli },
];

/** The tab a docs path belongs to. */
export const tabOf = (path: string): NavTab =>
  tabs.find((t) => t.id === (path.startsWith('/docs/sdk/') ? 'cli' : 'docs'))!;

// Every page link with a title that stands on its own: "Overview" becomes its section's or
// group's name ("Machines", "Backups"), and a family's "All commands" becomes "layerfs <family>".
const flat = (items: NavItem[], owner: string): NavItem[] =>
  items.flatMap((i) => [
    { ...i, title: i.title === 'Overview' ? owner : i.title === 'All commands' ? `layerfs ${owner}` : i.title },
    ...flat(i.items ?? [], i.title),
  ]);

/** A tab's pages in reading order, for the previous / next links: whole pages under /docs/ only. */
export const written = (tab: NavTab) =>
  tab.sections
    .flatMap((s) => flat(s.items, s.title))
    .filter((i): i is Required<Pick<NavItem, 'title' | 'href'>> => Boolean(i.href && i.href.startsWith('/docs/') && !i.href.includes('#')));
