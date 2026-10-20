// smallfile results, read at build time from each release's CSVs (copied unchanged into
// data/smallfile/v<version>/, mirroring benchmark/data/smallfile in the LayerFS repo).
// smallfile runs each small-file operation with 4 threads over the same 100,000 files of
// 4 KiB. The page reads the three-arm run when a release has one (three-arm/): LayerFS
// through the JS SDK, libfuse's passthrough_ll as the FUSE baseline, and the kernel's own
// overlayfs; the first two-arm run stays in the data folder. Numbers are copied, never
// recomputed; ratios are derived here.
import { parseCsv } from './fsBenchPro';

const files = import.meta.glob('/data/smallfile/**/*.csv', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const csv = (version: string, name: string) => {
  const key = Object.keys(files).find((k) => k.endsWith(`/v${version}/${name}.csv`));
  return key ? parseCsv(files[key]) : [];
};

export interface SfOp {
  op: string;
  layerfs: number; // files/s
  pt: number; // files/s, passthrough_ll (NaN when the run had no FUSE baseline)
  disk: number; // files/s, kernel overlayfs
  vsPt: number; // LayerFS ÷ FUSE baseline
  ratio: number; // LayerFS ÷ kernel overlayfs
  ptVsDisk: number; // FUSE baseline ÷ kernel overlayfs: the cost of FUSE alone
  resultL: string;
}

export interface SmallfileRelease {
  version: string;
  commit: string;
  run: 'three-arm' | 'two-arm';
  threads: number;
  filesPerThread: number;
  fileKb: number;
  ops: SfOp[];
  commitRow: { files: number; ms: number; logical: number };
  env: Record<string, string>;
}

function release(version: string, commit: string): SmallfileRelease {
  const three = csv(version, 'three-arm/results').length > 0;
  const dir = three ? 'three-arm/' : '';
  const rows = csv(version, dir + 'results');
  const ops = [...new Set(rows.map((r) => r.op))];
  const c = csv(version, dir + 'commit')[0];
  const rate = (op: string, arm: string) => Number(rows.find((r) => r.op === op && r.arm === arm)?.files_per_s ?? NaN);
  return {
    version,
    commit,
    run: three ? 'three-arm' : 'two-arm',
    threads: Number(rows[0].threads),
    filesPerThread: Number(rows[0].files_per_thread),
    fileKb: Number(rows[0].file_size_kb),
    ops: ops.map((op) => {
      const l = rate(op, 'layerfs'), p = rate(op, 'passthrough-fuse'), d = rate(op, 'sandbox-disk');
      return { op, layerfs: l, pt: p, disk: d, vsPt: l / p, ratio: l / d, ptVsDisk: p / d, resultL: rows.find((r) => r.op === op && r.arm === 'layerfs')!.result };
    }),
    commitRow: { files: Number(c.files), ms: Number(c.commit_ms), logical: Number(c.logical) },
    env: Object.fromEntries(csv(version, dir + 'environment').map((r) => [r.field, r.value])),
  };
}

export const SMALLFILE = [release('1.0.0', 'e5c7aaae05')];
export const latestSmallfile = () => SMALLFILE[SMALLFILE.length - 1];
