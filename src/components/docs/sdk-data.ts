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
  mcp?: McpProfile;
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
    const errLine = startIndex + 1 < lines.length ? startIndex + 2 : startIndex + 1;
    throw parseError(file, errLine, 'expected markdown table separator row');
  }
  const headers = splitTableRow(lines[startIndex], file, startIndex + 1);
  const sepCols = splitTableRow(lines[startIndex + 1], file, startIndex + 2);
  if (sepCols.length !== headers.length) {
    throw parseError(
      file,
      startIndex + 2,
      `table separator column count mismatch: expected ${headers.length}, got ${sepCols.length}`,
    );
  }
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
  if (rows.length === 0) {
    throw parseError(file, startIndex + 1, 'empty markdown table');
  }
  return { headers, rows, endIndex: i };
}

/**
 * Strip relative markdown links and internal repo/issue references so user-facing SDK
 * data carries clean text with no broken relative URLs or contributor-only citations.
 */
function cleanText(raw: string): string {
  let out = raw.replace(/\s+/g, ' ').trim();
  // Remove crate/source citations and any trailing Rust symbol name inside the same note.
  out = out.replace(/[;,]\s*\[`[^`]+`\]\([^)]*crates\/[^)]+\)(?:\s+`[^`]+`)?/g, '');
  out = out.replace(/\[`[^`]+`\]\([^)]*crates\/[^)]+\)(?:\s+`[^`]+`)?/g, '');
  // Unwrap remaining relative links [label](path) -> label (keep external http/https if any).
  out = out.replace(/\[([^\]]+)\]\((?!https?:\/\/)[^)]+\)/g, '$1');
  // Remove standalone parenthetical internal refs without deleting real sibling clauses.
  out = out.replace(
    /\s*\((?:#\d+(?:\s+(?:review|[A-Z]\d+))?|spec v\d+|DECISIONS\.md[^()]*|RV\d+(?:\s+FAIL\s+[\d,\s]+)?)\)/g,
    '',
  );
  // Strip inline issue/review/spec markers while keeping surrounding descriptions intact.
  out = out.replace(/[;,]\s*#\d+\b(?:\s+(?:review|[A-Z]\d+))?/g, '');
  out = out.replace(/\s*#\d+\b(?:\s+(?:review|[A-Z]\d+))?/g, '');
  out = out.replace(/;\s*RV\d+[^);]*/g, '');
  out = out.replace(/\s*\bRV\d+\s+FAIL\s+[\d,\s]+/g, '');
  out = out.replace(/\bspec v\d+\b[;,]?\s*/g, '');
  out = out.replace(/\bDECISIONS\.md(?:\s+[A-Z0-9-]+)?[;,]?\s*/g, '');
  // Clean up empty parens and punctuation artifacts left after removals.
  out = out
    .replace(/\(\s*[;,]?\s*\)/g, '')
    .replace(/\(\s*[;,]\s*/g, '(')
    .replace(/\s*[;,]\s*\)/g, ')')
    .replace(/\s+([,.;:])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return out;
}

// One argument cell: `name`, `name` option, `name` (optional), or several names that share a
// row (`before_context`, `after_context`, `context`).
function parseArgNames(cell: string, file: string, lineNumber: number): { name: string; optional: boolean }[] {
  const m = /^((?:`[a-z0-9_]+`)(?:,\s*`[a-z0-9_]+`)*)(\s+options?|\s+\(optional\))?$/.exec(cell);
  if (!m) {
    throw parseError(file, lineNumber, `invalid argument cell "${cell}"`);
  }
  return [...m[1].matchAll(/`([a-z0-9_]+)`/g)].map((n) => ({ name: n[1], optional: Boolean(m[2]) }));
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
): SdkCall | null {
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
  let summary = cleanText(summaryLines.join(' '));
  if (i >= endIdx || lines[i].trim() !== '```text') {
    // A section with no signature block documents only the Node call (project.verify at
    // v2.0.0): the CLI reference leaves it out, and the self-check counts it as skipped.
    if (!summary || (i < endIdx && !lines[i].trim().startsWith('```'))) {
      throw parseError(file, i < endIdx ? i + 1 : sourceLine, `expected \`\`\`text signature block for ${name}`);
    }
    return null;
  }

  // Parse signature block (CLI and Node; Python omitted per site spec).
  const sigStartLine = i + 1;
  i += 1;
  let cli = '';
  let node: string | undefined;
  while (i < endIdx && lines[i].trim() !== '```') {
    const rawSig = lines[i].trim();
    if (rawSig) {
      // A line is labelled (`CLI  layerfs …`, `Node  await layerfs.…`) or, in newer pages, bare:
      // `layerfs …` is the command and `layerfs.…` or `await layerfs.…` the Node call.
      const mSig = /^(CLI|Node|Python|MCP)\s+(.+)$/.exec(rawSig);
      if (mSig) {
        if (mSig[1] === 'CLI') cli = mSig[2].trim();
        else if (mSig[1] === 'Node') node = mSig[2].trim();
      } else if (/^layerfs\s/.test(rawSig)) {
        cli = rawSig;
      } else if (/^(await\s+)?layerfs\./.test(rawSig)) {
        node = rawSig.startsWith('await') ? rawSig : `await ${rawSig}`;
      } else {
        throw parseError(file, i + 1, `unexpected signature line "${rawSig}" in ${name}`);
      }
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

  // Newer pages put the summary after the signature: the first paragraph there.
  if (!summary) {
    while (i < endIdx && !lines[i].trim()) i += 1;
    const after: string[] = [];
    while (i < endIdx && lines[i].trim() && !/^(```|\||#)/.test(lines[i].trim())) {
      after.push(lines[i]);
      i += 1;
    }
    summary = cleanText(after.join(' '));
  }
  if (!summary) {
    throw parseError(file, sourceLine, `missing summary paragraph for ${name}`);
  }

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

    if (trimmed.startsWith('|')) {
      const tableLine = i + 1;
      const table = parseTable(lines, i, file);
      const h0 = table.headers[0]?.toLowerCase() ?? '';
      const h1 = table.headers[1]?.toLowerCase() ?? '';

      if (h0 === 'argument' && h1 === 'kind') {
        if (table.headers.length < 3 || table.headers[2].toLowerCase() !== 'rule') {
          throw parseError(file, tableLine, `unexpected Argument table headers in ${name}`);
        }
        table.rows.forEach((row, idx) => {
          // Several names in one row stay one row, as options: `files_only, count`.
          const names = parseArgNames(row[0], file, tableLine + 2 + idx);
          args.push({
            name: names.map((a) => a.name).join(', '),
            kind: cleanText(row[1]),
            rule: cleanText(row[2]),
            optional: names.length > 1 || names[0].optional,
          });
        });
      } else if (h0 === 'answer' && h1 === 'keys') {
        if (table.headers.length !== 2) {
          throw parseError(file, tableLine, `unexpected Answer table headers in ${name}`);
        }
        for (const row of table.rows) {
          returns.push({
            form: cleanText(row[0]),
            keys: cleanText(row[1]),
          });
        }
      } else if (h0 === 'refusal' || h0 === 'refused' || h0 === 'error') {
        refuses.push(...parseRefusalTable(table.headers, table.rows, file, tableLine));
      } else {
        const keepIndices = table.headers
          .map((h, idx) => (h.trim().toLowerCase() === 'source' ? -1 : idx))
          .filter((idx) => idx >= 0);
        if (keepIndices.length === 0) {
          throw parseError(file, tableLine, `supplementary table has no exportable columns in ${name}`);
        }
        extraTables.push({
          headers: keepIndices.map((idx) => cleanText(table.headers[idx])),
          rows: table.rows.map((r) => keepIndices.map((idx) => cleanText(r[idx]))),
        });
      }

      i = table.endIndex;
      continue;
    }

    i += 1;
  }

  // Doctor and tree pages describe their answer in prose and have no Answer table, so neither
  // the table nor its MCP profile is required.
  const callRow = returns.find((r) => r.form === 'call');
  const mcpMatch = callRow ? /\bMCP\s+`(work|admin)`/.exec(callRow.keys) : null;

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
    mcp: mcpMatch ? (mcpMatch[1] as McpProfile) : undefined,
    sourceLine,
  };
}

// A call section that a page puts after ## Family errors or ## Related (project.verify at
// v2.0.0) moves back to the end of ## Calls, so it parses as a call and not as family errors.
function moveStrayCalls(lines: string[]): string[] {
  const callsIdx = lines.findIndex((l) => l.trim() === '## Calls');
  if (callsIdx < 0) return lines;
  const tailIdx = lines.findIndex((l, idx) => idx > callsIdx && /^##\s+(?:Family errors|Related)\s*$/.test(l.trim()));
  if (tailIdx < 0) return lines;
  const kept: string[] = [];
  const moved: string[] = [];
  let inFence = false;
  let inStray = false;
  for (let i = tailIdx; i < lines.length; i += 1) {
    const line = lines[i];
    if (line.trim().startsWith('```')) inFence = !inFence;
    if (!inFence && /^#{2,3}\s/.test(line)) inStray = /^###\s+[a-z0-9_]+\.[a-z0-9_]+\s*$/.test(line.trim());
    (inStray ? moved : kept).push(line);
  }
  if (moved.length === 0) return lines;
  return [...lines.slice(0, tailIdx), ...moved, '', ...kept];
}

function parseFamilyFile(
  content: string,
  file: string,
  familyId: string,
  shortDescription: string,
  source: SdkSource,
): { family: SdkFamily; headingCount: number; skipped: number } {
  const lines = moveStrayCalls(content.split(/\r?\n/));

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
  let inCallsFence = false;
  for (let i = callsH2Idx + 1; i < callsEndIdx; i += 1) {
    if (lines[i].trim().startsWith('```')) {
      inCallsFence = !inCallsFence;
      continue;
    }
    if (inCallsFence) continue;
    const hMatch = /^ {0,3}(#{1,6})(?:\s+(.*))?$/.exec(lines[i]);
    if (!hMatch) continue;
    if (hMatch[1] === '###') {
      callHeadingIndices.push(i);
    } else {
      throw parseError(file, i + 1, `unexpected heading "${lines[i].trim()}" inside ## Calls`);
    }
  }
  if (callHeadingIndices.length === 0) {
    throw parseError(file, callsH2Idx + 1, 'no ### family.call headings found under ## Calls');
  }

  const parsed = callHeadingIndices.map((startIdx, idx) => {
    const endIdx = idx + 1 < callHeadingIndices.length ? callHeadingIndices[idx + 1] : callsEndIdx;
    return parseCallSection(lines, startIdx, endIdx, familyId, file);
  });
  const calls = parsed.filter((c): c is SdkCall => c !== null);

  // Parse ## Family errors if present.
  const familyErrors: SdkRefusalRow[] = [];
  let familyErrorsNote: string | undefined;
  const famErrIdx = lines.findIndex((l, idx) => idx > callsH2Idx && l.trim() === '## Family errors');
  if (famErrIdx >= 0) {
    const nextH2 = lines.findIndex((l, idx) => idx > famErrIdx && /^##\s+/.test(l));
    const errEnd = nextH2 >= 0 ? nextH2 : lines.length;
    const noteLines: string[] = [];
    for (let i = famErrIdx + 1; i < errEnd; i += 1) {
      if (lines[i].trim().startsWith('|')) {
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

  const mcpProfiles = new Set(calls.flatMap((c) => (c.mcp ? [c.mcp] : [])));
  const mcpGroup: SdkFamily['mcpGroup'] =
    mcpProfiles.size === 1 ? [...mcpProfiles][0] : 'mixed';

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
    skipped: parsed.length - calls.length,
  };
}

function countRawCallHeadings(content: string): number {
  let count = 0;
  let inFence = false;
  for (const line of content.split(/\r?\n/)) {
    if (line.trim().startsWith('```')) {
      inFence = !inFence;
      continue;
    }
    if (!inFence && /^ {0,3}###\s+[a-z0-9_]+\.[a-z0-9_]+\s*$/.test(line)) {
      count += 1;
    }
  }
  return count;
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
    const { family, skipped } = parseFamilyFile(entry.content, entry.path, id, shortDescription, source);
    families.push(family);
    headingCounts.set(id, countRawCallHeadings(entry.content) - skipped);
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
