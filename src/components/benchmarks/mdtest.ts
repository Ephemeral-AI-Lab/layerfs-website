// mdtest results: 2.0.0 reports (SQLite and PostgreSQL, read from data/bench/2.0.0/).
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

export interface Mdtest2Row {
  case: string;
  size: string;
  mountMs: number;
  execMs: number;
  commitMs: number;
  unmountMs: number;
  figures: { label: string; value: string }[];
}

export interface Mdtest2Backend {
  backend: Backend;
  label: string;
  date: string;
  layerfsCommit: string;
  machine: string;
  store: string;
  outcome: string;
  reportUrl: string;
  rows: Mdtest2Row[];
  observations: string[];
  limitations: string[];
}

function loadMdtest2(backend: Backend): Mdtest2Backend {
  const rep = loadSuiteReports('mdtest')[backend];
  const batch = BENCH_SOURCE.batches[backend];
  const res = findSection(rep, 'Results').tables[0].rows;
  const figs = findSection(rep, 'Tool figures').tables[0].rows;

  const rows: Mdtest2Row[] = res.map((r) => {
    const cid = stripMd(r.Case);
    const figures = figs
      .filter((f) => stripMd(f.Case) === cid)
      .map((f) => ({ label: stripMd(f.Figure), value: stripMd(f.Value) }));
    return {
      case: cid,
      size: stripMd(r.Size),
      mountMs: parseNum(r.Mount, `mdtest ${cid} Mount`),
      execMs: parseNum(r.Exec, `mdtest ${cid} Exec`),
      commitMs: parseNum(r.Commit, `mdtest ${cid} Commit`),
      unmountMs: parseNum(r.Unmount, `mdtest ${cid} Unmount`),
      figures,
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
    reportUrl: benchBlobUrl(batch.upstreamTemplate.replace('<suite>', 'mdtest')),
    rows,
    observations: findSection(rep, 'Observations').bullets.map(stripMd),
    limitations: findSection(rep, 'Limitations').bullets.map(stripMd),
  };
}

export const MDTEST_2_0 = {
  treeUrl: benchTreeUrl('fs-basic/mdtest'),
  sqlite: loadMdtest2('sqlite'),
  postgresql: loadMdtest2('postgresql'),
};
