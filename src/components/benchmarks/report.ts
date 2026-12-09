// Build-time markdown report parser and provenance helpers for LayerFS 2.0 benchmark
// reports vendored under data/bench/2.0.0/. Parses fixed report tables faithfully without
// recomputing new metrics, failing loudly if expected headers or sections are missing.
import sourceJson from '../../../data/bench/2.0.0/source.json';

export type Backend = 'sqlite' | 'postgresql';

export interface BenchSource {
  repo: string;
  ref: string;
  commit: string;
  shortCommit: string;
  batches: {
    sqlite: { dateDir: string; layerfsCommit: string; upstreamTemplate: string };
    postgresql: { dateDir: string; layerfsCommit: string; upstreamTemplate: string };
    deltabox: { dateDir: string; layerfsCommit: string; deltaboxLiteCommit: string; upstreamTemplate: string };
  };
  suites: string[];
  files: { local: string; upstream: string; backend: string; suite: string }[];
}

export const BENCH_SOURCE = sourceJson as BenchSource;
export const BENCH_PIN = BENCH_SOURCE.shortCommit;
export const BENCH_GITHUB = `${BENCH_SOURCE.repo}`;

export function benchBlobUrl(upstreamPath: string): string {
  return `${BENCH_GITHUB}/blob/${BENCH_PIN}/${upstreamPath}`;
}

export function benchTreeUrl(upstreamPath: string): string {
  return `${BENCH_GITHUB}/tree/${BENCH_PIN}/${upstreamPath}`;
}

export interface MdTable {
  headers: string[];
  rows: Record<string, string>[];
}

export interface MdSection {
  level: number;
  heading: string;
  path: string[];
  tables: MdTable[];
  bullets: string[];
  paragraphs: string[];
  codeBlocks: { lang: string; code: string }[];
}

export interface ParsedReport {
  path: string;
  title: string;
  date: string;
  outcome: string;
  run: Record<string, string>;
  sections: MdSection[];
}

export interface FailedRow {
  case: string;
  size: string;
  outcome: string;
  reason: string;
}

const rawReports = import.meta.glob('/data/bench/2.0.0/**/report.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

export function loadReport(localRel: string): ParsedReport {
  const key = `/data/bench/2.0.0/${localRel}`;
  const raw = rawReports[key];
  if (!raw) throw new Error(`report.ts: missing vendored report ${key}`);
  return parseReport(raw, localRel);
}

export function loadSuiteReports(suite: string): Record<Backend, ParsedReport> {
  return {
    sqlite: loadReport(`sqlite/${suite}/report.md`),
    postgresql: loadReport(`postgresql/${suite}/report.md`),
  };
}

function splitTableLine(line: string): string[] {
  const trimmed = line.trim();
  const inner = trimmed.startsWith('|') ? trimmed.slice(1) : trimmed;
  const body = inner.endsWith('|') ? inner.slice(0, -1) : inner;
  return body.split('|').map((c) => c.trim());
}

function isSeparatorLine(line: string): boolean {
  const cells = splitTableLine(line);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

export function parseReport(raw: string, path: string): ParsedReport {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  let title = '';
  let date = '';
  let outcome = '';
  const sections: MdSection[] = [];
  const stack: { level: number; heading: string }[] = [];
  let current: MdSection | null = null;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const hMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1].length;
      const heading = hMatch[2].trim();
      if (level === 1 && !title) {
        const titleMatch = heading.match(/^(.+?)\s+[—-]\s+(\d{4}-\d{2}-\d{2})$/);
        title = titleMatch ? titleMatch[1].trim() : heading;
        date = titleMatch ? titleMatch[2] : '';
        continue;
      }
      while (stack.length && stack[stack.length - 1].level >= level) stack.pop();
      stack.push({ level, heading });
      current = {
        level,
        heading,
        path: stack.map((s) => s.heading),
        tables: [],
        bullets: [],
        paragraphs: [],
        codeBlocks: [],
      };
      sections.push(current);
      continue;
    }

    if (!current) {
      const t = line.trim();
      if (t.startsWith('**') && !outcome) outcome = t;
      continue;
    }

    if (line.trim().startsWith('```')) {
      const lang = line.trim().slice(3).trim();
      const buf: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        buf.push(lines[i]);
        i += 1;
      }
      current.codeBlocks.push({ lang, code: buf.join('\n') });
      continue;
    }

    if (line.trim().startsWith('|') && i + 1 < lines.length && isSeparatorLine(lines[i + 1])) {
      const headers = splitTableLine(line);
      i += 2;
      const rows: Record<string, string>[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const vals = splitTableLine(lines[i]);
        rows.push(Object.fromEntries(headers.map((h, idx) => [h, vals[idx] ?? ''])));
        i += 1;
      }
      i -= 1;
      current.tables.push({ headers, rows });
      continue;
    }

    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('- ')) {
      current.bullets.push(trimmed.slice(2).trim());
    } else {
      current.paragraphs.push(trimmed);
    }
  }

  if (!title || !date) throw new Error(`report.ts: ${path}: missing title or date heading`);
  if (!outcome) throw new Error(`report.ts: ${path}: missing outcome summary`);

  const runSec = sections.find((s) => s.level === 2 && s.heading === 'Run');
  if (!runSec || !runSec.tables.length) throw new Error(`report.ts: ${path}: missing ## Run table`);
  const run: Record<string, string> = {};
  for (const row of runSec.tables[0].rows) {
    if (row.Item) run[row.Item] = row.Value ?? '';
  }

  return { path, title, date, outcome, run, sections };
}

