// mdtest results: 2.0.0 reports (SQLite and PostgreSQL, read from data/bench/2.0.0/) plus
// the archived 1.0.0 three-arm CSV release (data/mdtest/v1.0.0/) kept for the collapsed
// archive section. Numbers are parsed directly and never recomputed.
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

const files = import.meta.glob('/data/mdtest/**/*.csv', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const csv = (version: string, name: string) => {
  const key = Object.keys(files).find((k) => k.endsWith(`/v${version}/${name}.csv`));
  return key ? parseCsv(files[key]) : [];
};

export type MdArm = 'layerfs' | 'passthrough-fuse' | 'sandbox-disk';
export interface MdRow { case: string; arm: MdArm; procs: number; items: number; unique: boolean; phase: string; opsPerS: number }

export const COLUMNS = ['creation', 'stat', 'read / rename', 'removal'] as const;
export const WRITE_COLUMNS = ['creation', 'removal'] as const;
const column = (phase: string) =>
  phase.endsWith('_creation') ? 'creation' : phase.endsWith('_stat') ? 'stat' : phase.endsWith('_read') || phase.endsWith('_rename') ? 'read / rename' : phase.endsWith('_removal') ? 'removal' : null;

export interface MdtestRelease {
  version: string;
  commit: string;
  run: 'three-arm' | 'two-arm';
  rows: MdRow[];
  commitRow: { files: number; ms: number };
  env: Record<string, string>;
}

function release(version: string, commit: string): MdtestRelease {
  const three = csv(version, 'three-arm/results').length > 0;
  const at = (name: string) => csv(version, (three ? 'three-arm/' : '') + name);
  const c = at('commit')[0];
  return {
    version,
    commit,
    run: three ? 'three-arm' : 'two-arm',
    rows: at('results').map((r) => ({
      case: r.case, arm: r.arm as MdArm, procs: Number(r.procs), items: Number(r.items_per_proc),
      unique: r.unique_dir === 'yes', phase: r.phase, opsPerS: Number(r.ops_per_s),
    })),
    commitRow: { files: Number(c.files_left), ms: Number(c.commit_ms) },
    env: Object.fromEntries(at('environment').map((r) => [r.field, r.value])),
  };
}

export const MDTEST = [release('1.0.0', 'e5c7aaae05')];
export const latestMdtest = () => MDTEST[MDTEST.length - 1];

export interface MdCell {
  layerfs: number;
  pt?: number;
  disk: number;
  ratio: number;
  vsPt: number;
  ptVsDisk: number;
}
export interface MdMatrixRow {
  label: string;
  kind: 'file' | 'directory';
  procs: number;
  items: number;
  unique: boolean;
  ptFailed: boolean;
  cells: Record<string, MdCell | undefined>;
}

export function matrix(r: MdtestRelease): MdMatrixRow[] {
  const cases = [...new Set(r.rows.map((x) => x.case))].filter((c) => !c.startsWith('commit-'));
  const out: MdMatrixRow[] = [];
  for (const c of cases) {
    for (const kind of ['file', 'directory'] as const) {
      const rows = r.rows.filter((x) => x.case === c && x.phase.startsWith(kind + '_'));
      if (!rows.length) continue;
      const cells: Record<string, MdCell | undefined> = {};
      const of = (arm: MdArm, col: string) => rows.find((x) => x.arm === arm && column(x.phase) === col)?.opsPerS;
      for (const col of COLUMNS) {
        const l = of('layerfs', col), d = of('sandbox-disk', col), p = of('passthrough-fuse', col);
        cells[col] = l !== undefined && d !== undefined
          ? { layerfs: l, pt: p, disk: d, ratio: l / d, vsPt: p ? l / p : NaN, ptVsDisk: p ? p / d : NaN }
          : undefined;
      }
      const first = rows[0];
      const name = c.startsWith('tree') ? `tree, ${kind === 'file' ? 'files' : 'dirs'}` : c.replace(/^(files|dirs)-/, `${kind === 'file' ? 'files' : 'dirs'} · `).replace('-', ' ');
      const ptFailed = r.run === 'three-arm' && !rows.some((x) => x.arm === 'passthrough-fuse');
      out.push({ label: name, kind, procs: first.procs, items: first.items, unique: first.unique, ptFailed, cells });
    }
  }
  return out;
}

export function writeRange(m: MdMatrixRow[], procs: number): [number, number] | undefined {
  const xs = m
    .filter((row) => row.procs === procs)
    .flatMap((row) => [...WRITE_COLUMNS, ...(row.kind === 'directory' ? ['read / rename'] : [])].map((c) => row.cells[c]?.vsPt))
    .filter((x): x is number => x !== undefined && Number.isFinite(x));
  return xs.length ? [Math.min(...xs), Math.max(...xs)] : undefined;
}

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
