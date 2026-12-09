// The short guide text on each family's concept page, in its Commands section: when to use
// the family, and where to go instead.
// Facts from the vendored family specs in data/sdk/2.0.0/*.md.

export interface FamilyGuide {
  /** One sentence that finishes "Use it when…". */
  useWhen: string;
  /** Where to go when this family is the wrong one. */
  instead?: { text: string; href: string; label: string };
}

export const FAMILY_GUIDE: Record<string, FamilyGuide> = {
  project: {
    useWhen: 'you bring a folder into LayerFS, or need to list, inspect, export or retire a project.',
    instead: { text: 'To change files in a project, use a Branch.', href: '/docs/sdk/branch/', label: 'branch' },
  },
  branch: {
    useWhen: 'an agent needs its own line of work, or finished work should be merged or published to main.',
    instead: { text: "To read a Branch's past, use the commit commands.", href: '/docs/sdk/commit/', label: 'commit' },
  },
  commit: {
    useWhen: "you need a Branch's history: list its Commits, read one, or compare two.",
    instead: { text: "To read or change the files themselves, use the file commands.", href: '/docs/sdk/file/', label: 'file' },
  },
  file: {
    useWhen: 'an agent reads, searches or edits files and does not need to run a program: no mount, no Sandbox.',
    instead: { text: 'To run tests, builds or git, mount a Workspace.', href: '/docs/sdk/workspace/', label: 'workspace' },
  },
  sandbox: {
    useWhen: 'you need somewhere to run Workspaces: a named environment on a machine.',
    instead: { text: 'To mount and run inside one, use the workspace commands.', href: '/docs/sdk/workspace/', label: 'workspace' },
  },
  workspace: {
    useWhen: 'an agent must run programs, such as tests, builds or git, on a real folder.',
    instead: { text: 'Only reading or editing files? The file commands need no mount.', href: '/docs/sdk/file/', label: 'file' },
  },
  store: {
    useWhen: 'you create, connect, move or maintain the database that holds history.',
    instead: { text: 'To copy a SQLite Store to a bucket, use backup.', href: '/docs/sdk/backup/', label: 'backup' },
  },
  machine: {
    useWhen: 'you add, start, stop or inspect the kernels that run Sandboxes and hold SQLite Stores.',
    instead: { text: 'To start an environment on a machine, use sandbox.', href: '/docs/sdk/sandbox/', label: 'sandbox' },
  },
  home: {
    useWhen: 'you set up, read, move or check the home that records everything else.',
  },
  backup: {
    useWhen: 'a SQLite Store should be copied to an S3-compatible bucket, or restored from one.',
    instead: { text: 'To manage the Store itself, use store.', href: '/docs/sdk/store/', label: 'store' },
  },
};
