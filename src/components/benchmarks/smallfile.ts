// smallfile results: 2.0.0 reports (SQLite and PostgreSQL, read from data/bench/2.0.0/)
// plus the archived 1.0.0 three-arm CSV release (data/smallfile/v1.0.0/) kept for the
// collapsed archive section. Numbers are parsed directly and never recomputed.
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

const files = import.meta.glob('/data/smallfile/**/*.csv', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const csv = (version: string, name: string) => {
  const key = Object.keys(files).find((k) => k.endsWith(`/v${version}/${name}.csv`));
  return key ? parseCsv(files[key]) : [];
};

export interface SfOp {
  op: string;
  layerfs: number;
  pt: number;
  disk: number;
  vsPt: number;
  ratio: number;
  ptVsDisk: number;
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

export interface Smallfile2Row {
  case: string;
  operation: string;
  mountMs: number;
  execMs: number;
  commitMs: number;
  unmountMs: number;
  filesPerSec: string;
  filesPerSecNum: number;
}

export interface Smallfile2Backend {
  backend: Backend;
  label: string;
  date: string;
  layerfsCommit: string;
  machine: string;
  store: string;
  outcome: string;
  reportUrl: string;
  rows: Smallfile2Row[];
  observations: string[];
  limitations: string[];
}

function loadSmallfile2(backend: Backend): Smallfile2Backend {
  const rep = loadSuiteReports('smallfile')[backend];
  const batch = BENCH_SOURCE.batches[backend];
  const res = findSection(rep, 'Results').tables[0].rows;
  const figs = findSection(rep, 'Tool figures').tables[0].rows;

  const rows: Smallfile2Row[] = res.map((r) => {
    const cid = stripMd(r.Case);
    const fig = figs.find((f) => stripMd(f.Case) === cid);
    if (!fig) throw new Error(`smallfile.ts: missing tool figure for ${cid} (${backend})`);
    const val = stripMd(fig.Value);
    return {
      case: cid,
      operation: stripMd(r.Size),
      mountMs: parseNum(r.Mount, `smallfile ${cid} Mount`),
      execMs: parseNum(r.Exec, `smallfile ${cid} Exec`),
      commitMs: parseNum(r.Commit, `smallfile ${cid} Commit`),
      unmountMs: parseNum(r.Unmount, `smallfile ${cid} Unmount`),
      filesPerSec: val,
      filesPerSecNum: parseNum(val.replace(/\s*files\/s$/, ''), `smallfile ${cid} files/s`),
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
    reportUrl: benchBlobUrl(batch.upstreamTemplate.replace('<suite>', 'smallfile')),
    rows,
    observations: findSection(rep, 'Observations').bullets.map(stripMd),
    limitations: findSection(rep, 'Limitations').bullets.map(stripMd),
  };
}

export const SMALLFILE_2_0 = {
  treeUrl: benchTreeUrl('fs-basic/smallfile'),
  sqlite: loadSmallfile2('sqlite'),
  postgresql: loadSmallfile2('postgresql'),
};
