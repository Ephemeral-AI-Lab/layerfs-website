// One plugin listing: the folder plugins/<id>/ in the LayerFS repository, copied to
// data/plugins/<id>/ here. Four files, all required:
//   plugin.json  the metadata below: who, where, tags, and every version with its pins
//   README.md    the display page
//   install.md   the install prompt, with placeholders the site fills per version
//   logo.svg     (or logo.png) the logo
// docs/plugins/README.md and docs/plugins/template/ in the LayerFS repository tell authors how to
// prepare them; the build refuses a folder that breaks a rule here.

export const PLATFORMS = {
  linux: 'Linux',
  macos: 'macOS (Docker)',
  'windows-wsl2': 'Windows (WSL2)',
} as const;
export type Platform = keyof typeof PLATFORMS;

// What the plugin builds against in the LayerFS repository.
export const USES = {
  agent: '@layerfs/agent',
  backend: '@layerfs/backend',
  runtime: '@layerfs/runtime',
  daemon: 'layerfs-daemon',
  cli: 'layerfs CLI',
  node: '@layerfs/node',
} as const;
export type Use = keyof typeof USES;

// LayerFS releases a version can name as the one at or before its pinned commit.
export const LAYERFS_VERSIONS = ['v2.0.0', 'v2.0.0-rc.2', 'v1.1.0', 'v1.0.0', 'v0.1.7'] as const;

// preview: works, partly checked; available: used and checked.
export const STATUS = {
  preview: { label: 'preview', tone: 'bg-blue-pale text-blue' },
  available: { label: 'available', tone: 'bg-[#E3F2EA] text-green-text' },
} as const;
export type Status = keyof typeof STATUS;

// One released version of the plugin, newest first in `versions`.
export type Version = {
  version: string; // the plugin's own version, e.g. 0.2.0
  commit: string | null; // the plugin commit for it; only a draft listing may leave it null
  date: string; // YYYY-MM-DD
  layerfs: { version: string; commit: string }; // the LayerFS release and exact commit it was tested with
  notes?: string; // one line: what changed
};

export type Listing = {
  schema: 1;
  id: string;
  name: string;
  summary: string; // one line on the card, at most SUMMARY_MAX characters
  authors: { name: string; github?: string }[];
  license: string;
  repository: string; // https://github.com/<owner>/<repo>
  tags: string[]; // 1 to TAGS_MAX
  platforms: Platform[];
  uses: Use[];
  host?: { name: string; url?: string }; // the tool it plugs into, if any
  status: Status;
  versions: Version[];
  // Set by the maintainer only: why a listing is not complete yet. A draft may leave
  // version commits empty; the site marks it.
  draft?: string;
};

