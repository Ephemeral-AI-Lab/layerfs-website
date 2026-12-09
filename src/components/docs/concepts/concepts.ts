// The concept pages (/docs/concepts/<id>/) and their platform or provider pages
// (/docs/concepts/<id>/<kind>/). Ten concepts are also command families, and their CLI
// Reference pages (/docs/sdk/<id>/) follow FAMILY_ORDER. The Docs sidebar (nav.ts) arranges
// them into sections: Home, Machines, Sandboxes, Stores, Version control.

export interface Concept {
  id: string;
  /** The page title, plural as in the sidebar's section names (Machines, Stores, …). */
  title: string;
  /** One sentence for cards and the page description. */
  short: string;
  agents: [string, number][];
  /** False for a page with no command family of its own (Merging and conflicts). */
  family?: boolean;
}

export const CONCEPTS: Concept[] = [
  { id: 'home', title: 'Home', short: 'The folder that records every machine, Store, project and Sandbox.', agents: [['cloud', 40], ['ghost', 36]] },
  { id: 'machine', title: 'Machines', short: 'A kernel where Sandboxes run and SQLite Stores live: host, docker, lima or apple-container.', agents: [['bot', 46], ['crab', 34]] },
  { id: 'sandbox', title: 'Sandboxes', short: 'A named environment on a machine where Workspaces are mounted.', agents: [['bot', 46], ['ghost', 36]] },
  { id: 'workspace', title: 'Workspaces', short: 'A Branch mounted as a real folder, where programs run.', agents: [['frog', 38], ['penguin', 44]] },
  { id: 'store', title: 'Stores', short: 'Where committed history lives: SQLite or PostgreSQL, with Cloudflare planned.', agents: [['shroom', 40], ['snail', 36]] },
  { id: 'backup', title: 'Backups', short: 'A copy of a SQLite Store in a Cloudflare R2 or S3-compatible bucket.', agents: [['crab', 34], ['cloud', 40]] },
  { id: 'project', title: 'Projects', short: 'One source tree in a Store, named <store>/<project>.', agents: [['sprout', 40], ['frog', 36]] },
  { id: 'branch', title: 'Branches', short: 'A named line of Commits where an agent works.', agents: [['penguin', 44], ['jelly', 38]] },
  { id: 'commit', title: 'Commits', short: 'One saved change; a Layer is one published state on main.', agents: [['flame', 40], ['axolotl', 34]] },
  { id: 'file', title: 'Files', short: 'Read and change a Branch straight in the Store, with no mount.', agents: [['snail', 36], ['cactus', 42]] },
  { id: 'merging', title: 'Merging and conflicts', short: 'How changes that meet are combined, and how to resolve a conflict.', agents: [['penguin', 44], ['bot', 40]], family: false },
];

/** A platform or provider of a concept, with a page of its own. */
export interface Kind {
  concept: string;
  id: string;
  title: string;
  short: string;
  planned?: boolean;
}

export const KINDS: Kind[] = [
  { concept: 'machine', id: 'host', title: 'host', short: "This computer's own OS: macos-host or linux-host." },
  { concept: 'machine', id: 'docker', title: 'docker', short: "Docker's kernel, built in on macOS and Linux." },
  { concept: 'machine', id: 'lima', title: 'lima', short: 'A Lima VM you create, on macOS.' },
  { concept: 'machine', id: 'apple-container', title: 'apple-container', short: 'An Apple container VM you create, on Apple silicon.' },
  { concept: 'store', id: 'sqlite', title: 'SQLite', short: 'One Store file on one machine.' },
  { concept: 'store', id: 'postgresql', title: 'PostgreSQL', short: 'A Store in a PostgreSQL database every machine can share.' },
  { concept: 'store', id: 'cloudflare', title: 'Cloudflare', short: 'A Cloudflare backend, planned for a later release.', planned: true },
  { concept: 'backup', id: 'r2', title: 'Cloudflare R2', short: 'Backups in an R2 bucket.' },
  { concept: 'backup', id: 's3', title: 'S3-compatible', short: 'Backups on any S3 endpoint, such as MinIO.' },
];

/** The command families in CLI Reference order. */
export const FAMILY_ORDER = ['home', 'machine', 'sandbox', 'workspace', 'store', 'backup', 'project', 'branch', 'commit', 'file'];

export const conceptHref = (id: string) => `/docs/concepts/${id}/`;
export const kindHref = (k: Kind) => `/docs/concepts/${k.concept}/${k.id}/`;
export const getConcept = (id: string) => CONCEPTS.find((c) => c.id === id);
export const kindsOf = (id: string) => KINDS.filter((k) => k.concept === id);
export const getKind = (concept: string, id: string) => KINDS.find((k) => k.concept === concept && k.id === id);

/** The Docs sidebar section a concept sits in, shown as its pages' eyebrow. */
export const sectionOf = (id: string) =>
  ({ home: 'Home', machine: 'Machines', sandbox: 'Sandboxes', workspace: 'Sandboxes', store: 'Stores', backup: 'Stores' })[id] ??
  'Version control';
