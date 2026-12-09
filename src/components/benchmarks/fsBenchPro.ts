// fs-bench-pro results, read at build time from each release's own CSVs (copied unchanged
// into data/fs-bench-pro/v<version>/, mirroring benchmark/data/fs-bench-pro in the LayerFS repo). The
// three measured releases wrote
// different columns, so each gets its own reader into one row shape; results are copied,
// never recomputed: FAIL stays FAIL, WARN stays WARN, N/A never becomes a number.

const files = import.meta.glob('/data/fs-bench-pro/*/*.csv', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

// RFC 4180: quoted fields may hold commas, quotes ("") and newlines.
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some((f) => f !== '')) rows.push(row);
      row = [];
    } else field += ch;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows;
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

const csv = (version: string, kind: 'performance' | 'verification') => {
  const key = Object.keys(files).find((k) => k.endsWith(`/v${version}/benchmark-${kind}.csv`));
  return key ? parseCsv(files[key]) : [];
};

// A result as the release recorded it. MISS is v0.1.4's TARGET_MISS; REUSED is a v0.1.5
// value carried over from an earlier run, never a new measurement.
export type Result = 'PASS' | 'WARN' | 'FAIL' | 'MISS' | 'EXCEPTION' | 'N/A' | 'REUSED';

export interface Row {
  family: string;
  case: string;
  seconds: number | null; // the release's own timer for this case; null when nothing was measured
  result: Result;
  note: string; // what the result is measured against, in the release's own terms
}

export interface Release {
  version: string;
  measured: boolean;
  campaign: string;
  timer: string; // what one number means in this release
  against: string; // what decides a row's result
  closeout?: string; // the release's benchmark record in the LayerFS repository
  rows: Row[];
  proofs: { total: number; pass: number }; // independent verification of each case
  // Set when this release's numbers can't be read against the release before it.
  breakBefore?: string;
}

const REPO = 'https://github.com/Ephemeral-AI-Lab/layerfs/blob/v1.1.0/docs/release-notes';
const s = (ns: string) => (ns === '' ? null : Number(ns) / 1e9);

function proofs(version: string) {
  const v = csv(version, 'verification');
  const st = (r: Record<string, string>) => r.status ?? r.proof_status;
  return { total: v.length, pass: v.filter((r) => st(r) === 'PASS').length };
}

function v014(): Row[] {
  return csv('0.1.4', 'performance').map((r) => ({
    family: r.family,
    case: r.case,
    seconds: s(r.elapsed_ns),
    result: r.status !== 'PASS' ? 'FAIL' : r.target_status === 'TARGET_MISS' ? 'MISS' : 'PASS',
    note: `${r.timer} · target ${Number(r.target_ns) / 1e9} s` + (r.comparison_eligibility === 'incompatible-contract' ? ' · not comparable with v0.1.3' : ''),
  }));
}

function v015(): Row[] {
  return csv('0.1.5', 'performance').map((r) => {
    const d = r.disposition;
    return {
      family: r.family,
      case: r.case,
      seconds: s(r.candidate_ns),
      result: d.startsWith('REUSED') ? 'REUSED' : (d as Result),
      note: d.startsWith('REUSED') ? d.toLowerCase().replace('reused-from', 'reused from') : `${r.timer} · ${r.ratio} of v0.1.3 (${r.reference_v0_1_3})`,
    };
  });
}

function v016(): Row[] {
  return csv('0.1.6', 'performance').map((r) => ({
    family: r.family,
    case: r.case,
    seconds: r.complete_wall_seconds === '' ? null : Number(r.complete_wall_seconds),
    result: r.status === 'N/A' ? 'N/A' : r.gate === 'EXCEPTION' ? 'EXCEPTION' : (r.status as Result),
    note:
      r.status === 'N/A'
        ? 'verify-only by declaration · no performance receipt'
        : `complete command wall · ${r.declared_target_seconds} s family target` + (r.gate === 'EXCEPTION' ? ` · inside the ${r.declared_allowance_seconds} s allowance` : ''),
  }));
}

