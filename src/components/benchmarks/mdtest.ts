// mdtest results, read at build time from each release's CSVs (copied unchanged into
// data/mdtest/v<version>/, mirroring benchmark/data/mdtest in the LayerFS repo). IOR's
// mdtest runs metadata phases (create, stat, open/close or rename, remove) over empty
// files and directories with 1 and 4 MPI processes, in a LayerFS Workspace and on the
// Sandbox's own disk. Numbers are copied, never recomputed; ratios are derived here.
import { parseCsv } from './fsBenchPro';

const files = import.meta.glob('/data/mdtest/*/*.csv', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const csv = (version: string, name: string) => {
  const key = Object.keys(files).find((k) => k.endsWith(`/v${version}/${name}.csv`));
  return key ? parseCsv(files[key]) : [];
};

export interface MdRow { case: string; arm: 'layerfs' | 'sandbox-disk'; procs: number; items: number; unique: boolean; phase: string; opsPerS: number }

export const COLUMNS = ['creation', 'stat', 'read / rename', 'removal'] as const;
const column = (phase: string) =>
  phase.endsWith('_creation') ? 'creation' : phase.endsWith('_stat') ? 'stat' : phase.endsWith('_read') || phase.endsWith('_rename') ? 'read / rename' : phase.endsWith('_removal') ? 'removal' : null;

export interface MdtestRelease {
  version: string;
  commit: string;
  rows: MdRow[];
  commitRow: { files: number; ms: number };
  env: Record<string, string>;
}

function release(version: string, commit: string): MdtestRelease {
  const c = csv(version, 'commit')[0];
  return {
    version,
    commit,
    rows: csv(version, 'results').map((r) => ({
      case: r.case, arm: r.arm as MdRow['arm'], procs: Number(r.procs), items: Number(r.items_per_proc),
      unique: r.unique_dir === 'yes', phase: r.phase, opsPerS: Number(r.ops_per_s),
    })),
    commitRow: { files: Number(c.files_left), ms: Number(c.commit_ms) },
    env: Object.fromEntries(csv(version, 'environment').map((r) => [r.field, r.value])),
  };
}

export const MDTEST = [release('1.0.0', 'e5c7aaae05')];
export const latestMdtest = () => MDTEST[MDTEST.length - 1];

/**
 * The ratio matrix: one row per case and kind (files or directories), one cell per phase
 * column with both arms' ops/s and LayerFS ÷ disk. Tree creation/removal phases (a few
 * ms, below mdtest's resolution on the disk) and the Commit passes are left out.
 */
export function matrix(r: MdtestRelease) {
  const cases = [...new Set(r.rows.map((x) => x.case))].filter((c) => !c.startsWith('commit-'));
  const out: { label: string; procs: number; items: number; unique: boolean; cells: Record<string, { layerfs: number; disk: number; ratio: number } | undefined> }[] = [];
  for (const c of cases) {
    for (const kind of ['file', 'directory'] as const) {
      const rows = r.rows.filter((x) => x.case === c && x.phase.startsWith(kind + '_'));
      if (!rows.length) continue;
      const cells: Record<string, { layerfs: number; disk: number; ratio: number } | undefined> = {};
      for (const col of COLUMNS) {
        const l = rows.find((x) => x.arm === 'layerfs' && column(x.phase) === col);
        const d = rows.find((x) => x.arm === 'sandbox-disk' && column(x.phase) === col);
        cells[col] = l && d ? { layerfs: l.opsPerS, disk: d.opsPerS, ratio: l.opsPerS / d.opsPerS } : undefined;
      }
      const first = rows[0];
      const name = c.startsWith('tree') ? `tree, ${kind === 'file' ? 'files' : 'dirs'}` : c.replace(/^(files|dirs)-/, `${kind === 'file' ? 'files' : 'dirs'} · `).replace('-', ' ');
      out.push({ label: name, procs: first.procs, items: first.items, unique: first.unique, cells });
    }
  }
  return out;
}
