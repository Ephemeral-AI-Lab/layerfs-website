// pjdfstest results, read at build time from each release's files (copied unchanged into
// data/pjdfstest/v<version>/, mirroring benchmark/data/pjdfstest in the LayerFS repo).
// The classic pjdfstest suite runs every test file once in a LayerFS Workspace and once on
// the Sandbox's own disk, as uid 501 (never root), through the JS SDK. Only an assertion
// that fails on LayerFS and passes on the reference counts against LayerFS. Numbers are
// copied, never recomputed.
import { parseCsv } from './fsBenchPro';

const files = import.meta.glob('/data/pjdfstest/*/*.csv', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const summaries = import.meta.glob('/data/pjdfstest/*/summary.json', { import: 'default', eager: true }) as Record<string, Summary>;
const csv = (version: string, name: string) => {
  const key = Object.keys(files).find((k) => k.endsWith(`/v${version}/${name}.csv`));
  return key ? parseCsv(files[key]) : [];
};

export type Arm = 'layerfs' | 'sandbox-disk';
interface Totals { files: number; files_pass: number; files_fail: number; files_skip: number; planned: number; passed: number; failed: number; skipped: number; todo: number; missing: number }
interface Summary {
  run: string;
  files: number;
  totals: Record<Arm, Totals>;
  layerfs_only: number;
  layerfs_only_cascade: number;
  layerfs_only_files: string[];
  sandbox_disk_only: number;
}

// The four classes the LayerFS-only failures reduce to, as the release's data README and
// run record state them (each reproduced there with a few pjdfstest calls), each tied to
// the deliberate format limit (scope.ts) that produces it.
export const CLASSES = [
  { limit: 'nodes' as const, name: 'FIFO and UNIX socket nodes', calls: 'mkfifo, mknod … f, bind', layerfs: 'EPERM', disk: '0', rows: 214, note: 'Most cascades follow from this: later calls on a node that was never created.' },
  { limit: 'modes' as const, name: 'Set-id and sticky bits for the owner', calls: 'create 04777, chmod 06555, chmod 01700', layerfs: 'EPERM', disk: '0', rows: 37, note: '' },
  { limit: 'times' as const, name: 'atime kept apart from mtime', calls: 'utimensat, then lstat atime', layerfs: 'atime = mtime', disk: 'as set', rows: 16, note: '' },
  { limit: 'times' as const, name: 'ctime on chmod, link, unlink, rename', calls: 'chmod, link, unlink of another link, rename onto a linked target', layerfs: 'unchanged', disk: '+1 s', rows: 6, note: '' },
];

export interface DirRow { dir: string; arm: Arm; files: number; planned: number; passed: number; failed: number; skipped: number }

export interface PjdRelease {
  version: string;
  commit: string;
  summary: Summary;
  dirs: DirRow[];
  env: Record<string, string>;
}

function release(version: string, commit: string): PjdRelease {
  const key = Object.keys(summaries).find((k) => k.includes(`/v${version}/`))!;
  return {
    version,
    commit,
    summary: summaries[key],
    dirs: csv(version, 'results-by-dir').map((r) => ({
      dir: r.dir, arm: r.arm as Arm, files: Number(r.files), planned: Number(r.planned),
      passed: Number(r.passed), failed: Number(r.failed), skipped: Number(r.skipped),
    })),
    env: Object.fromEntries(csv(version, 'environment').map((r) => [r.field, r.value])),
  };
}

export const PJDFSTEST = [release('1.0.0', 'e5c7aaae05')];
export const latestPjd = () => PJDFSTEST[PJDFSTEST.length - 1];

/** Per test directory, both arms' passed counts (directories where neither passes anything are left out). */
export function byDir(r: PjdRelease) {
  const names = [...new Set(r.dirs.map((d) => d.dir))];
  return names
    .map((dir) => {
      const l = r.dirs.find((d) => d.dir === dir && d.arm === 'layerfs')!;
      const d = r.dirs.find((x) => x.dir === dir && x.arm === 'sandbox-disk')!;
      return { dir, planned: l.planned, layerfs: l.passed, disk: d.passed };
    })
    .filter((x) => x.layerfs + x.disk > 0);
}
