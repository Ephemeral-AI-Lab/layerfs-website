// fio results, read at build time from each release's CSVs (copied unchanged into
// data/fio/v<version>/, mirroring benchmark/data/fio in the LayerFS repo). fio runs ten
// jobs (sequential and random, buffered and O_DIRECT, one with fsync after every write) in
// a LayerFS Workspace and on the Sandbox's own disk, through the JS SDK. Numbers are
// copied, never recomputed; ratios are derived here.
import { parseCsv } from './fsBenchPro';

const files = import.meta.glob('/data/fio/*/*.csv', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const csv = (version: string, name: string) => {
  const key = Object.keys(files).find((k) => k.endsWith(`/v${version}/${name}.csv`));
  return key ? parseCsv(files[key]) : [];
};

export interface Side { bw: number; iops: number; p50: number; p99: number; result: string; cache: string }
export interface FioJob {
  job: string; // job name, with the direction for a mixed job
  rw: string;
  bs: string;
  numjobs: number;
  direct: boolean;
  sync: string;
  size: string;
  layerfs: Side;
  disk: Side;
  ratio: number; // LayerFS ÷ disk bandwidth
  comparable: boolean; // false for fsync=1: a Disposable Workspace's fsync flushes nothing
}

export interface FioRelease {
  version: string;
  commit: string;
  jobs: FioJob[];
  commitRow: { ms: number; logical: number; newStored: number };
  env: Record<string, string>;
}

function release(version: string, commit: string): FioRelease {
  const rows = csv(version, 'results');
  const side = (r: Record<string, string>): Side => ({
    bw: Number(r.bw_mb_s), iops: Number(r.iops), p50: Number(r.clat_p50_us), p99: Number(r.clat_p99_us), result: r.result, cache: r.cache_state,
  });
  const keys = [...new Set(rows.map((r) => `${r.job}|${r.ddir}`))];
  const c = csv(version, 'commit')[0];
  return {
    version,
    commit,
    jobs: keys.map((key) => {
      const [job, ddir] = key.split('|');
      const l = rows.find((r) => r.job === job && r.ddir === ddir && r.arm === 'layerfs')!;
      const d = rows.find((r) => r.job === job && r.ddir === ddir && r.arm === 'sandbox-disk')!;
      return {
        job: l.rw === 'randrw' ? `${job} (${ddir})` : job,
        rw: l.rw, bs: l.bs, numjobs: Number(l.numjobs), direct: l.direct === '1', sync: l.sync, size: l.size,
        layerfs: side(l), disk: side(d), ratio: Number(l.bw_mb_s) / Number(d.bw_mb_s), comparable: l.sync !== 'fsync=1',
      };
    }),
    commitRow: { ms: Number(c.commit_ms), logical: Number(c.logical), newStored: Number(c.newStored) },
    env: Object.fromEntries(csv(version, 'environment').map((r) => [r.field, r.value])),
  };
}

export const FIO = [release('1.0.0', 'e5c7aaae05')];
export const latestFio = () => FIO[FIO.length - 1];
