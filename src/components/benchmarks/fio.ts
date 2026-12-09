// fio results: 2.0.0 reports (SQLite and PostgreSQL, read from data/bench/2.0.0/) plus the
// archived 1.0.0 three-arm CSV release (data/fio/v1.0.0/) kept for the collapsed archive
// section. Numbers are parsed directly and never recomputed.
import { parseCsv } from './csv';
import {
  type Backend,
  BENCH_SOURCE,
  benchBlobUrl,
  benchTreeUrl,
  findSection,
  loadSuiteReports,
  parseNum,
  stripMd,
} from './report';

const files = import.meta.glob('/data/fio/**/*.csv', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const csv = (version: string, name: string) => {
  const key = Object.keys(files).find((k) => k.endsWith(`/v${version}/${name}.csv`));
  return key ? parseCsv(files[key]) : [];
};

export interface Side { bw: number; iops: number; p50: number; p99: number; result: string; cache: string }
export interface FioJob {
  job: string;
  rw: string;
  bs: string;
  numjobs: number;
  direct: boolean;
  sync: string;
  size: string;
  layerfs: Side;
  pt?: Side;
  disk: Side;
  vsPt: number;
  ratio: number;
  comparable: boolean;
  cacheServed: boolean;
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

export interface Fio2Row {
  case: string;
  size: string;
  mountMs: number;
  execMs: number;
  commitMs: number;
  unmountMs: number;
  mibPerSec: string;
  iops: string;
  figureLabel: string;
}

export interface Fio2Backend {
  backend: Backend;
  label: string;
  date: string;
  layerfsCommit: string;
  machine: string;
  store: string;
  outcome: string;
  reportUrl: string;
  rows: Fio2Row[];
  observations: string[];
  limitations: string[];
}

function loadFio2(backend: Backend): Fio2Backend {
  const rep = loadSuiteReports('fio')[backend];
  const batch = BENCH_SOURCE.batches[backend];
  const res = findSection(rep, 'Results').tables[0].rows;
  const figs = findSection(rep, 'Tool figures').tables[0].rows;

  const rows: Fio2Row[] = res.map((r) => {
    const cid = stripMd(r.Case);
    const caseFigs = figs.filter((f) => stripMd(f.Case) === cid);
    const bw = caseFigs.find((f) => f.Figure.includes('MiB/s'));
    const io = caseFigs.find((f) => f.Figure.includes('IOPS'));
    if (!bw || !io) throw new Error(`fio.ts: missing tool figures for ${cid} (${backend})`);
    return {
      case: cid,
      size: stripMd(r.Size),
      mountMs: parseNum(r.Mount, `fio ${cid} Mount`),
      execMs: parseNum(r.Exec, `fio ${cid} Exec`),
      commitMs: parseNum(r.Commit, `fio ${cid} Commit`),
      unmountMs: parseNum(r.Unmount, `fio ${cid} Unmount`),
      mibPerSec: stripMd(bw.Value),
      iops: stripMd(io.Value),
      figureLabel: stripMd(bw.Figure).replace(' MiB/s', ''),
    };
  });

  return {
    backend,
    label: backend === 'sqlite' ? 'SQLite' : 'PostgreSQL',
    date: rep.date,
    layerfsCommit: batch.layerfsCommit,
    machine: stripMd(rep.run.Machine),
    store: stripMd(rep.run.Store),
    outcome: stripMd(rep.outcome),
    reportUrl: benchBlobUrl(batch.upstreamTemplate.replace('<suite>', 'fio')),
    rows,
    observations: findSection(rep, 'Observations').bullets.map(stripMd),
    limitations: findSection(rep, 'Limitations').bullets.map(stripMd),
  };
}

export const FIO_2_0 = {
  treeUrl: benchTreeUrl('fs-basic/fio'),
  sqlite: loadFio2('sqlite'),
  postgresql: loadFio2('postgresql'),
};
