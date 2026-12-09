// Build-time loader for the nine Workspace 2.0 speed suites: four lifecycle suites
// (branch-count, history-depth, concurrent-commits, repeat-cycles) and five one-shot
// suites (large-file-edit, tiny-files-read, tiny-files-write, git-status, directory-ops).
import {
  type Backend,
  BENCH_SOURCE,
  type FailedRow,
  benchBlobUrl,
  benchTreeUrl,
  findSection,
  isFailedCell,
  loadSuiteReports,
  parseBySizeRows,
  parseFailedRows,
  parseNum,
  parseOptNum,
  stripMd,
} from './report';

export type WorkspaceSuiteId =
  | 'branch-count'
  | 'history-depth'
  | 'concurrent-commits'
  | 'repeat-cycles'
  | 'large-file-edit'
  | 'tiny-files-read'
  | 'tiny-files-write'
  | 'git-status'
  | 'directory-ops';

export interface WorkspaceRow {
  case: string;
  size: string;
  mountMs: number | null;
  execMs: number | null;
  commitMs: number | null;
  unmountMs: number | null;
  failed: boolean;
  failureReason?: string;
}

export interface ConcurrentCommitRow {
  k: number;
  aloneMs: number;
  fastestMs: number;
  slowestMs: number;
  extraWaitMs: number;
  ratio: string;
}

export interface CycleRow {
  cycle: number;
  mountMs: number | null;
  execMs: number | null;
  commitMs: number | null;
  unmountMs: number | null;
}

export interface CycleTable {
  case: string;
  rows: CycleRow[];
  comparison: string;
}

export interface WorkspaceSuiteData {
  id: WorkspaceSuiteId;
  date: string;
  outcome: string;
  reportUrl: string;
  machine: string;
  store: string;
  wallTime?: string;
  rows: WorkspaceRow[];
  bySizeHeaders: string[];
  bySizeRows: Record<string, string>[];
  concurrentRows: ConcurrentCommitRow[];
  cycles: CycleTable[];
  failedRows: FailedRow[];
  observations: string[];
  limitations: string[];
}

export interface WorkspaceBackendData {
  backend: Backend;
  label: string;
  date: string;
  layerfsCommit: string;
  machine: string;
  store: string;
  lifecycleTreeUrl: string;
  oneShotTreeUrl: string;
  suites: Record<WorkspaceSuiteId, WorkspaceSuiteData>;
}

const WORKSPACE_SUITES: WorkspaceSuiteId[] = [
  'branch-count',
  'history-depth',
  'concurrent-commits',
  'repeat-cycles',
  'large-file-edit',
  'tiny-files-read',
  'tiny-files-write',
  'git-status',
  'directory-ops',
];

