// fio results: 2.0.0 reports (SQLite and PostgreSQL, read from data/bench/2.0.0/).
// Numbers are parsed directly and never recomputed.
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
