/**
 * Pure helpers for the scalar-search benchmark harness (SR-11).
 *
 * Node built-ins only, so `node --test` can exercise them without loading
 * the workspace packages.
 */
import { existsSync, realpathSync } from 'node:fs';
import { delimiter, join } from 'node:path';

/**
 * Returns the median of the numbers.
 * @param {number[]} xs
 * @returns {number} median of `xs`; NaN for an empty list.
 */
export function median(xs) {
  if (xs.length === 0) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/**
 * Parsed command line for `run.mjs`.
 * @typedef {object} BenchArgs
 * @property {number} reps Minimum timed reps per case (warmup is separate).
 * @property {'node' | 'bun'} engine Engine the caller asked for, or the
 *   runtime the process is already running on.
 * @property {boolean} [help] `--help` was passed.
 */

/**
 * Parse the harness arguments.
 *
 * Supported flags:
 *   --reps <n>    minimum timed reps per case (integer >= 2; default 5)
 *   --engine <e>  `node` or `bun`; anything else is an error
 *   --help        print usage
 *
 * @param {string[]} argv process.argv.slice(2)
 * @param {{ node?: boolean, bun?: boolean }} [runtime] which runtime the
 *   calling process is (defaults derived from process.versions in run.mjs).
 * @returns {BenchArgs}
 */
export function parseArgs(argv, runtime = {}) {
  void runtime;
  /** @type {BenchArgs} */
  const out = { reps: 5, engine: 'node' };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === '--reps') {
      const raw = argv[i + 1];
      if (raw === undefined) throw new Error('bench: --reps needs a number');
      const value = Number(raw);
      if (!Number.isInteger(value) || value < 2) {
        throw new Error(`bench: --reps must be an integer >= 2, got ${raw}`);
      }
      out.reps = value;
      i++;
    } else if (flag === '--engine') {
      const value = argv[i + 1];
      if (value !== 'node' && value !== 'bun') {
        throw new Error(`bench: --engine must be "node" or "bun", got ${value}`);
      }
      out.engine = value;
      i++;
    } else if (flag === '--help') {
      out.help = true;
    } else {
      throw new Error(`bench: unknown argument ${flag} (try --help)`);
    }
  }
  return out;
}

/**
 * The executable of a real Node.js, for a `--engine node` re-exec from Bun.
 *
 * `bun run <script>` (bunfig `[run] bun = true`) puts a `node` shim that is Bun
 * itself at the front of PATH, and `process.execPath` is then Bun, so under Bun
 * this takes `PERF_NODE` or the first `node` on PATH that is not Bun — the same
 * rule as `tools/benchmark/ab/util.mjs`.
 * @returns {string}
 */
export function nodeBinary() {
  if (process.env.PERF_NODE) return process.env.PERF_NODE;
  if (!process.versions.bun) return process.execPath;
  for (const dir of (process.env.PATH ?? '').split(delimiter)) {
    const candidate = join(dir, 'node');
    if (!existsSync(candidate)) continue;
    if (!/^bun/i.test(realpathSync(candidate).split('/').pop() ?? '')) return candidate;
  }
  throw new Error('scalar-search bench needs a real Node.js on PATH (or PERF_NODE=/path/to/node)');
}

/**
 * ABBA-interleaved medians of two thunks. Each sample is recorded in the lane of
 * the thunk that ran, not the call order within the round.
 *
 * @param {() => unknown | Promise<unknown>} a
 * @param {() => unknown | Promise<unknown>} b
 * @param {number} reps timed rounds (each round times both thunks once)
 * @param {(fn: () => unknown | Promise<unknown>) => Promise<number>} timeFn
 * @param {number} [warmup]
 * @returns {Promise<{ aMs: number, bMs: number }>}
 */
