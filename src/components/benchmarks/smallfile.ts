// smallfile results: 2.0.0 reports (SQLite and PostgreSQL, read from data/bench/2.0.0/).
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