export const SUMMARY_MAX = 90;
export const TAGS_MAX = 6;
export const LOGO_MAX = 64 * 1024;
export const ID_RE = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
export const TAG_RE = /^[a-z0-9](?:[a-z0-9-]{0,22}[a-z0-9])?$/;
export const SHA_RE = /^[0-9a-f]{40}$/;
export const SEMVER_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const REPO_RE = /^https:\/\/github\.com\/([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+)$/;
export const ORG = 'Ephemeral-AI-Lab';
// Ids that are pages of their own under /plugins/.
export const RESERVED = ['submit'];
const LAYERFS = 'https://github.com/Ephemeral-AI-Lab/layerfs';

export const short = (sha?: string | null) => (sha ? sha.slice(0, 10) : '');
export const commitUrl = (repo: string, sha: string) => `${repo}/commit/${sha}`;
export const layerfsCommitUrl = (sha: string) => commitUrl(LAYERFS, sha);
export const owner = (repo: string) => REPO_RE.exec(repo)?.[1] ?? '';
// Official: published from the LayerFS organization. Nobody sets it in plugin.json.
export const isOfficial = (l: Pick<Listing, 'repository'>) => owner(l.repository) === ORG;

// The install prompt names a version's pins with {{version}}, {{commit}}, {{layerfs.version}},
// {{layerfs.commit}} and {{repository}}; the site fills them in for the version shown, so the
// prompt always installs exactly that version's commits.
export function fill(prompt: string, l: Pick<Listing, 'repository'>, v: Version) {
  return prompt
    .replaceAll('{{version}}', v.version)
    .replaceAll('{{commit}}', v.commit ?? '<not pinned yet>')
    .replaceAll('{{layerfs.version}}', v.layerfs.version)
    .replaceAll('{{layerfs.commit}}', v.layerfs.commit || 'main')
    .replaceAll('{{repository}}', l.repository);
}

export type Files = { readme?: string; install?: string; logo?: { ext: string; bytes: number } };
export type Rule = { part: string; label: string; ok: boolean };

// Every rule a listing folder must pass, grouped by the part it concerns. The build fails on
// any that is not ok, naming it; docs/plugins/README.md in the LayerFS repository lists the same.
export function rules(l: Partial<Listing>, f: Files): Rule[] {
  const r: Rule[] = [];
  const add = (part: string, label: string, ok: unknown) => r.push({ part, label, ok: !!ok });
  const id = l.id ?? '';
  const vs = l.versions ?? [];
  const tags = l.tags ?? [];

  add('About', 'Id: a–z, 0–9 and dashes, at most 40 characters, not "submit"', ID_RE.test(id) && !RESERVED.includes(id));
  add('About', 'Name', l.name?.trim());
  add('About', `Summary: one line, ${SUMMARY_MAX} characters at most`, l.summary?.trim() && l.summary.length <= SUMMARY_MAX && !l.summary.includes('\n'));
  add('About', 'An author with a name', l.authors?.length && l.authors.every((a) => a.name?.trim()));
  add('About', 'License', l.license?.trim());
  add('About', 'Repository: https://github.com/<owner>/<repo>', REPO_RE.test(l.repository ?? ''));
  add('About', 'Runs on at least one platform', l.platforms?.length);
  add('About', 'Builds on at least one LayerFS part', l.uses?.length);

  add('Tags', `1 to ${TAGS_MAX} tags`, tags.length >= 1 && tags.length <= TAGS_MAX);
  add('Tags', 'Lowercase a–z, 0–9 and dashes, no repeats', tags.every((t) => TAG_RE.test(t)) && new Set(tags).size === tags.length);

  add('Versions', 'At least one version', vs.length >= 1);
  add('Versions', 'Version numbers x.y.z, newest first, no repeats', vs.every((v) => SEMVER_RE.test(v.version)) && vs.every((v, i) => i === 0 || newer(vs[i - 1].version, v.version)));
  add('Versions', 'Each pins its plugin commit (full 40-character SHA)', vs.every((v) => (l.draft && v.commit === null) || SHA_RE.test(v.commit ?? '')));
  add('Versions', 'Each pins its LayerFS commit (full 40-character SHA)', vs.every((v) => (!v.layerfs?.commit && v.layerfs?.version?.startsWith('v2')) || SHA_RE.test(v.layerfs?.commit ?? '')));
  add('Versions', 'Each names its LayerFS release', vs.every((v) => (LAYERFS_VERSIONS as readonly string[]).includes(v.layerfs?.version)));
  add('Versions', 'Each has a date (YYYY-MM-DD)', vs.every((v) => DATE_RE.test(v.date ?? '')));

  add('Logo', 'logo.svg or logo.png', f.logo && ['svg', 'png'].includes(f.logo.ext));
  add('Logo', 'Under 64 KB', f.logo && f.logo.bytes <= LOGO_MAX);

  add('Display page', 'README.md is written', (f.readme ?? '').trim().length >= 80);
  add('Display page', 'Starts at ## headings (the page shows the name)', !/^#\s/m.test(f.readme ?? ''));

  add('Install prompt', 'install.md is written', (f.install ?? '').trim().length >= 80);
  add('Install prompt', 'Names {{layerfs.commit}}, so it installs the pinned LayerFS', (f.install ?? '').includes('{{layerfs.commit}}') || (vs.length > 0 && vs.every((v) => !v.layerfs?.commit && v.layerfs?.version?.startsWith('v2')) && (f.install ?? '').includes('{{layerfs.version}}')));
  return r;
}

// a newer than b, by x.y.z (a pre-release counts as older than its release).
export function newer(a: string, b: string) {
  const p = (s: string) => {
    const [core, pre] = s.split('-');
    return [...core.split('.').map(Number), pre ? 0 : 1];
  };
  const x = p(a), y = p(b);
  for (let i = 0; i < 4; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
}
