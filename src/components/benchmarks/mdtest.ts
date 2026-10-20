// mdtest results, read at build time from each release's CSVs (copied unchanged into
// data/mdtest/v<version>/, mirroring benchmark/data/mdtest in the LayerFS repo). IOR's
// mdtest runs metadata phases (create, stat, open/close or rename, remove) over empty
// files and directories with 1 and 4 MPI processes. The page reads the three-arm run when
// a release has one (three-arm/): LayerFS through the JS SDK, libfuse's passthrough_ll as
// the FUSE baseline, and the kernel's own overlayfs; the first two-arm run stays in the
// data folder. Numbers are copied, never recomputed; ratios are derived here.
import { parseCsv } from './fsBenchPro';

const files = import.meta.glob('/data/mdtest/**/*.csv', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const csv = (version: string, name: string) => {
  const key = Object.keys(files).find((k) => k.endsWith(`/v${version}/${name}.csv`));
  return key ? parseCsv(files[key]) : [];
};

export type MdArm = 'layerfs' | 'passthrough-fuse' | 'sandbox-disk';
export interface MdRow { case: string; arm: MdArm; procs: number; items: number; unique: boolean; phase: string; opsPerS: number }

export const COLUMNS = ['creation', 'stat', 'read / rename', 'removal'] as const;
/** Phases that change the namespace; read (open/close of an empty file) and stat are served from cache. */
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
  pt?: number; // ops/s, passthrough_ll (absent without a FUSE baseline, or when it did not finish)
  disk: number;
  ratio: number; // LayerFS ÷ kernel overlayfs
  vsPt: number; // LayerFS ÷ FUSE baseline (NaN without one)
  ptVsDisk: number; // FUSE baseline ÷ kernel overlayfs: the cost of FUSE alone
}
export interface MdMatrixRow {
  label: string;
  kind: 'file' | 'directory';
  procs: number;
  items: number;
  unique: boolean;
  ptFailed: boolean; // three-arm run, and the FUSE baseline recorded no phase for this case
  cells: Record<string, MdCell | undefined>;
}

/**
 * The ratio matrix: one row per case and kind (files or directories), one cell per phase
 * column with every arm's ops/s and the ratios. Tree creation/removal phases (a few ms,
 * below mdtest's resolution on the disk) and the Commit passes are left out.
 */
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

/**
 * LayerFS ÷ FUSE baseline over the phases that change the namespace (create, remove, and
 * the directory rename), for one process count: [min, max], or undefined without a baseline.
 */
export function writeRange(m: MdMatrixRow[], procs: number): [number, number] | undefined {
  const xs = m
    .filter((row) => row.procs === procs)
    .flatMap((row) => [...WRITE_COLUMNS, ...(row.kind === 'directory' ? ['read / rename'] : [])].map((c) => row.cells[c]?.vsPt))
    .filter((x): x is number => x !== undefined && Number.isFinite(x));
  return xs.length ? [Math.min(...xs), Math.max(...xs)] : undefined;
}