function loadWorkspaceBackend(backend: Backend): WorkspaceBackendData {
  const batch = BENCH_SOURCE.batches[backend];
  const suites = {} as Record<WorkspaceSuiteId, WorkspaceSuiteData>;

  for (const id of WORKSPACE_SUITES) {
    const rep = loadSuiteReports(id)[backend];
    const resSec = findSection(rep, 'Results');
    if (!resSec.tables.length) throw new Error(`workspace.ts: ${id} (${backend}) missing Results table`);
    const failedRows = parseFailedRows(rep);
    const failByKey = new Map(failedRows.map((f) => [`${f.case}|${f.size}`, f]));

    const rows: WorkspaceRow[] = resSec.tables[0].rows.map((r) => {
      const cid = stripMd(r.Case);
      const size = stripMd(r.Size);
      const failed = isFailedCell(r.Mount);
      const failInfo = failByKey.get(`${cid}|${size}`);
      return {
        case: cid,
        size,
        mountMs: parseOptNum(r.Mount, `${id} ${cid} ${size} Mount`),
        execMs: parseOptNum(r.Exec, `${id} ${cid} ${size} Exec`),
        commitMs: parseOptNum(r.Commit, `${id} ${cid} ${size} Commit`),
        unmountMs: parseOptNum(r.Unmount, `${id} ${cid} ${size} Unmount`),
        failed,
        failureReason: failInfo ? `${failInfo.outcome}: ${failInfo.reason}` : undefined,
      };
    });

    const bySize = parseBySizeRows(rep);

    const concSec = rep.sections.find((s) => s.heading === 'Concurrent Commits');
    const concurrentRows: ConcurrentCommitRow[] = concSec?.tables[0]?.rows.map((r) => ({
      k: parseNum(r.K, `concurrent K`),
      aloneMs: parseNum(r['One Commit alone'], `concurrent K=${r.K} alone`),
      fastestMs: parseNum(r.Fastest, `concurrent K=${r.K} fastest`),
      slowestMs: parseNum(r.Slowest, `concurrent K=${r.K} slowest`),
      extraWaitMs: parseNum(r['Slowest extra wait'], `concurrent K=${r.K} wait`),
      ratio: stripMd(r['Extra wait ÷ one Commit']),
    })) ?? [];

    const cycleSecs = rep.sections.filter((s) => s.level === 4 && s.path.includes('Cycles'));
    const cycles: CycleTable[] = cycleSecs.map((sec) => ({
      case: sec.heading,
      rows: sec.tables[0].rows.map((r) => ({
        cycle: parseNum(r.Cycle, `cycle ${sec.heading}`),
        mountMs: parseOptNum(r.Mount),
        execMs: parseOptNum(r.Exec),
        commitMs: parseOptNum(r.Commit),
        unmountMs: parseOptNum(r.Unmount),
      })),
      comparison: sec.paragraphs.map(stripMd).join(' '),
    }));

    suites[id] = {
      id,
      date: rep.date,
      outcome: stripMd(rep.outcome),
      reportUrl: benchBlobUrl(batch.upstreamTemplate.replace('<suite>', id)),
      machine: stripMd(rep.run.Machine),
      store: stripMd(rep.run.Store),
      wallTime: rep.run['Wall time'] ? stripMd(rep.run['Wall time']) : undefined,
      rows,
      bySizeHeaders: bySize.headers,
      bySizeRows: bySize.rows,
      concurrentRows,
      cycles,
      failedRows,
      observations: findSection(rep, 'Observations').bullets.map(stripMd),
      limitations: findSection(rep, 'Limitations').bullets.map(stripMd),
    };
  }

  const first = suites['branch-count'];
  return {
    backend,
    label: backend === 'sqlite' ? 'SQLite' : 'PostgreSQL',
    date: batch.dateDir,
    layerfsCommit: batch.layerfsCommit,
    machine: first.machine,
    store: first.store,
    lifecycleTreeUrl: benchTreeUrl('fs-workspace-lifecycle'),
    oneShotTreeUrl: benchTreeUrl('fs-workspace-one-shot'),
    suites,
  };
}

export const WORKSPACE = {
  sqlite: loadWorkspaceBackend('sqlite'),
  postgresql: loadWorkspaceBackend('postgresql'),
};

export const WORKSPACE_CASE_DESC: Record<string, string> = {
  B2: 'Mount, small edit, Commit, Unmount with N Branches in the project',
  B4: 'Mount and Unmount without writes with N Branches in the project',
  H1: 'Mount, small edit, Commit, Unmount on a Branch at history depth D',
  H2: 'Mount and Unmount without writes at history depth D',
  W3: 'K Workspaces on K Branches committing simultaneously behind a barrier',
  W1: '20 cycles: mount, small edit, commit, unmount on each cycle',
  W2: '20 cycles: mount once, then 20 edit + commit steps, unmount at the end',
  E1: 'Overwrite 4 KiB in the middle (dd conv=notrunc)',
  E2: 'Append 4 KiB to the end of the file',
  E3: 'Insert 4 KiB via temp file + mv (full-file editor save)',
  E4: 'Delete 4 KiB via temp file + mv (full-file editor save)',
  E5: 'Truncate 4 KiB off the end',
  T1: 'Stat every file in the tree (find + xargs stat)',
  T2: 'Read every file in the tree (find + xargs cat)',
  T3: 'Walk the tree (du -s + find | wc -l)',
  T4: 'Append to 10 existing files in a 1k/10k/100k tree',
  T5: 'Create 1k or 10k tiny files in an empty Workspace',
  T6: 'Delete every file in a 1k/10k/100k tree',
  T7: 'Run git status --porcelain on a Git checkout of 1k/10k/100k tiny files',
  N1: 'mv tree tree2 (rename a 10,000-file directory)',
  N2: 'rm -rf tree (delete a 10,000-file directory)',
  N3: 'mkdir -p 50 levels deep + write 4 KiB leaf file',
};
