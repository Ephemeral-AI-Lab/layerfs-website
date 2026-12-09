// Build-time loader for the deltabox-lite 0.5.0 vs LayerFS 2.0 comparison reports
// vendored under data/bench/2.0.0/deltabox/{storage,speed}/report.md.
import {
  BENCH_SOURCE,
  benchBlobUrl,
  benchTreeUrl,
  findSection,
  isBlankOrDash,
  isFailedCell,
  loadReport,
  parseNum,
  parseOptNum,
  stripMd,
} from './report';

export interface DeltaboxStorageRow {
  case: string;
  states: number;
  logicalMb: number;
  layerfsStoreMb: number;
  deltaboxAloneMb: number | null;
  deltaboxGitMb: number;
  logicalOverLayerfs: string;
  logicalOverDeltaboxGit: string;
  vsDeltaboxGitRatio: string;
  deltaboxFailed: boolean;
}

export interface DeltaboxPartsRow {
  case: string;
  wholeFileUniqueMb: number;
  layerfsPacksMb: number;
  layerfsDbWalMb: number;
  gitPackIdxMb: number;
  liveTreeMb: number;
  pendingUndoPeakMb: number | null;
  stateAfterStopMb: number | null;
}

export interface DeltaboxCaseDesc {
  case: string;
  workload: string;
  isolates: string;
  from: string;
}

export interface DeltaboxRateRow {
  arm: string;
  calls: number;
  medianMs: number;
  minMs: number;
  maxMs: number;
  firstMs: number;
  stepsRaw: string;
  setupRaw: string;
  peakRssMib: number | null;
}

export interface DeltaboxStepRow {
  arm: string;
  stepsRaw: string;
  failed: boolean;
  peakRssMib: number | null;
}

export interface DeltaboxStepCase {
  id: 'P3' | 'P4' | 'P5';
  title: string;
  rows: DeltaboxStepRow[];
  missingOneShot?: boolean;
}

export interface DeltaboxData {
  layerfsCommit: string;
  deltaboxCommit: string;
  machine: string;
  image: string;
  gitVersion: string;
  treeUrl: string;
  storage: {
    date: string;
    outcome: string;
    reportUrl: string;
    load: string;
    inputsBuilt: string;
    headline: DeltaboxStorageRow[];
    parts: DeltaboxPartsRow[];
    cases: DeltaboxCaseDesc[];
    findings: string[];
    caveats: string[];
  };
  speed: {
    date: string;
    outcome: string;
    reportUrl: string;
    load: string;
    inputsBuilt: string;
    p1Title: string;
    p1: DeltaboxRateRow[];
    p2Title: string;
    p2: DeltaboxRateRow[];
    stepCases: DeltaboxStepCase[];
    overBudget: string[];
    findings: string[];
    caveats: string[];
  };
  failureNote: {
    heading: string;
    summary: string;
    repro: string;
  };
}

function parseStorageFindingsRatios(findings: string[]): Record<string, string> {
  const first = findings[0] ?? '';
  const out: Record<string, string> = {};
  for (const m of first.matchAll(/(\d+\.\d+×)\s+(?:less\s+)?in\s+(T\d+)/g)) {
    out[m[2]] = m[1];
  }
  for (const cid of ['T1', 'T2', 'T3', 'T4', 'T5']) {
    if (!out[cid]) throw new Error(`deltabox.ts: missing storage finding ratio for ${cid}`);
  }
  return out;
}

