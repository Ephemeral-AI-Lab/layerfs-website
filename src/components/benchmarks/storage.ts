// Build-time loader for the five fs-storage 2.0 suites (dedupe, deltas, compression,
// history-growth, compact) across SQLite (normal) and PostgreSQL (synchronous_commit=local).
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

export type StorageSuiteId = 'dedupe' | 'deltas' | 'compression' | 'history-growth' | 'compact';

export interface StorageHeadlineRow {
  case: string;
  route: string;
  commits: number;
  rawMb: number;
  storedMb: number;
  rawOverStored: string;
  dedup: string;
  compression: string;
  wholeFileUniqueBytes: number;
  wholeFileUniqueRaw: string;
}

export interface CompactEntry {
  case: string;
  sizeBeforeBytes: number;
  sizeAfterBytes: number;
  storedBeforeBytes: number;
  storedAfterBytes: number;
  branchesBefore: number;
  branchesAfter: number;
  answerLine: string;
  freedBytes: number;
  deadBytes: number;
  reusableBytes: number;
  peakTempBytes: number;
}

export interface CompressionTypeRatio {
  kind: string;
  ratio: string;
}

export interface StorageSuiteData {
  id: StorageSuiteId;
  date: string;
  outcome: string;
  reportUrl: string;
  machine: string;
  store: string;
  wallTime?: string;
  headline: StorageHeadlineRow[];
  observations: string[];
  limitations: string[];
}

export interface StorageBackendData {
  backend: Backend;
  label: string;
  date: string;
  layerfsCommit: string;
  machine: string;
  store: string;
  suites: Record<StorageSuiteId, StorageSuiteData>;
  compactDetails: CompactEntry[];
  typeRatios: CompressionTypeRatio[];
}

const STORAGE_SUITES: StorageSuiteId[] = ['dedupe', 'deltas', 'compression', 'history-growth', 'compact'];

function parseCompactAnswer(line: string, caseId: string): Omit<CompactEntry, 'sizeBeforeBytes' | 'sizeAfterBytes' | 'storedBeforeBytes' | 'storedAfterBytes' | 'branchesBefore' | 'branchesAfter'> {
  const clean = stripMd(line);
  const num = (field: string) => {
    const m = clean.match(new RegExp(`${field}\\s+([0-9,]+)`));
    if (!m) throw new Error(`storage.ts: compact ${caseId}: missing ${field} in "${clean}"`);
    return parseNum(m[1], `compact ${caseId} ${field}`);
  };
  return {
    case: caseId,
    answerLine: clean,
    freedBytes: num('freed_bytes'),
    deadBytes: num('dead_bytes'),
    reusableBytes: num('reusable_bytes'),
    peakTempBytes: num('peak_temp_bytes'),
  };
}

function parseTypeRatios(observations: string[]): CompressionTypeRatio[] {
  const line = observations.find((o) => o.startsWith('M10 per-type compression ratios'));
  if (!line) throw new Error('storage.ts: missing M10 per-type compression ratios line');
  const body = line.split(':').slice(1).join(':').replace(/\.$/, '').trim();
  return body.split(',').map((part) => {
    const tokens = part.trim().split(/\s+/);
    const ratio = tokens.pop()!;
    return { kind: tokens.join(' '), ratio };
  });
}

