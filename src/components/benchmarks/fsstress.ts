// fsstress results, read at build time from each release's CSVs (copied unchanged into
// data/fsstress/v<version>/, mirroring benchmark/data/fsstress in the LayerFS repo).
// xfstests' fsstress runs random filesystem operations in a LayerFS Workspace and on the
// Sandbox's own disk; then the Workspace is committed, the Commit forked and mounted
// again, and the two trees compared entry by entry. Numbers are copied, never recomputed;
// only per-op success shares are derived here.
import { parseCsv } from './fsBenchPro';

const files = import.meta.glob('/data/fsstress/*/*.csv', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const csv = (version: string, name: string) => {
  const key = Object.keys(files).find((k) => k.endsWith(`/v${version}/${name}.csv`));
  return key ? parseCsv(files[key]) : [];
};

export type Arm = 'layerfs' | 'sandbox-disk';

export interface StressRun {
  case: string;
  arm: Arm;
  seed: number;
  procs: number;
  ops: number;
  exit: number;
  wallMs: number;
  opsPerS: number;
  errors: number;
}

export interface Capture {
  entries: number;
  bytes: number;
  commitMs: number;
  logical: number;
  newStored: number;
  equal: boolean;
  differences: number;
}

export interface OpRow {
  case: string;
  arm: Arm;
  op: string;
  count: number;
  errno: string; // '0' success, 'skip' nothing to act on, else the error as recorded
}

// The LayerFS-only gaps as the release's data README states them, each reproduced there
// with a standard tool and each a deliberate format limit (scope.ts). Counts are
// operations in c1 / c2.
export const GAPS = [
  { limit: 'absent' as const, gap: 'user.* extended attributes', ops: 'setfattr, getfattr, listfattr, removefattr', layerfs: 'EOPNOTSUPP', c1: 516, c2: 2013 },
  { limit: 'absent' as const, gap: 'fallocate (every mode) and XFS RESVSP/UNRESVSP', ops: 'fallocate(*), xfsctl(XFS_IOC_RESVSP64 / UNRESVSP64)', layerfs: 'EOPNOTSUPP', c1: 593, c2: 2269 },
  { limit: 'rename' as const, gap: 'renameat2(RENAME_EXCHANGE)', ops: 'rename(EXCHANGE)', layerfs: 'EINVAL', c1: 188, c2: 764 },
  { limit: 'links' as const, gap: 'hard link to a symlink', ops: 'link', layerfs: 'EPERM', c1: 31, c2: 128 },
  { limit: 'absent' as const, gap: 'FS_IOC_GETFLAGS / FSGETXATTR / FIEMAP', ops: 'getattr, setxattr (FS_IOC), ioctl(FIEMAP)', layerfs: 'ENOTTY / EOPNOTSUPP', c1: 276, c2: 1241 },
];

export interface FsstressRelease {
  version: string;
  commit: string;
  runs: StressRun[];
  capture: Capture;
  ops: OpRow[];
  env: Record<string, string>;
}

function release(version: string, commit: string): FsstressRelease {
  const c = csv(version, 'capture')[0];
  return {
    version,
    commit,
    runs: csv(version, 'runs').map((r) => ({
      case: r.case,
      arm: r.arm as Arm,
      seed: Number(r.seed),
      procs: Number(r.procs),
      ops: Number(r.ops),
      exit: Number(r.exit),
      wallMs: Number(r.wall_ms),
      opsPerS: Number(r.ops_per_s),
      errors: Number(r.errors_total),
    })),
    capture: {
      entries: Number(c.entries),
      bytes: Number(c.bytes),
      commitMs: Number(c.commit_ms),
      logical: Number(c.logical),
      newStored: Number(c.newStored),
      equal: c.manifest_equal === 'True',
      differences: Number(c.differences),
    },
    ops: csv(version, 'op-errors').map((r) => ({ case: r.case, arm: r.arm as Arm, op: r.op, count: Number(r.count), errno: r.errno })),
    env: Object.fromEntries(csv(version, 'environment').map((r) => [r.field, r.value])),
  };
}

export const FSSTRESS = [release('1.0.0', 'e5c7aaae05')];
export const latestFsstress = () => FSSTRESS[FSSTRESS.length - 1];

/**
 * Per op in one case: the share of attempted calls (skips left out) that succeeded on
 * each arm. An op either arm never attempted is left out.
 */
export function opShares(r: FsstressRelease, kase: string) {
  const names = [...new Set(r.ops.filter((o) => o.case === kase).map((o) => o.op))].sort();
  const share = (op: string, arm: Arm) => {
    const rows = r.ops.filter((o) => o.case === kase && o.arm === arm && o.op === op && o.errno !== 'skip');
    const tried = rows.reduce((a, o) => a + o.count, 0);
    const ok = rows.filter((o) => o.errno === '0').reduce((a, o) => a + o.count, 0);
    return { tried, ok, share: tried ? ok / tried : NaN };
  };
  return names
    .map((op) => ({ op, layerfs: share(op, 'layerfs'), disk: share(op, 'sandbox-disk') }))
    .filter((x) => x.layerfs.tried > 0 || x.disk.tried > 0);
}
