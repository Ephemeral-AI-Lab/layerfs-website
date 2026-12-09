// Vendor LayerFS 2.0 benchmark report.md files from a pinned layerfs-benchmark git ref
// (read-only via `git show`, never reading the upstream working tree) into data/bench/2.0.0/
// alongside a source.json provenance record.
//
//   node scripts/vendor-bench.mjs [--repo /data/src/layerfs-benchmark] [--ref adfa4f402] [--out data/bench/2.0.0]
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const GITHUB_REPO = 'https://github.com/Ephemeral-AI-Lab/layerfs-benchmark';

const SUITES = [
  'branch-calls',
  'branch-count',
  'compact',
  'compression',
  'concurrent-commits',
  'dedupe',
  'deltas',
  'directory-ops',
  'file-reads',
  'file-writes',
  'fio',
  'git-status',
  'history-depth',
  'history-growth',
  'history-reads',
  'large-file-edit',
  'mdtest',
  'repeat-cycles',
  'smallfile',
  'tiny-files-read',
  'tiny-files-write',
];

const BATCHES = {
  sqlite: {
    dateDir: '2026-12-02',
    layerfsCommit: 'c85cef5569001736d6292411f3ecbcb5658c1e12',
    upstreamTemplate: 'result/2026-12-02/<suite>/c85cef5569001736d6292411f3ecbcb5658c1e12/report.md',
  },
  postgresql: {
    dateDir: '2026-12-03',
    layerfsCommit: 'c85cef5569001736d6292411f3ecbcb5658c1e12',
    upstreamTemplate: 'result/2026-12-03/<suite>/c85cef5569001736d6292411f3ecbcb5658c1e12/postgresql/report.md',
  },
  deltabox: {
    dateDir: '2026-12-07',
    layerfsCommit: '27dcb85dc6fa45cb3c65396d2e6957bfa6ed4109',
    deltaboxLiteCommit: '2c8765964782b26385f8b19140e63240090fbad7',
    upstreamTemplate: 'result/2026-12-07/deltabox/27dcb85dc6fa45cb3c65396d2e6957bfa6ed4109/<kind>/report.md',
  },
};

function parseArgs(argv) {
  const opts = {
    repo: '/data/src/layerfs-benchmark',
    ref: 'adfa4f402',
    out: join(ROOT, 'data/bench/2.0.0'),
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      console.log('usage: node scripts/vendor-bench.mjs [--repo <dir>] [--ref <git-ref>] [--out <dir>]');
      process.exit(0);
    }
    const eq = arg.indexOf('=');
    const key = eq >= 0 ? arg.slice(0, eq) : arg;
    const next = () => (eq >= 0 ? arg.slice(eq + 1) : argv[++i]);
    if (key === '--repo') opts.repo = next();
    else if (key === '--ref') opts.ref = next();
    else if (key === '--out') opts.out = resolve(process.cwd(), next());
    else throw new Error(`unknown argument: ${arg}`);
    if (opts.repo === undefined || opts.ref === undefined || opts.out === undefined) {
      throw new Error(`missing value for ${key}`);
    }
  }
  return opts;
}

const git = (repo, args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' });

const { repo, ref, out } = parseArgs(process.argv.slice(2));
const commit = git(repo, ['rev-parse', '--verify', `${ref}^{commit}`]).trim();
const shortCommit = commit.slice(0, 9);

const manifest = [];

for (const suite of SUITES) {
  for (const backend of ['sqlite', 'postgresql']) {
    const upstreamPath = BATCHES[backend].upstreamTemplate.replace('<suite>', suite);
    const localRel = `${backend}/${suite}/report.md`;
    manifest.push({ backend, suite, upstreamPath, localRel });
  }
}

for (const kind of ['speed', 'storage']) {
  const upstreamPath = BATCHES.deltabox.upstreamTemplate.replace('<kind>', kind);
  const localRel = `deltabox/${kind}/report.md`;
  manifest.push({ backend: 'deltabox', suite: kind, upstreamPath, localRel });
}

const outRoot = resolve(out);
mkdirSync(outRoot, { recursive: true });

const sourceFile = join(outRoot, 'source.json');
if (existsSync(sourceFile)) {
  try {
    const previous = JSON.parse(readFileSync(sourceFile, 'utf8'));
    const nextFiles = new Set(manifest.map((item) => item.localRel));
    if (Array.isArray(previous?.files)) {
      for (const entry of previous.files) {
        const rel = entry?.local;
        if (typeof rel !== 'string' || !rel.endsWith('.md') || isAbsolute(rel) || nextFiles.has(rel)) continue;
        const target = resolve(outRoot, rel);
        if (target.startsWith(outRoot + sep)) {
          rmSync(target, { force: true });
        }
      }
    }
  } catch {}
}

for (const item of manifest) {
  const content = git(repo, ['show', `${commit}:${item.upstreamPath}`]);
  const dest = join(outRoot, item.localRel);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, content);
}

const source = {
  repo: GITHUB_REPO,
  ref,
  commit,
  shortCommit,
  batches: BATCHES,
  suites: SUITES,
  files: manifest.map((m) => ({
    local: m.localRel,
    upstream: m.upstreamPath,
    backend: m.backend,
    suite: m.suite,
  })),
};

writeFileSync(sourceFile, JSON.stringify(source, null, 2) + '\n');
console.log(`vendored ${manifest.length} reports from ${ref} (${shortCommit}) into ${out}`);
