// The SDK's calls, in reference order. The Agent SDK page's table and call blocks, the
// Integration SDK page's tables and the sidebar's folders all read these lists. Checked
// against api/agent/sdk/src, api/backend/src and api/runtime/src on the #428 branch at
// fb83195e9e (the method files' own signatures); the site publishes this once #428 is on main. The layerfs command for each
// call is in cli-calls.ts, generated from the CLI's own table.
import { GITHUB } from '../nav';

// The three packages, by who calls them.
export const packages = [
  { name: '@layerfs/agent', who: 'Agents and their scripts', does: 'Everything an agent does on one project: Branches, files, Workspaces and Sandboxes.', href: '/docs/sdk/agent/' },
  { name: '@layerfs/runtime', who: 'Integration hosts', does: 'One LayerFS installation: which projects exist, starting Init, the worker on macOS and Windows, cleanup.', href: '/docs/sdk/integration/#runtime' },
  { name: '@layerfs/backend', who: 'Integration hosts', does: 'What a host shows in its own views: history, storage numbers, live Workspace state, background processes and daemon logs.', href: '/docs/sdk/integration/#backend' },
] as const;

// @layerfs/agent. `LayerFS` holds the two ways to get a client, and `close`.
export const families = ['LayerFS', 'project', 'branch', 'fs', 'workspace', 'sandbox'] as const;
export type Family = (typeof families)[number];

// [family, method, positional arguments]
export const calls: [Family, string, string][] = [
  ['LayerFS', 'open', 'name'],
  ['LayerFS', 'init', 'name, sourcePath, timeout?'],
  ['LayerFS', 'close', ''],
  ['project', 'list_branches', 'pageSize?, pagePos?'],
  ['project', 'list_sandboxes', 'pageSize?, pagePos?'],
  ['branch', 'fork', 'name, fromRef?'],
  ['branch', 'list_commits', 'branch, pageSize?, pagePos?'],
  ['branch', 'diff_commits', 'from, to, pageSize?, pagePos?, options?'],
  ['branch', 'diff_branches', 'from, to, pageSize?, pagePos?, options?'],
  ['branch', 'merge', 'a, b, name, message?, units?'],
  ['branch', 'publish', 'branch, commit?'],
  ['fs', 'read', 'ref, path, startLine?, endLine?'],
  ['fs', 'list', 'ref, path?, pageSize?, pagePos?'],
  ['fs', 'stat', 'ref, path'],
  ['fs', 'grep', 'ref, pattern, path?, pageSize?, pagePos?'],
  ['fs', 'glob', 'ref, pattern, path?, pageSize?, pagePos?'],
  ['fs', 'diff_files', 'leftRef, leftPath, rightRef, rightPath'],
  ['fs', 'blame', 'ref, path, fromLine?'],
  ['fs', 'write', 'branch, path, content, message?'],
  ['fs', 'edit', 'branch, path, oldText, newText, message?'],
  ['fs', 'apply', 'branch, changes, message?'],
  ['fs', 'mkdir', 'branch, path, message?'],
  ['fs', 'rm', 'branch, path, message?'],
  ['fs', 'cp', 'branch, from, to, message?'],
  ['fs', 'mv', 'branch, from, to, message?'],
  ['workspace', 'mount', 'sandbox, branch'],
  ['workspace', 'exec', 'ws, command, message?, sinks?'],
  ['workspace', 'commit', 'ws, message?, force?'],
  ['workspace', 'unmount', 'ws, discard?'],
  ['sandbox', 'create', 'options?'],
  ['sandbox', 'list_workspaces', 'sandbox, pageSize?, pagePos?'],
  ['sandbox', 'close', 'sandbox'],
];

// How a call is written in code: the client's calls on `layerfs`, the factories on the class.
export const callName = (family: string, method: string) =>
  family === 'LayerFS' ? (method === 'close' ? 'layerfs.close' : `LayerFS.${method}`) : `${family}.${method}`;

