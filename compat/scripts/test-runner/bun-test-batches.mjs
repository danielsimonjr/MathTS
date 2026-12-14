/**
 * Batch plan for the compat `bun test` runner (`bun-test.mjs`).
 *
 * The runner starts one `bun test` process per batch, and the processes run at the same
 * time. `COMPAT_TEST_BATCHES` sets the number of batches. `DEFAULT_BATCHES` is the value when
 * the variable is not set. A value of 1 gives one process for all files.
 *
 * The weights file `bun-test-weights.json` gives the relative run time of the slow test files.
 * A file that the weights file does not name has weight 1. The plan puts the heaviest file
 * first into the batch with the smallest load (longest processing time first). Ties go to the
 * file path in sort order and to the lowest batch index, so the plan is deterministic.
 */

/** Number of batches when `COMPAT_TEST_BATCHES` is not set. */
export const DEFAULT_BATCHES = 3;
/** Name of the environment variable that sets the number of batches. */
export const BATCHES_ENV = 'COMPAT_TEST_BATCHES';
/** Largest accepted batch count. */
export const MAX_BATCHES = 64;

/**
 * Reads the batch count from the value of `COMPAT_TEST_BATCHES`.
 * @param {string | undefined} raw
 * @returns {number}
 */
export function parseBatchCount(raw) {
  if (raw === undefined || raw.trim() === '') return DEFAULT_BATCHES;
  const text = raw.trim();
  if (!/^[1-9]\d*$/.test(text) || Number(text) > MAX_BATCHES) {
    throw new Error(
      `${BATCHES_ENV} must be an integer from 1 to ${MAX_BATCHES}, got ${JSON.stringify(raw)}`
    );
  }
  return Number(text);
}

/** @param {string} p */
const toPosix = (p) => p.replaceAll('\\', '/');

/**
 * Puts the test files into at most `count` batches with balanced weight.
 * @param {string[]} files paths relative to the package root
 * @param {number} count
 * @param {Record<string, unknown>} weights relative run time per POSIX path
 * @returns {string[][]} the non-empty batches; each batch is sorted
 */
export function assignBatches(files, count, weights) {
  for (const [path, w] of Object.entries(weights)) {
    if (typeof w !== 'number' || !Number.isFinite(w) || w <= 0) {
      throw new Error(`bun-test weights: weight of ${path} must be a positive number`);
    }
  }
  /** @param {string} f */
  const weightOf = (f) => /** @type {number | undefined} */ (weights[f]) ?? 1;
  const items = files.map(toPosix).sort();
  const order = [...items].sort((x, y) => weightOf(y) - weightOf(x) || (x < y ? -1 : 1));
  const batches = Array.from({ length: count }, () => ({
    load: 0,
    files: /** @type {string[]} */ ([]),
  }));
  for (const f of order) {
    let best = batches[0];
    for (const b of batches) if (b.load < best.load) best = b;
    best.files.push(f);
    best.load += weightOf(f);
  }
  return batches.filter((b) => b.files.length > 0).map((b) => b.files.sort());
}

/**
 * @typedef {{ pass: number, skip: number, todo: number, fail: number, tests: number, files: number }} BunSummary
 */

/**
 * Reads the summary block that `bun test` prints at the end of a run.
 * @param {string} text the output of one `bun test` process
 * @returns {BunSummary | null} null when the output has no `Ran N tests across M files` line
 */
export function parseBunSummary(text) {
  // eslint-disable-next-line no-control-regex -- strips ANSI colour escapes from captured output
  const plain = text.replace(/\x1b\[[0-9;]*m/g, '');
  const ran = plain.match(/^\s*Ran (\d+) tests? across (\d+) files?\b/m);
  if (!ran) return null;
  /** @param {string} kind */
  const count = (kind) => {
    const m = plain.match(new RegExp(`^\\s*(\\d+) ${kind}\\s*$`, 'm'));
    return m ? Number(m[1]) : 0;
  };
  return {
    pass: count('pass'),
    skip: count('skip'),
    todo: count('todo'),
    fail: count('fail'),
    tests: Number(ran[1]),
    files: Number(ran[2]),
  };
}

/**
 * Gives one line with the summed counts of all batches. The line does not have the form of a
 * `bun test` summary line, so `tools/test/check-skip-budget.mjs` does not count it again.
 * @param {BunSummary[]} summaries
 */
export function combineSummaries(summaries) {
  /** @param {keyof BunSummary} k */
  const sum = (k) => summaries.reduce((s, x) => s + x[k], 0);
  return (
    `compat bun test, all batches: ${sum('tests')} tests across ${sum('files')} files: ` +
    `${sum('pass')} pass, ${sum('skip')} skip, ${sum('todo')} todo, ${sum('fail')} fail`
  );
}