function loadStorageBackend(backend: Backend): StorageBackendData {
  const bySuite = Object.fromEntries(
    STORAGE_SUITES.map((id) => [id, loadSuiteReports(id)[backend]]),
  ) as Record<StorageSuiteId, ReturnType<typeof loadSuiteReports>['sqlite']>;

  const batch = BENCH_SOURCE.batches[backend];
  const suites = {} as Record<StorageSuiteId, StorageSuiteData>;

  for (const id of STORAGE_SUITES) {
    const rep = bySuite[id];
    const head = findSection(rep, 'Headline');
    if (!head.tables.length) throw new Error(`storage.ts: ${id} (${backend}) missing Headline table`);
    const headline: StorageHeadlineRow[] = head.tables[0].rows.map((r) => ({
      case: stripMd(r.Case),
      route: stripMd(r.Route),
      commits: parseNum(r.Commits, `${id} ${r.Case} Commits`),
      rawMb: parseNum(r['Raw MB'], `${id} ${r.Case} Raw MB`),
      storedMb: parseNum(r['Stored MB'], `${id} ${r.Case} Stored MB`),
      rawOverStored: stripMd(r['Raw ÷ stored']),
      dedup: stripMd(r['Dedup ×']),
      compression: stripMd(r['Compression ×']),
      wholeFileUniqueBytes: parseNum(r['Whole-file unique B'], `${id} ${r.Case} Whole-file unique B`),
      wholeFileUniqueRaw: stripMd(r['Whole-file unique B']),
    }));
    suites[id] = {
      id,
      date: rep.date,
      outcome: stripMd(rep.outcome),
      reportUrl: benchBlobUrl(batch.upstreamTemplate.replace('<suite>', id)),
      machine: stripMd(rep.run.Machine),
      store: stripMd(rep.run.Store),
      wallTime: rep.run['Wall time'] ? stripMd(rep.run['Wall time']) : undefined,
      headline,
      observations: findSection(rep, 'Observations').bullets.map(stripMd),
      limitations: findSection(rep, 'Limitations').bullets.map(stripMd),
    };
  }

  const compactRep = bySuite.compact;
  const compactDetails: CompactEntry[] = ['R1', 'R2'].map((cid) => {
    const sec = findSection(compactRep, cid, 'Compact');
    const rows = Object.fromEntries(sec.tables[0].rows.map((r) => [stripMd(r.Item), r]));
    const answer = sec.paragraphs.find((p) => p.includes('`store compact` answer')) ?? '';
    const parsed = parseCompactAnswer(answer, cid);
    return {
      ...parsed,
      sizeBeforeBytes: parseNum(rows['Store size B'].Before, `compact ${cid} size before`),
      sizeAfterBytes: parseNum(rows['Store size B'].After, `compact ${cid} size after`),
      storedBeforeBytes: parseNum(rows['stored_bytes'].Before, `compact ${cid} stored before`),
      storedAfterBytes: parseNum(rows['stored_bytes'].After, `compact ${cid} stored after`),
      branchesBefore: parseNum(rows['Branches'].Before, `compact ${cid} branches before`),
      branchesAfter: parseNum(rows['Branches'].After, `compact ${cid} branches after`),
    };
  });

  const typeRatios = parseTypeRatios(suites.compression.observations);
  const firstSuite = suites.dedupe;

  return {
    backend,
    label: backend === 'sqlite' ? 'SQLite' : 'PostgreSQL',
    date: batch.dateDir,
    layerfsCommit: batch.layerfsCommit,
    machine: firstSuite.machine,
    store: firstSuite.store,
    suites,
    compactDetails,
    typeRatios,
  };
}

export const STORAGE = {
  treeUrl: benchTreeUrl('fs-storage'),
  sqlite: loadStorageBackend('sqlite'),
  postgresql: loadStorageBackend('postgresql'),
};

export const STORAGE_CASE_DESC: Record<string, string> = {
  M02: '50 MB random tree, then cp -r × 10 in one Workspace Commit',
  'M09-10p': 'S1 node_modules (498.5 MB) initialized into 10 projects in one Store',
  'M09-1p': 'S1 node_modules (498.5 MB) initialized into 1 project alone (baseline × 10 = 1.64 GB)',
  M03: '100 text files (16–64 KiB), 20 Commits editing 1% of lines in place (file route)',
  M04: 'Same as M03, written to temp path and moved over original (workspace route)',
  M05: 'Same as M03, written to new path and old path removed (file route)',
  M06: '64 MiB random file with 5 in-place edits (insert, overwrite, append 1 MiB, delete byte)',
  M08: '32 MiB SQLite database: 10 Commits updating 1% of rows, then VACUUM',
  M01: '10,000 tiny files (0–4 KiB) across 100 directories in one apply Commit',
  M07: 'Three 64 MiB writes: random bytes, zeros, and generated text',
  M10: '~32 MiB each across 7 file types (click .py, min.js, json, jsonl, sqlite, zip, random)',
  H01: '10,000-file pseudo-source tree (~60 MB), 100 sequential 5-op Commits on 1 Branch',
  H02: 'Same tree across 20 Branches × 5 Commits each (101 Commits total)',
  H03: '20 Branches all pointing to the same Commit (101 nominal trees)',
  R1: '101 Commits across 20 Branches, remove 15 Branches, then store compact',
  R2: '501 Commits across 100 Branches, remove 90 Branches, then store compact',
};
