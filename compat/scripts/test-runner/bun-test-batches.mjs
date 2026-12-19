/**
 * Batch plan for the compat `bun test` runner (`bun-test.mjs`).
 *
 * The runner puts the test files into batches (`bun-test-batches.mjs`) and starts one
 * `bun test` process per batch. `COMPAT_TEST_BATCHES` sets the number of batches;
 * `COMPAT_TEST_CONCURRENCY` caps how many batch processes run at once. Under `--coverage`,
 * Bun retains per-file isolated VM and coverage state until the process exits, so using
 * smaller batches (`DEFAULT_COVERAGE_BATCHES`) with bounded concurrency
 * (`DEFAULT_COVERAGE_CONCURRENCY`) keeps peak RSS within CI runner limits.
 *
 * The weights file `bun-test-weights.json` gives the relative run time of the slow test files.
 * A file that the weights file does not name has weight 1. The plan puts the heaviest file
 * first into the batch with the smallest load (longest processing time first). Ties go to the
 * file path in sort order and to the lowest batch index, so the plan is deterministic.
 */

/** Number of batches when `COMPAT_TEST_BATCHES` is not set for a normal run. */
export const DEFAULT_BATCHES = 3;
/** Number of batches when `COMPAT_TEST_BATCHES` is not set for a `--coverage` run. */
export const DEFAULT_COVERAGE_BATCHES = 3;
/** Max concurrent batch processes when `COMPAT_TEST_CONCURRENCY` is not set for a `--coverage` run. */
export const DEFAULT_COVERAGE_CONCURRENCY = 1;
/** Name of the environment variable that sets the number of batches. */
export const BATCHES_ENV = 'COMPAT_TEST_BATCHES';
/** Name of the environment variable that caps concurrent batch processes. */
export const CONCURRENCY_ENV = 'COMPAT_TEST_CONCURRENCY';
/**
 * Name of the environment variable that selects one coverage shard, as `<index>/<total>`
 * (1-based). CI runs each shard on its own runner and merges the reports, so the compat
 * coverage wall time is that of the slowest shard instead of the sum of all batches.
 */
export const SHARD_ENV = 'COMPAT_TEST_SHARD';
/** Largest accepted batch count. */
export const MAX_BATCHES = 64;

/**
 * Reads the batch count from the value of `COMPAT_TEST_BATCHES`.
 * @param {string | undefined} raw
 * @param {number} [defaultCount]
 * @returns {number}
 */
export function parseBatchCount(raw, defaultCount = DEFAULT_BATCHES) {
  if (raw === undefined || raw.trim() === '') return defaultCount;
  const text = raw.trim();
  if (!/^[1-9]\d*$/.test(text) || Number(text) > MAX_BATCHES) {
    throw new Error(
      `${BATCHES_ENV} must be an integer from 1 to ${MAX_BATCHES}, got ${JSON.stringify(raw)}`
    );
  }
  return Number(text);
}

/**
 * Reads the concurrency limit from `COMPAT_TEST_CONCURRENCY`.
 * @param {string | undefined} raw
 * @param {number} defaultConcurrency
 * @returns {number}
 */
export function parseConcurrency(raw, defaultConcurrency) {
  if (raw === undefined || raw.trim() === '') return defaultConcurrency;
  const text = raw.trim();
  if (!/^[1-9]\d*$/.test(text) || Number(text) > MAX_BATCHES) {
    throw new Error(
      `${CONCURRENCY_ENV} must be an integer from 1 to ${MAX_BATCHES}, got ${JSON.stringify(raw)}`
    );
  }
  return Number(text);
}

/**
 * Runs async work over `items` with at most `concurrency` in flight, preserving input order.
 * @template T, R
 * @param {T[]} items
 * @param {number} concurrency
 * @param {(item: T, index: number) => Promise<R>} worker
 * @returns {Promise<R[]>}
 */
export async function runWithConcurrency(items, concurrency, worker) {
  const results = new Array(items.length);
  const limit = Math.max(1, Math.min(concurrency, items.length));
  let next = 0;
  async function runWorker() {
    while (next < items.length) {
      const idx = next++;
      results[idx] = await worker(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: limit }, () => runWorker()));
  return results;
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

/**
 * Reads `COMPAT_TEST_SHARD`.
 * @param {string | undefined} raw
 * @returns {{ index: number, total: number } | null} null when unset or empty
 */
export function parseShard(raw) {
  if (raw === undefined || raw.trim() === '') return null;
  const m = /^([1-9]\d*)\/([1-9]\d*)$/.exec(raw.trim());
  const index = m ? Number(m[1]) : NaN;
  const total = m ? Number(m[2]) : NaN;
  if (!m || index > total || total > MAX_BATCHES) {
    throw new Error(
      `${SHARD_ENV} must be <index>/<total> with 1 <= index <= total <= ${MAX_BATCHES}, got ${JSON.stringify(raw)}`
    );
  }
  return { index, total };
}

/**
 * Picks the batch indices of one shard: batch i belongs to shard (i mod total) + 1, so the
 * shards partition the batches and neighbouring batches (similar cost) go to different shards.
 * @param {number} batchCount
 * @param {{ index: number, total: number } | null} shard
 * @returns {number[]}
 */
export function shardBatchIndices(batchCount, shard) {
  const all = Array.from({ length: batchCount }, (_, i) => i);
  if (shard === null) return all;
  return all.filter((i) => (i % shard.total) + 1 === shard.index);
}