// The anchor of one call's block (Method.astro uses the same rule). A dotted family, such
// as runtime.project, joins with dashes.
export const callAnchor = (family: string, method: string) => `${family}-${method}`.replace(/\./g, '-');

// @layerfs/runtime and @layerfs/backend: [group, call, arguments, what it answers].
export type HostCall = [string, string, string, string];

export const runtimeCalls: HostCall[] = [
  ['LayerFSRuntime', 'open', 'settings', 'A runtime on one LayerFS home. A missing setting doesn\'t refuse: <code>status().missing</code> lists it'],
  ['runtime', 'status', '', '<code>{ platform, missing, docker, worker, disk, sweep }</code>; <code>sweep</code> is the open-time sweep: <code>null</code>, <code>{ state: "running" }</code> or <code>{ state: "done" | "failed", at, … }</code>'],
  ['runtime', 'close', '', 'Waits for the open-time sweep, then closes its project clients; Workspaces stay mounted. On Windows it drains and ends the worker it started'],
  ['runtime.project', 'list', '', '<code>[{ name, volume, image, source, created, initialized }]</code>'],
  ['runtime.project', 'start_init', 'name, folder, { image, timeout }?', 'A job. It checks the name, folder, image and timeout first, then counts the source, makes the volume and runs one Init'],
  ['runtime.project', 'get_init', 'job', '<code>{ step, scanned, totals, imported, project, error, ended }</code>'],
  ['runtime.project', 'get_state', 'name, since?', 'One project for a host\'s view: its history, Sandboxes and their Workspaces under one <code>version</code>; <code>{ kind: "unchanged" }</code> when <code>since</code> is still current'],
  ['runtime.project', 'remove', 'name, { confirm, stopSandboxes }', 'Deletes the project\'s volume and home entry. <code>confirm</code> must equal the name; <code>Busy</code> while a container uses the volume unless <code>stopSandboxes</code>'],
  ['runtime.worker', 'start', '', 'macOS and Windows: starts or reuses the LayerFS home\'s worker, and stops no other container. Linux has no worker: refused <code>InvalidInput</code>'],
  ['runtime.worker', 'restart', '{ confirm: "restart" }', 'Restarts the worker. It cuts off every project\'s Store calls, so it needs the confirmation'],
  ['runtime.sandbox', 'reclaim', 'name', '<code>{ reclaimed: [ids] }</code>: the project\'s Sandboxes that closed themselves'],
  ['runtime.sandbox', 'list_leftovers', '', 'Containers of this home that belong to no project, or were left stopped'],
  ['runtime.sandbox', 'clean_leftovers', 'names', 'Removes the named leftovers, each once'],
  ['runtime.sandbox', 'list', '', '<code>[{ name, project, sandbox, state, running, startedAt, finishedAt, image, ports, scratch, owned }]</code>: this home\'s Sandbox containers, running or not; <code>scratch</code> is the bytes commands wrote outside every Workspace. It changes nothing'],
  ['runtime.sandbox', 'sweep', '', '<code>{ reclaimed: { project: [ids] }, failed: [{ project, code, message }] }</code>: <code>reclaim</code> for every project of the home with a stopped Sandbox. <code>open</code> runs it once unless <code>sweep: false</code>'],
  ['runtime.volume', 'list', '', '<code>[{ name, size, containers, owner, project, live, removable }]</code>: every Docker volume, with <code>owner</code> <code>"this"</code>, <code>"other"</code> or <code>"unknown"</code>'],
  ['runtime.volume', 'remove', 'names', '<code>{ results: [{ name, ok, message? }] }</code>: removes only volumes <code>list</code> marks <code>removable</code> (this home\'s, no project\'s, used by no container), one <code>docker volume rm</code> each'],
  ['runtime.events', 'subscribe', '{ project, since }?', 'An async iterator of trace lines from every process in this home, each with its <code>actor</code>'],
];

