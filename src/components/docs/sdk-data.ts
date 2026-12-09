// Build-time parser and typed dataset for the vendored LayerFS 2.0 SDK reference
// (data/sdk/2.0.0/*.md). Loads all family markdown files uniformly without per-file
// special cases, fails with file and line on malformed input, and asserts call counts
// and signatures at module evaluation time.
import sourceJson from '../../../data/sdk/2.0.0/source.json';

export interface SdkSource {
  repo: string;
  ref: string;
  commit: string;
  path: string;
  files: string[];
}

export type McpProfile = 'work' | 'admin';

export interface SdkArg {
  name: string;
  kind: string;
  rule: string;
  optional: boolean;
}

export interface SdkReturnRow {
  form: string;
  keys: string;
}

export interface SdkRefusalRow {
  code: string;
  when: string;
  next?: string;
}

export interface SdkExample {
  lang: string;
  code: string;
}

export interface SdkTable {
  headers: string[];
  rows: string[][];
}

export interface SdkCall {
  name: string;
  family: string;
  method: string;
  anchor: string;
  summary: string;
  signatures: {
    cli: string;
    node?: string;
  };
  args: SdkArg[];
  returns: SdkReturnRow[];
  refuses: SdkRefusalRow[];
  examples: SdkExample[];
  extraTables: SdkTable[];
  mcp: McpProfile;
  sourceLine: number;
}

export interface SdkFamily {
  id: string;
  title: string;
  summary: string;
  shortDescription: string;
  mcpGroup: McpProfile | 'mixed';
  callCount: number;
  calls: SdkCall[];
  familyErrors: SdkRefusalRow[];
  familyErrorsNote?: string;
  githubUrl: string;
}

export interface SdkRemovedEntry {
  was: string;
  now: string;
}

export interface SdkData {
  source: SdkSource;
  families: SdkFamily[];
  familyCount: number;
  totalCalls: number;
  calls: SdkCall[];
  callsByName: Record<string, SdkCall>;
  familiesById: Record<string, SdkFamily>;
  removedWithNoAlias: SdkRemovedEntry[];
}

interface ParsedTable {
  headers: string[];
  rows: string[][];
  endIndex: number;
}

function parseError(file: string, line: number, message: string): Error {
  return new Error(`sdk-data.ts: ${file}:${line}: ${message}`);
}

const isTableSeparator = (line: string): boolean =>
  /^\|[\s:-]+(?:\|[\s:-]+)+\|?\s*$/.test(line.trim());

