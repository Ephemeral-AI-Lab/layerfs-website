// SDK 2.0 helpers derived from sdk-data.ts (SDK_SOURCE.ref): family grouping, public refusal
// codes, GitHub skill links, render-time inline formatting (without mentioning Python), and
// conversion of console blocks into Example terminal sessions.
import type { CliStep } from './cli-examples';
import type { Example, Step } from './examples';
import {
  FAMILY_COUNT,
  SDK_CALLS,
  SDK_FAMILIES,
  SDK_SOURCE,
  getFamily,
  type SdkCall,
  type SdkFamily,
} from './sdk-data';

export const GITHUB_TAG = SDK_SOURCE.ref;
export const REPO_URL = SDK_SOURCE.repo;

export const WORK_FAMILY_IDS = ['project', 'branch', 'commit', 'file', 'workspace', 'sandbox'] as const;
export const ADMIN_FAMILY_IDS = ['home', 'machine', 'store', 'backup'] as const;

export const WORK_FAMILIES: SdkFamily[] = WORK_FAMILY_IDS.map((id) => {
  const f = getFamily(id);
  if (!f) throw new Error(`sdk-calls.ts: missing Work family "${id}"`);
  return f;
});

export const ADMIN_FAMILIES: SdkFamily[] = ADMIN_FAMILY_IDS.map((id) => {
  const f = getFamily(id);
  if (!f) throw new Error(`sdk-calls.ts: missing Admin family "${id}"`);
  return f;
});

if (WORK_FAMILIES.length + ADMIN_FAMILIES.length !== FAMILY_COUNT) {
  throw new Error('sdk-calls.ts: Work + Admin groups do not cover all families in sdkData');
}

export interface PublicErrorCode {
  code: string;
  folded: string[];
  meaning: string;
  fix: string;
}

export const ERROR_CODES: PublicErrorCode[] = [
  {
    code: 'NotFound',
    folded: ['NoSuchStore', 'NoSuchProject', 'NoSuchBranch', 'NoSuchCommit', 'NoSuchPath', 'NoSuchSandbox', 'NoStore', 'NoCommit', 'NotInHistory', 'NotMounted', 'Removed', 'NoMatch'],
    meaning: 'The named Store, project, Branch, Commit, path, Sandbox, Workspace, machine, or bucket does not exist (or text matched nothing).',
    fix: 'List what exists (`store list`, `branch list`, `sandbox list`, `file list`) and create or select the target.',
  },
  {
    code: 'Exists',
    folded: ['NameTaken'],
    meaning: 'A Store, project, Branch, machine, Sandbox, or bucket with that name or backing target already exists.',
    fix: 'Pick a new name or inspect existing records before retrying.',
  },
  {
    code: 'InUse',
    folded: ['MountsActive'],
    meaning: 'A Sandbox still holds mounted Workspaces, an open Store lease is active, or a machine holds Stores.',
    fix: 'Commit and unmount Workspaces (`workspace unmount`), close Node processes (`close()`), or pass `--force` where supported.',
  },
  {
    code: 'Busy',
    folded: [],
    meaning: 'An operation already holds the entity (`op`), no daemon channel is free, or SQLite hit a lock before any write.',
    fix: 'Inspect `op` on `store get`, `machine get`, or `sandbox get` and wait for it to finish; do not retry blindly.',
  },
  {
    code: 'Unresolved',
    folded: [],
    meaning: 'An earlier operation ended `Unknown` and its process is gone, so mutations stay blocked until cleared.',
    fix: 'Inspect live state (`store get --with live`, `machine get --with live`, `sandbox get`) and run the clearing command named in `fix`.',
  },
  {
    code: 'Conflict',
    folded: ['HeadMoved'],
    meaning: 'Two sides modified the same path, a Branch head moved, or `main` gained Layers since the Branch forked.',
    fix: 'Merge `main` into the Branch, resolve conflict markers in a Workspace, or pass `--force` only when overwriting is intended.',
  },
  {
    code: 'Dirty',
    folded: [],
    meaning: '`workspace.unmount` refused because the overlay has uncommitted changes (`changes` lists them).',
    fix: 'Run `workspace commit`, or pass `discard: true` (`--discard`) only to abandon uncommitted work.',
  },
  {
    code: 'Capacity',
    folded: ['NoSpace'],
    meaning: 'A Sandbox daemon reached its Workspace cap (default 16, configurable 1–256) or disk space ran out.',
    fix: 'Unmount finished Workspaces, create another Sandbox, or free unused images with `machine prune`.',
  },
  {
    code: 'InvalidInput',
    folded: ['NotFile', 'IsDirectory', 'NotDirectory', 'NotEmpty', 'Binary', 'ReservedName', 'ReadOnly', 'NoMergeBase', 'TooLarge', 'AmbiguousMatch'],
    meaning: 'Malformed argument, unknown option or `--with` section, `main` mutation/mount, or folder-scope violation (`out of scope: ...`).',
    fix: 'Follow the returned `fix` (for example fork a Branch before mounting/writing) and check argument rules.',
  },
  {
    code: 'Unsupported',
    folded: ['OldStore'],
    meaning: 'Disallowed by host platform rules, missing host tool (`missing`), removed platform, or an unmigrated 1.1.0 home/Store.',
    fix: 'Follow `fix` (`home init --adopt`, `mv <home> <home>.old && layerfs home init`, `unset LAYERFS_HOME`, or `store upgrade`).',
  },
  {
    code: 'Unavailable',
    folded: ['Denied', 'Unauthorized', 'StaleSandbox', 'StaleStore', 'Timeout'],
    meaning: 'Machine, worker, Sandbox daemon, database, or bucket is stopped, unreachable, or rejected credentials.',
    fix: 'Run the matching `<family> doctor`, start the machine (`machine start`), or refresh credentials.',
  },
  {
    code: 'Failed',
    folded: ['UnknownMethod', 'Cancelled'],
    meaning: 'The operation started and failed; if `attempted: true` is present, the outcome is uncertain.',
    fix: 'When `attempted: true` is set, read state first (`store get`, `sandbox get`, `workspace status`); otherwise fix the cause in `message`.',
  },
  {
    code: 'Unknown',
    folded: [],
    meaning: 'The request was sent, but the reply was lost or LayerFS cannot prove whether the mutation landed.',
    fix: 'Never retry blindly. Read current state first, or cancel a hung command with `workspace cancel <ws> --exec <id>`.',
  },
];

