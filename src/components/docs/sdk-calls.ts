// The SDK's 29 public calls by family, in reference order: the SDK page's table and call
// blocks and the sidebar's family folders both read this list. Checked against sdk/js
// on main 00226a2290.
import { GITHUB } from '../nav';

export const families = ['project', 'branch', 'fs', 'sandbox'] as const;
export type Family = (typeof families)[number];

// [family, method, positional arguments]
export const calls: [Family, string, string][] = [
  ['project', 'init', 'sourcePath'],
  ['project', 'list_branches', 'pageSize?, pagePos?'],
  ['branch', 'fork', 'name, fromRef?'],
  ['branch', 'list_commits', 'branch, pageSize?, pagePos?'],
  ['branch', 'diff_commits', 'from, to, pageSize?, pagePos?, options?'],
  ['branch', 'diff_branches', 'from, to, pageSize?, pagePos?, options?'],
  ['branch', 'merge', 'a, b, name, message?'],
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
  ['sandbox', 'create', 'name, project, image, options?'],
  ['sandbox', 'mount', 'id, branch'],
  ['sandbox', 'exec', 'id, path, command, message?'],
  ['sandbox', 'status', 'id, path'],
  ['sandbox', 'commit', 'id, path, message?, force?'],
  ['sandbox', 'unmount', 'id, path, discard?'],
  ['sandbox', 'close', 'id'],
];

// The anchor of one call's block on the SDK page (Method.astro uses the same rule).
export const callAnchor = (family: string, method: string) => `${family}-${method}`;

// The layerfs-js-sdk agent skill on main: the guide coding agents read to use the SDK.
// Each part of the SDK page links the skill file that covers it: [label, url].
const SKILL_DIR = `${GITHUB}/tree/main/.agents/skills/layerfs-js-sdk`;
const file = (path: string, anchor = '') => `${GITHUB}/blob/main/.agents/skills/layerfs-js-sdk/${path}${anchor}`;
export const skill = { dir: SKILL_DIR, main: file('SKILL.md') };
export const skillRefs: Record<'agents' | 'client' | Family | 'errors', [string, string][]> = {
  agents: [['SKILL.md · How an agent works', file('SKILL.md', '#how-an-agent-works-in-layerfs')]],
  client: [
    ['SKILL.md · Import the SDK', file('SKILL.md', '#import-the-sdk')],
    ['SKILL.md · Connect to a project', file('SKILL.md', '#connect-to-a-project')],
  ],
  project: [['methods/project.md', file('references/methods/project.md')]],
  branch: [['methods/branch.md', file('references/methods/branch.md')]],
  fs: [
    ['methods/fs-read.md', file('references/methods/fs-read.md')],
    ['methods/fs-write.md', file('references/methods/fs-write.md')],
  ],
  sandbox: [['methods/sandbox.md', file('references/methods/sandbox.md')]],
  errors: [
    ['SKILL.md · Rules', file('SKILL.md', '#rules')],
    ['rules/conflicts.md', file('references/rules/conflicts.md')],
    ['rules/lww.md', file('references/rules/lww.md')],
  ],
};