function loadDeltabox(): DeltaboxData {
  const stor = loadReport('deltabox/storage/report.md');
  const spd = loadReport('deltabox/speed/report.md');

  const findingsStor = findSection(stor, 'Findings').bullets.map(stripMd);
  const ratioMap = parseStorageFindingsRatios(findingsStor);

  const headSec = stor.sections.find((s) => s.level === 2 && s.heading.startsWith('Headline'));
  if (!headSec || !headSec.tables.length) throw new Error('deltabox.ts: missing storage Headline table');

  const headline: DeltaboxStorageRow[] = headSec.tables[0].rows.map((r) => ({
    case: r.Case,
    states: parseNum(r.States, `storage ${r.Case} States`),
    logicalMb: parseNum(r['Logical MB'], `storage ${r.Case} Logical`),
    layerfsStoreMb: parseNum(r['LayerFS Store MB'], `storage ${r.Case} LayerFS`),
    deltaboxAloneMb: parseOptNum(r['deltabox-lite alone MB'], `storage ${r.Case} alone`),
    deltaboxGitMb: parseNum(r['deltabox-lite + Git MB'], `storage ${r.Case} +Git`),
    logicalOverLayerfs: stripMd(r['Logical ÷ LayerFS']),
    logicalOverDeltaboxGit: stripMd(r['Logical ÷ (deltabox-lite + Git)']),
    vsDeltaboxGitRatio: ratioMap[r.Case],
    deltaboxFailed: isBlankOrDash(r['deltabox-lite alone MB']),
  }));

  const partsSec = findSection(stor, 'Parts');
  const parts: DeltaboxPartsRow[] = partsSec.tables[0].rows.map((r) => ({
    case: r.Case,
    wholeFileUniqueMb: parseNum(r['Whole-file unique MB'], `parts ${r.Case} unique`),
    layerfsPacksMb: parseNum(r['LayerFS packs (`stored_bytes`) MB'], `parts ${r.Case} packs`),
    layerfsDbWalMb: parseNum(r['LayerFS db + WAL on disk MB'], `parts ${r.Case} db+wal`),
    gitPackIdxMb: parseNum(r['Git pack + idx MB'], `parts ${r.Case} git`),
    liveTreeMb: parseNum(r['live tree MB'], `parts ${r.Case} live`),
    pendingUndoPeakMb: parseOptNum(r['deltabox-lite pending undo, peak MB'], `parts ${r.Case} undo`),
    stateAfterStopMb: parseOptNum(r['deltabox-lite state after stop MB'], `parts ${r.Case} stop`),
  }));

  const cases: DeltaboxCaseDesc[] = findSection(stor, 'Cases').tables[0].rows.map((r) => ({
    case: r.Case,
    workload: stripMd(r.Workload),
    isolates: stripMd(r.Isolates),
    from: stripMd(r.From),
  }));

  const parseRateSection = (prefix: string): { title: string; rows: DeltaboxRateRow[] } => {
    const sec = spd.sections.find((s) => s.level === 2 && s.heading.startsWith(`${prefix}:`));
    if (!sec || !sec.tables.length) throw new Error(`deltabox.ts: missing speed ${prefix}`);
    return {
      title: stripMd(sec.heading),
      rows: sec.tables[0].rows.map((r) => ({
        arm: stripMd(r.Arm),
        calls: parseNum(r.Calls, `${prefix} Calls`),
        medianMs: parseNum(r['Per call median ms'], `${prefix} median`),
        minMs: parseNum(r.min, `${prefix} min`),
        maxMs: parseNum(r.max, `${prefix} max`),
        firstMs: parseNum(r.first, `${prefix} first`),
        stepsRaw: stripMd(r['Per-step medians ms']),
        setupRaw: stripMd(r['Setup ms']),
        peakRssMib: parseOptNum(r['Peak RSS MiB'], `${prefix} rss`),
      })),
    };
  };

  const parseStepSection = (id: 'P3' | 'P4' | 'P5'): DeltaboxStepCase => {
    const sec = spd.sections.find((s) => s.level === 2 && s.heading.startsWith(`${id}:`));
    if (!sec || !sec.tables.length) throw new Error(`deltabox.ts: missing speed ${id}`);
    const rows: DeltaboxStepRow[] = sec.tables[0].rows.map((r) => ({
      arm: stripMd(r.Arm),
      stepsRaw: stripMd(r['Steps, ms']),
      failed: isFailedCell(r['Steps, ms']),
      peakRssMib: parseOptNum(r['Peak RSS MiB'], `${id} rss`),
    }));
    const hasOneShot = rows.some((r) => r.arm.includes('LayerFS one-shot'));
    return {
      id,
      title: stripMd(sec.heading),
      rows,
      missingOneShot: id === 'P5' && !hasOneShot,
    };
  };

  const p1 = parseRateSection('P1');
  const p2 = parseRateSection('P2');
  const failSec = findSection(stor, 'deltabox-lite failure (T2, P4)');

  return {
    layerfsCommit: BENCH_SOURCE.batches.deltabox.layerfsCommit,
    deltaboxCommit: BENCH_SOURCE.batches.deltabox.deltaboxLiteCommit,
    machine: stripMd(stor.run.Machine),
    image: stripMd(stor.run.Image),
    gitVersion: stripMd(stor.run.Git),
    treeUrl: benchTreeUrl('comparision/deltabox'),
    storage: {
      date: stor.date,
      outcome: stripMd(stor.outcome),
      reportUrl: benchBlobUrl(
        BENCH_SOURCE.batches.deltabox.upstreamTemplate.replace('<kind>', 'storage'),
      ),
      load: stripMd(stor.run['Load (VM, 1/5/15 min)']),
      inputsBuilt: stripMd(stor.run['Inputs built']),
      headline,
      parts,
      cases,
      findings: findingsStor,
      caveats: findSection(stor, 'Caveats').bullets.map(stripMd),
    },
    speed: {
      date: spd.date,
      outcome: stripMd(spd.outcome),
      reportUrl: benchBlobUrl(
        BENCH_SOURCE.batches.deltabox.upstreamTemplate.replace('<kind>', 'speed'),
      ),
      load: stripMd(spd.run['Load (VM, 1/5/15 min)']),
      inputsBuilt: stripMd(spd.run['Inputs built']),
      p1Title: p1.title,
      p1: p1.rows,
      p2Title: p2.title,
      p2: p2.rows,
      stepCases: [parseStepSection('P3'), parseStepSection('P4'), parseStepSection('P5')],
      overBudget: findSection(spd, 'Commands over the 15 s budget').bullets.map(stripMd),
      findings: findSection(spd, 'Findings').bullets.map(stripMd),
      caveats: findSection(spd, 'Caveats').bullets.map(stripMd),
    },
    failureNote: {
      heading: failSec.heading,
      summary: failSec.paragraphs.map(stripMd).join(' '),
      repro: failSec.codeBlocks[0]?.code ?? '',
    },
  };
}

export const DELTABOX = loadDeltabox();
