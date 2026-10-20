// fio results, read at build time from each release's CSVs (copied unchanged into
// data/fio/v<version>/, mirroring benchmark/data/fio in the LayerFS repo). fio runs nine
// jobs (sequential and random, buffered and O_DIRECT, one with fsync after every write).
// The page reads the three-arm run when a release has one (three-arm/): LayerFS through
// the JS SDK, libfuse's passthrough_ll as the FUSE baseline, and the kernel's own
// overlayfs; the first two-arm run stays in the data folder. Numbers are copied, never
// recomputed; ratios are derived here.
import { parseCsv } from './fsBenchPro';

const files = import.meta.glob('/data/fio/**/*.csv', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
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
  pt?: Side; // passthrough_ll FUSE baseline, when the run had one
  disk: Side;
  vsPt: number; // LayerFS ÷ FUSE baseline bandwidth (NaN when the baseline failed or is absent)
  ratio: number; // LayerFS ÷ kernel overlayfs bandwidth
  comparable: boolean; // false for fsync=1: a Disposable Workspace's fsync flushes nothing
  cacheServed: boolean; // every arm's p50 under 2 µs: the page cache answered, not the filesystem
}

export interface FioRelease {
  version: string;
  commit: string;
  run: 'three-arm' | 'two-arm';
  jobs: FioJob[];
  commitRow: { ms: number; logical: number; newStored: number };
  env: Record<string, string>;
}

function release(version: string, commit: string): FioRelease {
  const three = csv(version, 'three-arm/results').length > 0;
  const dir = three ? 'three-arm/' : '';
  const rows = csv(version, dir + 'results');
  const side = (r: Record<string, string>): Side => ({
    bw: Number(r.bw_mb_s), iops: Number(r.iops), p50: Number(r.clat_p50_us), p99: Number(r.clat_p99_us), result: r.result, cache: r.cache_state,
  });
  // Jobs and directions from the LayerFS rows: a failed run records no direction.
  const keys = [...new Set(rows.filter((r) => r.arm === 'layerfs').map((r) => `${r.job}|${r.ddir}`))];
  const c = csv(version, dir + 'commit')[0];
  return {
    version,
    commit,
    run: three ? 'three-arm' : 'two-arm',
    jobs: keys.map((key) => {
      const [job, ddir] = key.split('|');
      const of = (arm: string) => rows.find((r) => r.job === job && r.ddir === ddir && r.arm === arm);
      const l = of('layerfs')!, d = of('sandbox-disk')!;
      const p = of('passthrough-fuse') ?? rows.find((r) => r.job === job && r.arm === 'passthrough-fuse' && r.result !== 'PASS');
      const pt = p ? side(p) : undefined;
      const sides = [side(l), side(d), ...(pt && pt.result === 'PASS' ? [pt] : [])];
      return {
        job: l.rw === 'randrw' ? `${job} (${ddir})` : job,
        rw: l.rw, bs: l.bs, numjobs: Number(l.numjobs), direct: l.direct === '1', sync: l.sync, size: l.size,
        layerfs: side(l), pt, disk: side(d),
        vsPt: pt && pt.result === 'PASS' ? Number(l.bw_mb_s) / pt.bw : NaN,
        ratio: Number(l.bw_mb_s) / Number(d.bw_mb_s),
        comparable: l.sync !== 'fsync=1',
        cacheServed: sides.every((s) => s.p50 < 2),
      };
    }),
    commitRow: { ms: Number(c.commit_ms), logical: Number(c.logical), newStored: Number(c.newStored) },
    env: Object.fromEntries(csv(version, dir + 'environment').map((r) => [r.field, r.value])),
  };
}

export const FIO = [release('1.0.0', 'e5c7aaae05')];
export const latestFio = () => FIO[FIO.length - 1];