export const RELEASES: Release[] = [
  {
    version: '0.1.4',
    measured: true,
    campaign: 'Issue #98 terminal campaign',
    timer: "each case's own timer (pure call sum, edit + commit, init)",
    against: 'an absolute target per case',
    closeout: `${REPO}/0.1.4/benchmark-closeout.md`,
    rows: v014(),
    proofs: proofs('0.1.4'),
  },
  {
    version: '0.1.5',
    measured: true,
    campaign: 'Issue #120 campaign (report-only for the release)',
    timer: "each case's own timer, as in v0.1.4",
    against: 'the v0.1.3 reference: PASS at or under it or within 3 ms per op, WARN above',
    closeout: `${REPO}/0.1.5/benchmark-closeout.md`,
    rows: v015(),
    proofs: proofs('0.1.5'),
  },
  {
    version: '0.1.6',
    measured: true,
    campaign: 'final3 seed-1 matrices',
    timer: 'the complete command wall, setup excluded (--setup clone)',
    against: 'the 15 s family target; EXCEPTION is above it but inside a declared allowance',
    closeout: `${REPO}/0.1.6/benchmark-closeout.md`,
    rows: v016(),
    proofs: proofs('0.1.6'),
    breakBefore: 'New case set and a different timer: complete command wall instead of per-case timers.',
  },
  {
    version: '0.1.7',
    measured: false,
    campaign: 'No benchmarks published',
    timer: '',
    against: 'The release makes no performance claim.',
    closeout: `${REPO}/0.1.7/README.md`,
    rows: [],
    proofs: { total: 0, pass: 0 },
    breakBefore: 'New core implementation, JavaScript SDK and Store schemas; the v0.1.6 reference is retired.',
  },
  {
    version: '1.0.0',
    measured: false,
    campaign: 'Pending',
    timer: '',
    against: 'Benchmark preparation is tracked in issue #332.',
    rows: [],
    proofs: { total: 0, pass: 0 },
  },
];

// Plain-language summaries of each family registered in benchmark/fs-bench-pro/families.
export const FAMILIES: Record<string, string> = {
  branch_development: 'Fork a Branch, edit in a Workspace, commit and merge, from small trees to 500 MiB.',
  dedup_branch_history: 'Branches that share most of their files, related and unrelated.',
  dedup_cdc_locality: 'Content-defined chunking: an edit stays local to the chunks it touches.',
  dedup_cross_file: 'The same content stored once across different files.',
  dedup_workspace_reuse: 'A Workspace reuses committed content instead of copying it.',
  directory_construction_traversal: 'Build and walk large directory trees.',
  edit_canonical_chunk_count: 'How many chunks an edit produces, against the canonical count.',
  edit_length_changing: 'Edits that grow or shrink a file.',
  edit_length_preserving: 'In-place edits that keep the file length.',
  file_size_transition: 'Files crossing the 128 KiB small/large content boundary, both ways.',
  git_tool_workflow: 'Git status, diff, add and commit inside a Workspace.',
  historical_access: 'Read old Commits: fork points, divergent heads, either side of a boundary.',
  init_namespace: 'Project Init of a namespace into a new Store.',
  mixed_load_bearing: 'Reads, writes and Commits at once, with exhaustive variants.',
  multi_workspace_development: 'Several Workspaces working over one Store at the same time.',
  namespace_mutation: 'Renames, moves and deletes across a namespace.',
  payload_create_read: 'Create files of every size and read them back.',
  store_footprint: 'What the Store occupies after a workload.',
  tiny_file_churn: 'Many tiny files created, changed and removed.',
  workspace_change_locality: 'A change costs what it touches, not the size of the tree.',
};

export const RESULT_ORDER: Result[] = ['PASS', 'EXCEPTION', 'WARN', 'MISS', 'FAIL', 'REUSED', 'N/A'];

export function tally(rows: Row[]) {
  const t: Partial<Record<Result, number>> = {};
  for (const r of rows) t[r.result] = (t[r.result] ?? 0) + 1;
  return RESULT_ORDER.filter((k) => t[k]).map((k) => [k, t[k]!] as const);
}

export const families = () => {
  const seen = new Set<string>();
  for (const r of RELEASES) for (const row of r.rows) seen.add(row.family);
  return [...seen].sort();
};

export const latest = () => [...RELEASES].reverse().find((r) => r.measured)!;