export async function measurePair(a, b, reps, timeFn, warmup = 5) {
  for (let w = 0; w < warmup; w++) {
    await timeFn(a);
    await timeFn(b);
  }
  const aMs = [];
  const bMs = [];
  for (let r = 0; r < reps; r++) {
    if (r % 2 === 0) {
      aMs.push(await timeFn(a));
      bMs.push(await timeFn(b));
    } else {
      bMs.push(await timeFn(b));
      aMs.push(await timeFn(a));
    }
  }
  return { aMs: median(aMs), bMs: median(bMs) };
}

/**
 * Planted coefficients for the `cos_quad_noisy` symbolic-regression benchmark
 * (`y = x0^2 + 2.5071 * cos(x3) - 0.3691` plus deterministic noise; issue #1644).
 */
export const COS_QUAD_NOISY_COEFFICIENTS = Object.freeze({
  cos: 2.5071,
  offset: -0.3691,
});

function mulberry32(seed) {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function nextStandardNormal(rand) {
  let u1 = rand();
  while (u1 <= 0) u1 = rand();
  const u2 = rand();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/**
 * Deterministic `cos_quad_noisy` dataset: `y = x0^2 + 2.5071*cos(x3) - 0.3691`
 * over five features `x0..x4` (three distractors `x1, x2, x4`) with optional
 * additive Gaussian noise.
 *
 * @param {{ rows?: number, seed?: number, noiseStd?: number, domain?: [number, number] }} [opts]
 * @returns {{
 *   name: 'cos_quad_noisy',
 *   variables: readonly ['x0', 'x1', 'x2', 'x3', 'x4'],
 *   columns: Float64Array[],
 *   clean: Float64Array,
 *   observed: Float64Array,
 *   coefficients: typeof COS_QUAD_NOISY_COEFFICIENTS,
 *   grammar: {
 *     variables: readonly ['x0', 'x1', 'x2', 'x3', 'x4'],
 *     binary: readonly ['+', '-', '*', '/'],
 *     unary: readonly ['exp', 'cos', 'sqrt'],
 *     literals: readonly [1],
 *     maxSize: number,
 *   },
 * }}
 */
export function cosQuadNoisyDataset(opts = {}) {
  const rows = opts.rows ?? 100;
  const seed = opts.seed ?? 0;
  const noiseStd = opts.noiseStd ?? 0.1;
  const [lo, hi] = opts.domain ?? [-3, 3];
  if (!Number.isInteger(rows) || rows < 1) {
    throw new RangeError(`cosQuadNoisyDataset: rows must be an integer >= 1, got ${rows}`);
  }
  if (!Number.isFinite(noiseStd) || noiseStd < 0) {
    throw new RangeError(`cosQuadNoisyDataset: noiseStd must be finite >= 0, got ${noiseStd}`);
  }
  const variables = /** @type {const} */ (['x0', 'x1', 'x2', 'x3', 'x4']);
  const rand = mulberry32(seed);
  const columns = variables.map(() => {
    const col = new Float64Array(rows);
    for (let i = 0; i < rows; i++) {
      col[i] = lo + (hi - lo) * rand();
    }
    return col;
  });
  const x0 = columns[0];
  const x3 = columns[3];
  const clean = new Float64Array(rows);
  const observed = new Float64Array(rows);
  for (let i = 0; i < rows; i++) {
    const y =
      x0[i] * x0[i] +
      COS_QUAD_NOISY_COEFFICIENTS.cos * Math.cos(x3[i]) +
      COS_QUAD_NOISY_COEFFICIENTS.offset;
    clean[i] = y;
    observed[i] = noiseStd === 0 ? y : y + noiseStd * nextStandardNormal(rand);
  }
  return {
    name: 'cos_quad_noisy',
    variables,
    columns,
    clean,
    observed,
    coefficients: COS_QUAD_NOISY_COEFFICIENTS,
    grammar: {
      variables,
      binary: /** @type {const} */ (['+', '-', '*', '/']),
      unary: /** @type {const} */ (['exp', 'cos', 'sqrt']),
      literals: /** @type {const} */ ([1]),
      maxSize: 20,
    },
  };
}