export const PROGRESS_CALLS: SdkCall[] = SDK_CALLS.filter((c) =>
  c.args.some((a) => a.name === 'on_progress'),
);

export const QUIET_CALLS: SdkCall[] = SDK_CALLS.filter((c) =>
  c.returns.some((r) => r.form === 'call' && /writes no call-log line/i.test(r.keys)),
);

export const WITH_CALLS: SdkCall[] = SDK_CALLS.filter((c) =>
  /--with\b/.test(c.signatures.cli),
);

export const WORK_MCP_CALLS: SdkCall[] = SDK_CALLS.filter((c) => c.mcp === 'work');
export const ADMIN_ONLY_MCP_CALLS: SdkCall[] = SDK_CALLS.filter((c) => c.mcp === 'admin');

export const callAnchor = (family: string, method: string): string => `${family}-${method}`;

export const sanitizeSdkText = (text: string): string =>
  text
    .replace(/\bNode and Python\b/g, 'Node')
    .replace(/,\s*`python`\s+or\b/g, ' or')
    .replace(/,\s*python\s+or\b/g, ' or');

const escapeHtml = (s: string): string =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export function formatInlineSdk(raw: string): string {
  const escaped = escapeHtml(sanitizeSdkText(raw));
  return escaped.replace(/`([^`]+)`/g, '<code>$1</code>');
}

export function consoleToExample(title: string, code: string): { example: Example; cli: CliStep[] } | null {
  const steps: Step[] = [];
  const cli: CliStep[] = [];
  let curCmd: string | null = null;
  let curOut: string[] = [];

  const flush = () => {
    if (curCmd === null) return;
    const out = curOut.length ? curOut.join('\n') : undefined;
    steps.push({ say: '', call: curCmd, ...(out ? { out } : {}) });
    cli.push({ cmd: curCmd, ...(out ? { out } : {}) });
    curCmd = null;
    curOut = [];
  };

  for (const line of code.split('\n')) {
    if (line.startsWith('$ ')) {
      flush();
      curCmd = line.slice(2);
    } else if (curCmd !== null) {
      curOut.push(line);
    }
  }
  flush();

  if (steps.length === 0) return null;
  return { example: { title, steps }, cli };
}

const blob = (path: string, anchor = '') => `${REPO_URL}/blob/${GITHUB_TAG}/${path}${anchor}`;

export const skill = {
  dir: `${REPO_URL}/tree/${GITHUB_TAG}/.agents/skills/layerfs-js-sdk`,
  main: blob('.agents/skills/layerfs-js-sdk/SKILL.md'),
};

export type SkillPart =
  | 'overview'
  | 'cli'
  | 'migration'
  | 'errors'
  | (typeof WORK_FAMILY_IDS)[number]
  | (typeof ADMIN_FAMILY_IDS)[number];

export const skillRefs: Record<SkillPart, [string, string][]> = {
  overview: [
    ['SKILL.md', blob('.agents/skills/layerfs-js-sdk/SKILL.md')],
    ['2.0 manual · calls.md', blob('docs/versioned/2.0.0/calls.md')],
  ],
  cli: [
    ['front-ends · CLI', blob('docs/architecture/api/front-ends/README.md', '#the-layerfs-command')],
    ['2.0 manual · calls.md', blob('docs/versioned/2.0.0/calls.md')],
  ],
  migration: [
    ['2.0 manual · migration.md', blob('docs/versioned/2.0.0/migration.md')],
  ],
  errors: [
    ['SKILL.md · Rules', blob('.agents/skills/layerfs-js-sdk/SKILL.md', '#rules')],
    ['errors-and-events.md', blob('docs/architecture/api/calls/errors-and-events.md')],
  ],
  ...Object.fromEntries(
    SDK_FAMILIES.map((f) => [
      f.id,
      [
        [`methods/${f.id}.md`, blob(`.agents/skills/layerfs-js-sdk/references/methods/${f.id}.md`)],
        [`architecture/api/sdk/${f.id}.md`, f.githubUrl],
      ],
    ]),
  ),
} as Record<SkillPart, [string, string][]>;
