/**
 * Merges lcov reports into one report.
 *
 * Each `bun test` batch writes its own lcov file. A source file can occur in more than one
 * batch. The merge sums the hit counts per file and per line (DA), per function (FNDA) and per
 * branch (BRDA). It then computes the totals (LF, LH, FNF, FNH, BRF, BRH) again from the
 * merged records.
 *
 * Bun writes FNF and FNH totals with no FN or FNDA records. A total does not tell which
 * functions a batch hit, so no correct merged FNH exists, and the merge drops these totals.
 * The coverage floor gate (`tools/test/check-coverage-floors.mjs`) reads only LF and LH, and
 * the Codecov line report reads DA.
 *
 * The merge keeps the order of the first occurrence of each file, function, line and branch,
 * so the result does not depend on the batch that finishes first.
 */

/**
 * @typedef {{
 *   lines: Map<number, number>,
 *   fnLine: Map<string, string>,
 *   fnHits: Map<string, number>,
 *   branches: Map<string, number | null>,
 * }} FileRecord
 */

/**
 * Makes a record with no lines, functions or branches.
 * @returns {FileRecord} the empty record
 */
function emptyRecord() {
  return {
    lines: new Map(),
    fnLine: new Map(),
    fnHits: new Map(),
    branches: new Map(),
  };
}

/**
 * Adds one lcov report to the merged records.
 * @param {Map<string, FileRecord>} files
 * @param {string} text
 */
function addReport(files, text) {
  /** @type {FileRecord | null} */
  let rec = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (line === '' || line.startsWith('TN:')) continue;
    if (line.startsWith('SF:')) {
      const path = line.slice(3);
      if (!files.has(path)) files.set(path, emptyRecord());
      rec = files.get(path) ?? null;
      continue;
    }
    if (line === 'end_of_record') {
      rec = null;
      continue;
    }
    if (rec === null) throw new Error(`lcov-merge: record outside an SF block: ${line}`);
    const colon = line.indexOf(':');
    const kind = line.slice(0, colon);
    const value = line.slice(colon + 1);
    if (kind === 'DA') {
      const [ln, hits] = value.split(',');
      const n = Number(ln);
      rec.lines.set(n, (rec.lines.get(n) ?? 0) + toCount(hits, line));
    } else if (kind === 'FN') {
      const comma = value.indexOf(',');
      const name = value.slice(comma + 1);
      if (!rec.fnLine.has(name)) rec.fnLine.set(name, value.slice(0, comma));
    } else if (kind === 'FNDA') {
      const comma = value.indexOf(',');
      const name = value.slice(comma + 1);
      rec.fnHits.set(name, (rec.fnHits.get(name) ?? 0) + toCount(value.slice(0, comma), line));
    } else if (kind === 'BRDA') {
      const parts = value.split(',');
      const key = parts.slice(0, 3).join(',');
      const taken = parts[3];
      const prev = rec.branches.get(key);
      // `-` means the block of the branch did not run. A count from another batch wins.
      // Vitest computes the count of an implicit `else` by subtraction, and V8 can report
      // counts that make the difference negative: the branch has no known hit.
      const add = taken === '-' ? null : toCount(taken.replace(/^-\d+$/, '0'), line);
      if (prev === undefined) rec.branches.set(key, add);
      else if (add !== null) rec.branches.set(key, (prev ?? 0) + add);
    } else if (!['LF', 'LH', 'FNF', 'FNH', 'BRF', 'BRH'].includes(kind)) {
      throw new Error(`lcov-merge: unknown record kind: ${line}`);
    }
  }
}

/**
 * Reads a count of an lcov record.
 * @param {string} s the count as text
 * @param {string} line the lcov line that holds the count, for the error message
 * @returns {number} the count
 * @throws {Error} when the text is not a finite number of 0 or more
 */
function toCount(s, line) {
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) throw new Error(`lcov-merge: bad count in: ${line}`);
  return n;
}

/**
 * Merges lcov report texts. Sums all hit counts and computes the totals again.
 * @param {string[]} texts
 * @returns {string}
 */
export function mergeLcov(texts) {
  /** @type {Map<string, FileRecord>} */
  const files = new Map();
  for (const text of texts) addReport(files, text);

  const out = [];
  for (const [path, rec] of files) {
    out.push('TN:', `SF:${path}`);
    for (const [name, ln] of rec.fnLine) out.push(`FN:${ln},${name}`);
    const fnNames = new Set([...rec.fnLine.keys(), ...rec.fnHits.keys()]);
    if (fnNames.size > 0) {
      for (const name of fnNames) out.push(`FNDA:${rec.fnHits.get(name) ?? 0},${name}`);
      out.push(`FNF:${fnNames.size}`);
      out.push(`FNH:${[...fnNames].filter((n) => (rec.fnHits.get(n) ?? 0) > 0).length}`);
    }
    for (const [ln, hits] of rec.lines) out.push(`DA:${ln},${hits}`);
    out.push(`LF:${rec.lines.size}`);
    out.push(`LH:${[...rec.lines.values()].filter((h) => h > 0).length}`);
    if (rec.branches.size > 0) {
      for (const [key, taken] of rec.branches) out.push(`BRDA:${key},${taken ?? '-'}`);
      out.push(`BRF:${rec.branches.size}`);
      out.push(`BRH:${[...rec.branches.values()].filter((t) => (t ?? 0) > 0).length}`);
    }
    out.push('end_of_record');
  }
  return out.length === 0 ? '' : `${out.join('\n')}\n`;
}
