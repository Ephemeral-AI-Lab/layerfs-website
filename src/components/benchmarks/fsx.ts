// fsx results, read at build time from each release's CSVs (copied unchanged into
// data/fsx/v<version>/, mirroring benchmark/data/fsx in the LayerFS repo). xfstests'
// ltp/fsx checks one file against an in-memory model through a seeded random mix of
// reads, writes, mapped I/O, truncates and range ops, run through sandbox.exec in a
// LayerFS Workspace and in the same Sandbox's own disk. Numbers are copied, never
// recomputed; only sums and ratios are derived here.
import { parseCsv } from './fsBenchPro';

const files = import.meta.glob('/data/fsx/*/*.csv', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const csv = (version: string, name: string) => {
  const key = Object.keys(files).find((k) => k.endsWith(`/v${version}/${name}.csv`));
  return key ? parseCsv(files[key]) : [];
};

export type Arm = 'layerfs' | 'sandbox-disk';

export interface FsxRun {
  variant: string;
  arm: Arm;
  seed: number;
  args: string;
  ops: number;
  result: string; // PASS or FAIL, as fsx reported it
  wallMs: number;
  unsupported: string[]; // ops fsx disabled at start because the filesystem refused them
  firstFailure: string;
}

export interface FsxRelease {
  version: string;
  commit: string;
  runs: FsxRun[];
  commitRow: { ms: number; logical: number; newStored: number };
  env: Record<string, string>;
}

function release(version: string, commit: string): FsxRelease {
  const c = csv(version, 'commit')[0];
  return {
    version,
    commit,
    runs: csv(version, 'results').map((r) => ({
      variant: r.variant,
      arm: r.arm as Arm,
      seed: Number(r.seed),
      args: r.args,
      ops: Number(r.ops),
      result: r.result,
      wallMs: Number(r.wall_ms),
      unsupported: r.unsupported_ops ? r.unsupported_ops.split(';') : [],
      firstFailure: r.first_failure,
    })),
    commitRow: { ms: Number(c.commit_ms), logical: Number(c.logical), newStored: Number(c.newStored) },
    env: Object.fromEntries(csv(version, 'environment').map((r) => [r.field, r.value])),
  };
}

export const FSX = [release('1.0.0', 'e5c7aaae05')];
export const latestFsx = () => FSX[FSX.length - 1];

/** Runs, passes and ops checked per arm. */
export function tallyArm(r: FsxRelease, arm: Arm) {
  const runs = r.runs.filter((x) => x.arm === arm);
  return { runs: runs.length, pass: runs.filter((x) => x.result === 'PASS').length, ops: runs.reduce((a, x) => a + x.ops, 0) };
}

/** Variants in recorded order, each with its args and both arms' seeds and ops/s (Σ ops ÷ Σ wall). */
export function variants(r: FsxRelease) {
  const names = [...new Set(r.runs.map((x) => x.variant))];
  return names.map((name) => {
    const of = (arm: Arm) => r.runs.filter((x) => x.variant === name && x.arm === arm);
    const rate = (xs: FsxRun[]) => xs.reduce((a, x) => a + x.ops, 0) / (xs.reduce((a, x) => a + x.wallMs, 0) / 1000);
    const l = of('layerfs'), d = of('sandbox-disk');
    return { name, args: l[0]?.args ?? '', ops: l.reduce((a, x) => a + x.ops, 0), layerfs: l, disk: d, layerfsRate: rate(l), diskRate: rate(d) };
  });
}

/** Every op either arm disabled, and whether each arm refused it (in any run). */
export function opSupport(r: FsxRelease) {
  const refused = (arm: Arm) => new Set(r.runs.filter((x) => x.arm === arm).flatMap((x) => x.unsupported));
  const l = refused('layerfs'), d = refused('sandbox-disk');
  return [...new Set([...l, ...d])].map((op) => ({ op, layerfs: !l.has(op), disk: !d.has(op) }));
}
