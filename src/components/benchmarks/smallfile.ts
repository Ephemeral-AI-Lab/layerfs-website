// smallfile results, read at build time from each release's CSVs (copied unchanged into
// data/smallfile/v<version>/, mirroring benchmark/data/smallfile in the LayerFS repo).
// smallfile runs each small-file operation with 4 threads over the same 100,000 files of
// 4 KiB, in a LayerFS Workspace and on the Sandbox's own disk, through the JS SDK; one
// Commit follows the LayerFS create. Numbers are copied, never recomputed; ratios are
// derived here.
import { parseCsv } from './fsBenchPro';

const files = import.meta.glob('/data/smallfile/*/*.csv', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const csv = (version: string, name: string) => {
  const key = Object.keys(files).find((k) => k.endsWith(`/v${version}/${name}.csv`));
  return key ? parseCsv(files[key]) : [];
};

export interface SfOp { op: string; layerfs: number; disk: number; ratio: number; layerfsElapsed: number; diskElapsed: number; pctL: number; pctD: number; resultL: string; resultD: string }

export interface SmallfileRelease {
  version: string;
  commit: string;
  threads: number;
  filesPerThread: number;
  fileKb: number;
  ops: SfOp[];
  commitRow: { files: number; ms: number; logical: number };
  env: Record<string, string>;
}

function release(version: string, commit: string): SmallfileRelease {
  const rows = csv(version, 'results');
  const ops = [...new Set(rows.map((r) => r.op))];
  const c = csv(version, 'commit')[0];
  return {
    version,
    commit,
    threads: Number(rows[0].threads),
    filesPerThread: Number(rows[0].files_per_thread),
    fileKb: Number(rows[0].file_size_kb),
    ops: ops.map((op) => {
      const l = rows.find((r) => r.op === op && r.arm === 'layerfs')!;
      const d = rows.find((r) => r.op === op && r.arm === 'sandbox-disk')!;
      return {
        op, layerfs: Number(l.files_per_s), disk: Number(d.files_per_s), ratio: Number(l.files_per_s) / Number(d.files_per_s),
        layerfsElapsed: Number(l.elapsed_s), diskElapsed: Number(d.elapsed_s), pctL: Number(l.pct_files_done), pctD: Number(d.pct_files_done),
        resultL: l.result, resultD: d.result,
      };
    }),
    commitRow: { files: Number(c.files), ms: Number(c.commit_ms), logical: Number(c.logical) },
    env: Object.fromEntries(csv(version, 'environment').map((r) => [r.field, r.value])),
  };
}

export const SMALLFILE = [release('1.0.0', 'e5c7aaae05')];
export const latestSmallfile = () => SMALLFILE[SMALLFILE.length - 1];
