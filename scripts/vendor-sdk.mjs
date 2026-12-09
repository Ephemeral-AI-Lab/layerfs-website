// Vendor LayerFS SDK reference markdown files from a pinned git ref (never the upstream
// working tree) into data/sdk/<version>/ alongside a source.json provenance record.
//
//   node scripts/vendor-sdk.mjs [--repo /data/src/layerfs] [--ref v2.0.0-rc.2] [--out data/sdk/2.0.0]
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const UPSTREAM_PATH = 'docs/architecture/api/sdk';
const GITHUB_REPO = 'https://github.com/Ephemeral-AI-Lab/layerfs';

function parseArgs(argv) {
  const opts = {
    repo: '/data/src/layerfs',
    ref: 'v2.0.0-rc.2',
    out: join(ROOT, 'data/sdk/2.0.0'),
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      console.log('usage: node scripts/vendor-sdk.mjs [--repo <dir>] [--ref <git-ref>] [--out <dir>]');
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
const treePaths = git(repo, ['ls-tree', '--name-only', commit, `${UPSTREAM_PATH}/`])
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => line.endsWith('.md'))
  .sort();

if (!treePaths.includes(`${UPSTREAM_PATH}/README.md`)) {
  throw new Error(`${ref} (${commit}) is missing ${UPSTREAM_PATH}/README.md`);
}

mkdirSync(out, { recursive: true });
const sourceFile = join(out, 'source.json');
if (existsSync(sourceFile)) {
  const previous = JSON.parse(readFileSync(sourceFile, 'utf8'));
  if (Array.isArray(previous?.files)) {
    for (const entry of previous.files) {
      if (
        typeof entry === 'string' &&
        entry.endsWith('.md') &&
        !entry.includes('/') &&
        !entry.includes('\\') &&
        entry !== '.' &&
        entry !== '..'
      ) {
        rmSync(join(out, entry), { force: true });
      }
    }
  }
}

const files = [];
for (const treePath of treePaths) {
  const name = treePath.slice(UPSTREAM_PATH.length + 1);
  const content = git(repo, ['show', `${commit}:${treePath}`]);
  writeFileSync(join(out, name), content);
  files.push(name);
}

const source = {
  repo: GITHUB_REPO,
  ref,
  commit,
  path: UPSTREAM_PATH,
  files,
};
writeFileSync(join(out, 'source.json'), JSON.stringify(source, null, 2) + '\n');

console.log(`vendored ${files.length} files from ${ref} (${commit.slice(0, 10)}) into ${out}`);