/** Split a GFM table row into cells, respecting backtick code spans and `\|` escapes. */
function splitTableRow(line: string, file: string, lineNumber: number): string[] {
  const trimmed = line.trim();
  if (!trimmed.startsWith('|')) {
    throw parseError(file, lineNumber, `expected table row starting with "|", got "${trimmed}"`);
  }
  const inner = trimmed.endsWith('|') ? trimmed.slice(1, -1) : trimmed.slice(1);
  const cells: string[] = [];
  let cur = '';
  let inCode = false;
  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i];
    if (ch === '\\' && inner[i + 1] === '|') {
      cur += '|';
      i += 1;
      continue;
    }
    if (ch === '`') {
      inCode = !inCode;
      cur += ch;
      continue;
    }
    if (ch === '|' && !inCode) {
      cells.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

function parseTable(lines: string[], startIndex: number, file: string): ParsedTable {
  if (startIndex + 1 >= lines.length || !isTableSeparator(lines[startIndex + 1])) {
    throw parseError(file, startIndex + 1, 'expected markdown table separator row');
  }
  const headers = splitTableRow(lines[startIndex], file, startIndex + 1);
  const rows: string[][] = [];
  let i = startIndex + 2;
  while (i < lines.length && lines[i].trim().startsWith('|')) {
    const cells = splitTableRow(lines[i], file, i + 1);
    if (cells.length !== headers.length) {
      throw parseError(
        file,
        i + 1,
        `table column count mismatch: expected ${headers.length}, got ${cells.length}`,
      );
    }
    rows.push(cells);
    i += 1;
  }
  return { headers, rows, endIndex: i };
}

/**
 * Strip relative markdown links and internal repo/issue references so user-facing SDK
 * data carries clean text with no broken relative URLs or contributor-only citations.
 */
function cleanText(raw: string): string {
  let out = raw.replace(/\s+/g, ' ').trim();
  // Remove parenthetical crate/source citations: ([`file.rs`](../../...) optional note)
  out = out.replace(/\s*\(\[`[^`]+`\]\([^)]*crates\/[^)]+\)(?:[^()]*|\([^()]*\))*\)/g, '');
  // Remove trailing comma-separated crate links: , [`file.rs`](../../...)
  out = out.replace(/,\s*\[`[^`]+`\]\([^)]*crates\/[^)]+\)/g, '');
  // Remove standalone crate links if any remain
  out = out.replace(/\[`([^`]+)`\]\([^)]*crates\/[^)]+\)/g, '$1');
  // Unwrap remaining relative links [label](path) -> label (keep external http/https if any)
  out = out.replace(/\[([^\]]+)\]\((?!https?:\/\/)[^)]+\)/g, '$1');
  // Remove parenthetical internal issue / review / spec / decision notes
  out = out.replace(/\s*\((?:[^()]*#\d+[^()]*|spec v\d+[^()]*|DECISIONS\.md[^()]*|RV\d+[^()]*)\)/g, '');
  // Remove trailing bare internal refs like "RV3 FAIL 1" or "#776 G1"
  out = out.replace(/\s*\bRV\d+\s+FAIL\s+\d+\b/g, '');
  // Clean up spacing before punctuation left by removals
  out = out.replace(/\s+([,.;:])/g, '$1').replace(/;\s*\)/g, ')').replace(/\s{2,}/g, ' ').trim();
  return out;
}

function parseArgName(cell: string, file: string, lineNumber: number): { name: string; optional: boolean } {
  const m = /^`([a-z0-9_]+)`(\s+option|\s+\(optional\))?$/.exec(cell);
  if (!m) {
    throw parseError(file, lineNumber, `invalid argument cell "${cell}"`);
  }
  return {
    name: m[1],
    optional: Boolean(m[2]),
  };
}

function parseRefusalTable(headers: string[], rows: string[][], file: string, startLine: number): SdkRefusalRow[] {
  const lower = headers.map((h) => h.toLowerCase());
  if (lower[0] === 'refusal' || lower[0] === 'error') {
    const whenIdx = lower.indexOf('when');
    if (whenIdx < 0) {
      throw parseError(file, startLine, `refusal table missing "When" column: ${headers.join(' | ')}`);
    }
    const nextIdx = lower.indexOf('next');
    return rows.map((row) => {
      const entry: SdkRefusalRow = {
        code: cleanText(row[0]),
        when: cleanText(row[whenIdx]),
      };
      if (nextIdx >= 0) {
        const nextVal = cleanText(row[nextIdx]);
        if (nextVal) entry.next = nextVal;
      }
      return entry;
    });
  }
  if (lower[0] === 'refused') {
    const codeIdx = lower.indexOf('code');
    if (codeIdx < 0) {
      throw parseError(file, startLine, `refused table missing "Code" column: ${headers.join(' | ')}`);
    }
    const effectIdx = lower.indexOf('before any effect');
    return rows.map((row) => {
      const entry: SdkRefusalRow = {
        code: cleanText(row[codeIdx]),
        when: cleanText(row[0]),
      };
      if (effectIdx >= 0) {
        const effect = cleanText(row[effectIdx]);
        if (effect) entry.next = `before any effect: ${effect}`;
      }
      return entry;
    });
  }
  throw parseError(file, startLine, `unrecognized refusal table headers: ${headers.join(' | ')}`);
}

function parseReadme(
  content: string,
  file: string,
): { familyOrder: { id: string; shortDescription: string }[]; removedWithNoAlias: SdkRemovedEntry[] } {
  const lines = content.split(/\r?\n/);
  const familyOrder: { id: string; shortDescription: string }[] = [];
  const removedWithNoAlias: SdkRemovedEntry[] = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (line === '## Pages') {
      let j = i + 1;
      while (j < lines.length && !lines[j].trim().startsWith('|')) j += 1;
      if (j >= lines.length) throw parseError(file, i + 1, 'missing table under ## Pages');
      const table = parseTable(lines, j, file);
      for (const row of table.rows) {
        const m = /^\[([a-z0-9_]+)\]\(\1\.md\)$/.exec(row[0]);
        if (!m) throw parseError(file, j + 1, `unexpected Pages row "${row[0]}"`);
        familyOrder.push({ id: m[1], shortDescription: cleanText(row[1]) });
      }
      i = table.endIndex - 1;
    } else if (line === '## Removed with no alias') {
      let j = i + 1;
      while (j < lines.length && !lines[j].trim().startsWith('|')) j += 1;
      if (j >= lines.length) throw parseError(file, i + 1, 'missing table under ## Removed with no alias');
      const table = parseTable(lines, j, file);
      for (const row of table.rows) {
        removedWithNoAlias.push({
          was: cleanText(row[0]),
          now: cleanText(row[1]),
        });
      }
      i = table.endIndex - 1;
    }
  }

  if (familyOrder.length === 0) {
    throw parseError(file, 1, 'failed to extract family list from ## Pages');
  }
  return { familyOrder, removedWithNoAlias };
}

function parseCallSection(
  lines: string[],
  startIdx: number,
  endIdx: number,
  familyId: string,
  file: string,
): SdkCall {
  const headingLine = lines[startIdx].trim();
  const sourceLine = startIdx + 1;
  const headingMatch = /^###\s+([a-z0-9_]+)\.([a-z0-9_]+)$/.exec(headingLine);
  if (!headingMatch) {
    throw parseError(file, sourceLine, `invalid call heading "${headingLine}"`);
  }
  const [, callFamily, method] = headingMatch;
  if (callFamily !== familyId) {
    throw parseError(file, sourceLine, `call "${callFamily}.${method}" does not match family "${familyId}"`);
  }
  const name = `${callFamily}.${method}`;
  const anchor = `${callFamily}-${method}`;

  // Collect summary lines before the first ```text signature block.
  let i = startIdx + 1;
  const summaryLines: string[] = [];
  while (i < endIdx && !lines[i].trim().startsWith('```')) {
    summaryLines.push(lines[i]);
    i += 1;
  }
  const summary = cleanText(summaryLines.join(' '));
  if (!summary) {
    throw parseError(file, sourceLine, `missing summary paragraph for ${name}`);
  }
  if (i >= endIdx || lines[i].trim() !== '```text') {
    throw parseError(file, i < endIdx ? i + 1 : sourceLine, `expected \`\`\`text signature block for ${name}`);
  }

  // Parse signature block (CLI and Node; Python omitted per site spec).
  const sigStartLine = i + 1;
  i += 1;
  let cli = '';
  let node: string | undefined;
  while (i < endIdx && lines[i].trim() !== '```') {
    const rawSig = lines[i].trim();
    if (rawSig) {
      const mSig = /^(CLI|Node|Python)\s+(.+)$/.exec(rawSig);
      if (!mSig) {
        throw parseError(file, i + 1, `unexpected signature line "${rawSig}" in ${name}`);
      }
      if (mSig[1] === 'CLI') cli = mSig[2].trim();
      else if (mSig[1] === 'Node') node = mSig[2].trim();
    }
    i += 1;
  }
  if (i >= endIdx) {
    throw parseError(file, sigStartLine, `unclosed signature block in ${name}`);
  }
  if (!cli) {
    throw parseError(file, sigStartLine, `missing CLI signature for ${name}`);
  }
  i += 1;

  const args: SdkArg[] = [];
  const returns: SdkReturnRow[] = [];
  const refuses: SdkRefusalRow[] = [];
  const examples: SdkExample[] = [];
  const extraTables: SdkTable[] = [];

  while (i < endIdx) {
    const trimmed = lines[i].trim();

    if (trimmed.startsWith('```')) {
      const fenceLine = i + 1;
      const lang = trimmed.slice(3).trim();
      if (!lang) {
        throw parseError(file, fenceLine, `expected language tag on example code fence in ${name}`);
      }
      i += 1;
      const codeLines: string[] = [];
      while (i < endIdx && lines[i].trim() !== '```') {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i >= endIdx) {
        throw parseError(file, fenceLine, `unclosed example code fence in ${name}`);
      }
      examples.push({ lang, code: codeLines.join('\n').trimEnd() });
      i += 1;
      continue;
    }

    if (trimmed.startsWith('|') && i + 1 < endIdx && isTableSeparator(lines[i + 1])) {
      const tableLine = i + 1;
      const table = parseTable(lines, i, file);
      const h0 = table.headers[0]?.toLowerCase() ?? '';
      const h1 = table.headers[1]?.toLowerCase() ?? '';

      if (h0 === 'argument' && h1 === 'kind') {
        if (table.headers.length < 3 || table.headers[2].toLowerCase() !== 'rule') {
          throw parseError(file, tableLine, `unexpected Argument table headers in ${name}`);
        }
        table.rows.forEach((row, idx) => {
          const parsed = parseArgName(row[0], file, tableLine + 2 + idx);
          args.push({
            name: parsed.name,
            kind: cleanText(row[1]),
            rule: cleanText(row[2]),
            optional: parsed.optional,
          });
        });
      } else if (h0 === 'answer' && h1 === 'keys') {
        for (const row of table.rows) {
          returns.push({
            form: cleanText(row[0]),
            keys: cleanText(row[1]),
          });
        }
      } else if (h0 === 'refusal' || h0 === 'refused' || h0 === 'error') {
        refuses.push(...parseRefusalTable(table.headers, table.rows, file, tableLine));
      } else {
        extraTables.push({
          headers: table.headers.map(cleanText),
          rows: table.rows.map((r) => r.map(cleanText)),
        });
      }

      i = table.endIndex;
      continue;
    }

    i += 1;
  }

  if (returns.length === 0) {
    throw parseError(file, sourceLine, `missing Answer table for ${name}`);
  }
  const callRow = returns.find((r) => r.form === 'call');
  const mcpMatch = callRow ? /\bMCP\s+`(work|admin)`/.exec(callRow.keys) : null;
  if (!mcpMatch) {
    throw parseError(file, sourceLine, `missing MCP profile in Answer table for ${name}`);
  }

  return {
    name,
    family: callFamily,
    method,
    anchor,
    summary,
    signatures: node ? { cli, node } : { cli },
    args,
    returns,
    refuses,
    examples,
    extraTables,
    mcp: mcpMatch[1] as McpProfile,
    sourceLine,
  };
}