export function findSection(report: ParsedReport, heading: string, parentHeading?: string): MdSection {
  const sec = report.sections.find((s) =>
    parentHeading
      ? s.heading === heading && s.path.includes(parentHeading)
      : s.heading === heading,
  );
  if (!sec) throw new Error(`report.ts: ${report.path}: missing section "${parentHeading ? `${parentHeading} / ` : ''}${heading}"`);
  return sec;
}

export function optSection(report: ParsedReport, heading: string, parentHeading?: string): MdSection | undefined {
  return report.sections.find((s) =>
    parentHeading
      ? s.heading === heading && s.path.includes(parentHeading)
      : s.heading === heading,
  );
}

export function stripMd(raw: string): string {
  return raw
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim();
}

export function isBlankOrDash(raw: string): boolean {
  const s = stripMd(raw);
  return s === '' || s === '—' || s === '-';
}

export function isFailedCell(raw: string): boolean {
  return /^(failed|FAILED)\b/.test(stripMd(raw));
}

export function parseNum(raw: string, context = ''): number {
  const s = stripMd(raw).replace(/,/g, '').replace(/[×x]$/i, '');
  const n = Number(s);
  if (!Number.isFinite(n)) throw new Error(`report.ts: expected number for "${raw}"${context ? ` (${context})` : ''}`);
  return n;
}

export function parseOptNum(raw: string, context = ''): number | null {
  if (isBlankOrDash(raw) || isFailedCell(raw)) return null;
  return parseNum(raw, context);
}

export function parseUnitValue(raw: string, context = ''): { value: number; unit: string; raw: string } {
  const clean = stripMd(raw);
  const m = clean.match(/^([0-9,]+(?:\.[0-9]+)?)\s*(.+)$/);
  if (!m) throw new Error(`report.ts: expected "<num> <unit>" for "${raw}"${context ? ` (${context})` : ''}`);
  return { value: Number(m[1].replace(/,/g, '')), unit: m[2].trim(), raw: clean };
}

export function parseFailedRows(report: ParsedReport): FailedRow[] {
  const sec = optSection(report, 'Failed and unrun rows');
  if (!sec || !sec.tables.length) return [];
  return sec.tables[0].rows
    .filter((r) => r.Case && r.Case !== 'none')
    .map((r) => ({
      case: stripMd(r.Case),
      size: stripMd(r.Size),
      outcome: stripMd(r.Outcome),
      reason: stripMd(r.Reason),
    }));
}

export function parseBySizeRows(report: ParsedReport): { headers: string[]; rows: Record<string, string>[] } {
  const sec = optSection(report, 'By size');
  if (!sec || !sec.tables.length) return { headers: [], rows: [] };
  return sec.tables[0];
}