export const backendCalls: HostCall[] = [
  ['LayerFSBackend', 'of', 'layerfs', 'A backend over an open <code>@layerfs/agent</code> client. It opens nothing and is refused once the client is closed'],
  ['backend.store.project', 'get_history', 'since?', 'Branches, newest Commits, Layers and a version, for a history view'],
  ['backend.store.project', 'get_storage', '', 'The Store\'s sizes: <code>logical</code>, <code>canonical</code>, <code>stored</code>, <code>metadata</code>, <code>file</code>, <code>free</code> and their ratios'],
  ['backend.store.project', 'get_comparable', 'ref', '<code>{ commit, root, exact }</code>: the Commit with the same files as a Layer, so it can be diffed; or <code>NotComparable</code>'],
  ['backend.store.project', 'list_overwritten', 'layer, pageSize?, pagePos?', 'What a publish overwrote on main'],
  ['backend.store.branch', 'list_commit_storage', 'branch, pageSize?, pagePos?', 'Each Commit\'s new bytes'],
  ['backend.store.fs', 'get_storage', 'ref, path', 'One file\'s sizes'],
  ['backend.store.fs', 'list_revisions', 'ref, path, pageSize?, pagePos?', 'The Commits that changed one file'],
  ['backend.daemon.workspace', 'status', 'ws', '<code>{ base, baseLayer, branchHead, headMovedSinceMount, activity, overlay, branch }</code>'],
  ['backend.daemon.workspace', 'list_changes', 'ws, pageSize?, pagePos?', 'What changed in a mounted Workspace since its mount'],
  ['backend.daemon.workspace', 'get_storage', 'ws', 'The Workspace overlay\'s sizes'],
  ['backend.daemon.process', 'start', 'ws, command', 'Starts a background process, such as a dev server, and answers its id'],
  ['backend.daemon.process', 'list', 'pageSize?, pagePos?', 'Every Sandbox\'s background processes, each with its <code>sandbox</code>'],
  ['backend.daemon.process', 'cancel', 'process', 'Stops one background process'],
  ['backend.daemon.sandbox', 'get_log', 'sandbox, { lines }?', '<code>{ sandbox, container, text, bytes }</code>: the daemon\'s last lines (1 to 2000, at most 64 KiB)'],
];

// The layerfs-js-sdk agent skill at v1.1.0: the guide coding agents read to use the SDK.
// Each part of the Agent SDK page links the skill file that covers it: [label, url].
const SKILL_DIR = `${GITHUB}/tree/v1.1.0/.agents/skills/layerfs-js-sdk`;
const file = (path: string, anchor = '') => `${GITHUB}/blob/v1.1.0/.agents/skills/layerfs-js-sdk/${path}${anchor}`;
export const skill = { dir: SKILL_DIR, main: file('SKILL.md') };
// The layerfs-sdk-observe skill: reading traces, backend calls and daemon logs.
export const observeSkill = `${GITHUB}/tree/v1.1.0/.agents/skills/layerfs-sdk-observe`;
export const skillRefs: Record<'agents' | 'client' | Family | 'errors', [string, string][]> = {
  agents: [['SKILL.md · How an agent works', file('SKILL.md', '#how-an-agent-works-in-layerfs')]],
  client: [
    ['SKILL.md · Import the SDK', file('SKILL.md', '#import-the-sdk')],
    ['SKILL.md · Connect to a project', file('SKILL.md', '#connect-to-a-project')],
  ],
  LayerFS: [['methods/project.md', file('references/methods/project.md')]],
  project: [['methods/project.md', file('references/methods/project.md')]],
  branch: [['methods/branch.md', file('references/methods/branch.md')]],
  fs: [
    ['methods/fs-read.md', file('references/methods/fs-read.md')],
    ['methods/fs-write.md', file('references/methods/fs-write.md')],
  ],
  workspace: [['methods/workspace.md', file('references/methods/workspace.md')]],
  sandbox: [['methods/sandbox.md', file('references/methods/sandbox.md')]],
  errors: [
    ['SKILL.md · Rules', file('SKILL.md', '#rules')],
    ['rules/conflicts.md', file('references/rules/conflicts.md')],
    ['rules/lww.md', file('references/rules/lww.md')],
  ],
};