function parseFamilyFile(
  content: string,
  file: string,
  familyId: string,
  shortDescription: string,
  source: SdkSource,
): { family: SdkFamily; headingCount: number } {
  const lines = content.split(/\r?\n/);

  // Title (# <family> family)
  const h1Idx = lines.findIndex((l) => /^#\s+/.test(l));
  if (h1Idx < 0) throw parseError(file, 1, 'missing top-level # heading');
  const title = lines[h1Idx].replace(/^#\s+/, '').trim();

  // Lead summary paragraph (between Status blockquote and metadata table / ## Calls)
  let leadStart = h1Idx + 1;
  while (leadStart < lines.length) {
    const t = lines[leadStart].trim();
    if (!t || t.startsWith('>')) {
      leadStart += 1;
      continue;
    }
    break;
  }
  const leadLines: string[] = [];
  let cursor = leadStart;
  while (cursor < lines.length) {
    const t = lines[cursor].trim();
    if (!t || t.startsWith('|') || t.startsWith('## ')) break;
    leadLines.push(lines[cursor]);
    cursor += 1;
  }
  const summary = cleanText(leadLines.join(' '));
  if (!summary) throw parseError(file, leadStart + 1, 'missing family summary paragraph');

  const callsH2Idx = lines.findIndex((l) => l.trim() === '## Calls');
  if (callsH2Idx < 0) throw parseError(file, 1, 'missing ## Calls section');

  // Scan ## Family errors and ## Related boundaries.
  const tailH2Idx = lines.findIndex(
    (l, idx) => idx > callsH2Idx && /^##\s+(?:Family errors|Related)\s*$/.test(l.trim()),
  );
  const callsEndIdx = tailH2Idx >= 0 ? tailH2Idx : lines.length;

  const callHeadingIndices: number[] = [];
  for (let i = callsH2Idx + 1; i < callsEndIdx; i += 1) {
    if (lines[i].startsWith('### ')) {
      callHeadingIndices.push(i);
    } else if (/^#{1,2}\s+/.test(lines[i])) {
      throw parseError(file, i + 1, `unexpected heading "${lines[i]}" inside ## Calls`);
    }
  }
  if (callHeadingIndices.length === 0) {
    throw parseError(file, callsH2Idx + 1, 'no ### family.call headings found under ## Calls');
  }

  const calls: SdkCall[] = callHeadingIndices.map((startIdx, idx) => {
    const endIdx = idx + 1 < callHeadingIndices.length ? callHeadingIndices[idx + 1] : callsEndIdx;
    return parseCallSection(lines, startIdx, endIdx, familyId, file);
  });

  // Parse ## Family errors if present.
  const familyErrors: SdkRefusalRow[] = [];
  let familyErrorsNote: string | undefined;
  const famErrIdx = lines.findIndex((l, idx) => idx > callsH2Idx && l.trim() === '## Family errors');
  if (famErrIdx >= 0) {
    const nextH2 = lines.findIndex((l, idx) => idx > famErrIdx && /^##\s+/.test(l));
    const errEnd = nextH2 >= 0 ? nextH2 : lines.length;
    const noteLines: string[] = [];
    for (let i = famErrIdx + 1; i < errEnd; i += 1) {
      if (lines[i].trim().startsWith('|') && i + 1 < errEnd && isTableSeparator(lines[i + 1])) {
        const table = parseTable(lines, i, file);
        familyErrors.push(...parseRefusalTable(table.headers, table.rows, file, i + 1));
        i = table.endIndex - 1;
      } else if (lines[i].trim()) {
        noteLines.push(lines[i]);
      }
    }
    const cleanedNote = cleanText(noteLines.join(' '));
    if (cleanedNote) familyErrorsNote = cleanedNote;
  }

  const mcpProfiles = new Set(calls.map((c) => c.mcp));
  const mcpGroup: SdkFamily['mcpGroup'] =
    mcpProfiles.size === 1 ? (calls[0].mcp as McpProfile) : 'mixed';

  return {
    family: {
      id: familyId,
      title,
      summary,
      shortDescription,
      mcpGroup,
      callCount: calls.length,
      calls,
      familyErrors,
      ...(familyErrorsNote ? { familyErrorsNote } : {}),
      githubUrl: `${source.repo}/blob/${source.ref}/${source.path}/${familyId}.md`,
    },
    headingCount: callHeadingIndices.length,
  };
}

function assertSdkDataIntegrity(
  families: SdkFamily[],
  headingCounts: Map<string, number>,
): void {
  if (families.length === 0) {
    throw new Error('sdk-data.ts: self-check failed: zero families parsed');
  }
  const seenCalls = new Set<string>();
  let totalHeadings = 0;
  for (const family of families) {
    const expectedHeadings = headingCounts.get(family.id) ?? 0;
    totalHeadings += expectedHeadings;
    if (family.calls.length !== expectedHeadings || family.callCount !== expectedHeadings) {
      throw new Error(
        `sdk-data.ts: self-check failed for ${family.id}: ${family.calls.length} calls parsed vs ${expectedHeadings} headings`,
      );
    }
    for (const call of family.calls) {
      if (seenCalls.has(call.name)) {
        throw new Error(`sdk-data.ts: self-check failed: duplicate call "${call.name}"`);
      }
      seenCalls.add(call.name);
      if (!call.signatures.cli.trim()) {
        throw new Error(`sdk-data.ts: self-check failed: "${call.name}" has no CLI signature`);
      }
    }
  }
  if (seenCalls.size !== totalHeadings) {
    throw new Error(
      `sdk-data.ts: self-check failed: total calls (${seenCalls.size}) != heading count (${totalHeadings})`,
    );
  }
}

export function parseSdkDataset(files: Record<string, string>, source: SdkSource): SdkData {
  const byBasename = new Map<string, { path: string; content: string }>();
  for (const [path, content] of Object.entries(files)) {
    const base = path.split('/').at(-1)!;
    byBasename.set(base, { path, content });
  }

  const readme = byBasename.get('README.md');
  if (!readme) {
    throw new Error('sdk-data.ts: missing README.md in vendored SDK files');
  }
  const { familyOrder, removedWithNoAlias } = parseReadme(readme.content, readme.path);

  const expectedFiles = new Set(['README.md', ...familyOrder.map((f) => `${f.id}.md`)]);
  for (const base of byBasename.keys()) {
    if (!expectedFiles.has(base)) {
      throw new Error(`sdk-data.ts: unexpected file "${base}" not listed in README.md`);
    }
  }

  const families: SdkFamily[] = [];
  const headingCounts = new Map<string, number>();

  for (const { id, shortDescription } of familyOrder) {
    const entry = byBasename.get(`${id}.md`);
    if (!entry) {
      throw new Error(`sdk-data.ts: missing "${id}.md" listed in README.md`);
    }
    const { family, headingCount } = parseFamilyFile(entry.content, entry.path, id, shortDescription, source);
    families.push(family);
    headingCounts.set(id, headingCount);
  }

  assertSdkDataIntegrity(families, headingCounts);

  const calls = families.flatMap((f) => f.calls);
  const callsByName = Object.fromEntries(calls.map((c) => [c.name, c]));
  const familiesById = Object.fromEntries(families.map((f) => [f.id, f]));

  return {
    source,
    families,
    familyCount: families.length,
    totalCalls: calls.length,
    calls,
    callsByName,
    familiesById,
    removedWithNoAlias,
  };
}

const markdownFiles = import.meta.glob<string>('/data/sdk/2.0.0/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
});

export const sdkData: SdkData = parseSdkDataset(markdownFiles, sourceJson as SdkSource);
export const SDK_SOURCE = sdkData.source;
export const SDK_FAMILIES = sdkData.families;
export const SDK_CALLS = sdkData.calls;
export const TOTAL_CALLS = sdkData.totalCalls;
export const FAMILY_COUNT = sdkData.familyCount;
export const REMOVED_CALLS = sdkData.removedWithNoAlias;

export const getFamily = (id: string): SdkFamily | undefined => sdkData.familiesById[id];
export const getCall = (name: string): SdkCall | undefined => sdkData.callsByName[name];
