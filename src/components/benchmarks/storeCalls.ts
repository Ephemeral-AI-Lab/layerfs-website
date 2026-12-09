// Build-time loader for the four fs-store-calls 2.0 suites (branch-calls, history-reads,
// file-writes, file-reads). Reads both SQLite (via docker machine worker) and PostgreSQL
// (in-process from CLI), keeping failed/timeout rows and noting the inverted Pairs table in
// upstream file-writes reports alongside the forward ratios from Observations.
import {
  type Backend,
  BENCH_SOURCE,
  type FailedRow,
  benchBlobUrl,
  benchTreeUrl,
  findSection,
  isFailedCell,
  loadSuiteReports,
  optSection,
  parseBySizeRows,
  parseFailedRows,
  parseOptNum,
  stripMd,
} from './report';

export type StoreCallsSuiteId = 'branch-calls' | 'history-reads' | 'file-writes' | 'file-reads';

export interface StoreCallRow {
  case: string;
  call: string;
  size: string;
  callMs: number | null;
  pages: number | null;
  failed: boolean;
  failureReason?: string;
}

export interface StoreCallPairRow {
  pair: string;
  firstLabel: string;
  secondLabel: string;
  firstMs: string;
  secondMs: string;
  reportRatio: string;
  forwardRatio: string;
  invertedInReport: boolean;
  what: string;
}

export interface StoreCallsSuiteData {
  id: StoreCallsSuiteId;
  date: string;
  outcome: string;
  reportUrl: string;
  machine: string;
  store: string;
  wallTime?: string;
  rows: StoreCallRow[];
  bySizeHeaders: string[];
  bySizeRows: Record<string, string>[];
  pairs: StoreCallPairRow[];
  failedRows: FailedRow[];
  observations: string[];
  limitations: string[];
}

export interface StoreCallsBackendData {
  backend: Backend;
  label: string;
  date: string;
  layerfsCommit: string;
  machine: string;
  store: string;
  suites: Record<StoreCallsSuiteId, StoreCallsSuiteData>;
}

const STORE_CALLS_SUITES: StoreCallsSuiteId[] = ['branch-calls', 'history-reads', 'file-writes', 'file-reads'];

function parseForwardWriteRatios(observations: string[]): Record<string, string> {
  const joined = observations.join('\n');
  const out: Record<string, string> = {};
  const mEdit = joined.match(/FW3[^)]*\).*?\((\d+\.\d+×)\)/);
  const mRm = joined.match(/FW5[^)]*\).*?\((\d+\.\d+×)\)/);
  const mMv = joined.match(/FW8[^)]*\).*?\((\d+\.\d+×)\)/);
  if (mEdit) out['FW2 / FW3'] = mEdit[1];
  if (mRm) out['FW4 / FW5'] = mRm[1];
  if (mMv) out['FW7 / FW8'] = mMv[1];
  return out;
}

function loadStoreCallsBackend(backend: Backend): StoreCallsBackendData {
  const batch = BENCH_SOURCE.batches[backend];
  const suites = {} as Record<StoreCallsSuiteId, StoreCallsSuiteData>;

  for (const id of STORE_CALLS_SUITES) {
    const rep = loadSuiteReports(id)[backend];
    const resSec = findSection(rep, 'Results');
    if (!resSec.tables.length) throw new Error(`storeCalls.ts: ${id} (${backend}) missing Results table`);
    const failedRows = parseFailedRows(rep);
    const failByKey = new Map(failedRows.map((f) => [`${f.case}|${f.size}`, f]));

    const rows: StoreCallRow[] = resSec.tables[0].rows.map((r) => {
      const cid = stripMd(r.Case);
      const size = stripMd(r.Size);
      const failed = isFailedCell(r['Call ms']);
      const failInfo = failByKey.get(`${cid}|${size}`);
      return {
        case: cid,
        call: stripMd(r.Call),
        size,
        callMs: parseOptNum(r['Call ms'], `${id} ${cid} ${size} Call ms`),
        pages: parseOptNum(r.Pages, `${id} ${cid} ${size} Pages`),
        failed,
        failureReason: failInfo ? `${failInfo.outcome}: ${failInfo.reason}` : undefined,
      };
    });

    const bySize = parseBySizeRows(rep);
    const observations = findSection(rep, 'Observations').bullets.map(stripMd);
    const forwardWrite = id === 'file-writes' ? parseForwardWriteRatios(observations) : {};

    const pairsSec = optSection(rep, 'Pairs');
    const pairs: StoreCallPairRow[] = pairsSec?.tables[0]?.rows.map((r) => {
      const pair = stripMd(r.Pair);
      const [firstLabel, secondLabel] = pair.split('/').map((s) => s.trim());
      const forward = forwardWrite[pair];
      return {
        pair: forward ? `${secondLabel} / ${firstLabel}` : pair,
        firstLabel: forward ? secondLabel : firstLabel,
        secondLabel: forward ? firstLabel : secondLabel,
        firstMs: forward ? stripMd(r.Second) : stripMd(r.First),
        secondMs: forward ? stripMd(r.First) : stripMd(r.Second),
        reportRatio: stripMd(r.Ratio),
        forwardRatio: forward ?? stripMd(r.Ratio),
        invertedInReport: Boolean(forward),
        what: stripMd(r['What it shows']),
      };
    }) ?? [];

    const storeLine = stripMd(rep.run.Store);
    const machineMatch = storeLine.match(/\(([^()]+(?:\([^)]*\)[^()]*)?)\)$/);

    suites[id] = {
      id,
      date: rep.date,
      outcome: stripMd(rep.outcome),
      reportUrl: benchBlobUrl(batch.upstreamTemplate.replace('<suite>', id)),
      machine: rep.run.Machine ? stripMd(rep.run.Machine) : (machineMatch?.[1] ?? 'x86_64 WSL2'),
      store: storeLine,
      wallTime: rep.run['Wall time'] ? stripMd(rep.run['Wall time']) : undefined,
      rows,
      bySizeHeaders: bySize.headers,
      bySizeRows: bySize.rows,
      pairs,
      failedRows,
      observations,
      limitations: findSection(rep, 'Limitations').bullets.map(stripMd),
    };
  }

  const first = suites['branch-calls'];
  return {
    backend,
    label: backend === 'sqlite' ? 'SQLite' : 'PostgreSQL',
    date: batch.dateDir,
    layerfsCommit: batch.layerfsCommit,
    machine: first.machine,
    store: first.store,
    suites,
  };
}

export const STORE_CALLS = {
  treeUrl: benchTreeUrl('fs-store-calls'),
  sqlite: loadStoreCallsBackend('sqlite'),
  postgresql: loadStoreCallsBackend('postgresql'),
};
