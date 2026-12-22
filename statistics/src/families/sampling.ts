import { isDeterministic, mulberry32 as _makeMulberry32 } from '@danielsimonjr/mathts-core';
import { computePool } from '@danielsimonjr/mathts-parallel';
import { assertAllocSize } from '@danielsimonjr/mathts-matrix/internal';
import {
  type f64,
  DIST_WORKER_THRESHOLD,
  type SampleNOptions,
  type SampleWithRng,
  type Distribution,
} from './types.js';
import { _onlyKeys } from '@danielsimonjr/mathts-core/internal';

/**
 * The largest count that `sample(n)` accepts: 2**26 = 67,108,864 values, a 512 MiB
 * `Float64Array` and several seconds of synchronous draws. A larger count throws a
 * `RangeError` before any allocation. `sampleN(n, { seed })` is the route for a larger batch.
 */
const MAX_SAMPLE_COUNT = 2 ** 26;

/** Resolve a `SampleWithRng` (either a `Generator` or a `() => number` closure) into a uniform function. */
export function _resolveUniformRng(rng: SampleWithRng): () => number {
  if (typeof rng === 'function') {
    return rng;
  }
  if (
    typeof rng === 'object' &&
    rng !== null &&
    'bitGenerator' in rng &&
    typeof rng.bitGenerator === 'object' &&
    rng.bitGenerator !== null &&
    typeof rng.bitGenerator.nextDouble === 'function'
  ) {
    const bg = rng.bitGenerator;
    return () => bg.nextDouble();
  }
  throw new TypeError('sampleWith: rng must be a Generator or () => number function');
}

/**
 * Adds the count form to a distribution's `sample` and synchronous seeded `sampleWith`:
 * `sample()` returns one draw, `sample(n)` returns a `Float64Array` of `n` draws (`n = 0`
 * gives an empty array; `n` above {@link MAX_SAMPLE_COUNT} throws `RangeError`).
 * The batch form draws with `Math.random`, so it is not seeded; use `sampleWith(rng, n)`
 * for synchronous seeded draws or `sampleN(n, { seed })` for an async/worker batch.
 * A second argument to `sample` still throws, because it would otherwise be ignored.
 */
export function _withSampleCount(
  d: Omit<Distribution, 'sample' | 'sampleWith'> & { sample: () => f64 },
  drawBatch?: (count: number, rng: () => number) => Float64Array
): Distribution {
  const drawOne = d.sample;
  function sample(): f64;
  function sample(n: number): Float64Array;
  function sample(n?: number, extra?: unknown): f64 | Float64Array {
    if (extra !== undefined) {
      throw new TypeError('sample takes one count: use sampleN(n, { seed }) for a seeded batch');
    }
    if (n === undefined) return drawOne();
    if (!Number.isSafeInteger(n) || n < 0) {
      throw new RangeError(`sample: count must be a non-negative integer (got ${n})`);
    }
    if (n > MAX_SAMPLE_COUNT) {
      throw new RangeError(
        `sample: count ${n} is above the limit of 2**26 (${MAX_SAMPLE_COUNT}) values; use sampleN(n, { seed }) for a larger batch`
      );
    }
    const values = new Float64Array(n);
    for (let i = 0; i < n; i++) values[i] = drawOne();
    return values;
  }

  function sampleWith(rng: SampleWithRng): f64;
  function sampleWith(rng: SampleWithRng, n: number): Float64Array;
  function sampleWith(rng: SampleWithRng, n?: number): f64 | Float64Array {
    const uniform = _resolveUniformRng(rng);
    if (n === undefined) {
      if (drawBatch !== undefined) {
        return drawBatch(1, uniform)[0];
      }
      return d.quantile(uniform());
    }
    if (!Number.isSafeInteger(n) || n < 0) {
      throw new RangeError(`sampleWith: count must be a non-negative integer (got ${n})`);
    }
    if (n > MAX_SAMPLE_COUNT) {
      throw new RangeError(
        `sampleWith: count ${n} is above the limit of 2**26 (${MAX_SAMPLE_COUNT}) values`
      );
    }
    if (drawBatch !== undefined) {
      return drawBatch(n, uniform);
    }
    const values = new Float64Array(n);
    for (let i = 0; i < n; i++) values[i] = d.quantile(uniform());
    return values;
  }

  return { ...d, sample, sampleWith };
}

// ======================================================================// Batch Sampling Helpers (Slice 5.12)
// ======================================================================
/**
 * Fan out distribution sampling to workers or fall back to JS loop.
 *
 * @param distName  - Worker kernel name ('normal', 'gamma', etc.)
 * @param params    - Distribution parameters
 * @param n         - Number of samples
 * @param opts      - Optional seed and workerCount overrides
 * @param jsFallback - Synchronous JS generator for the below-threshold / no-kernel path
 */
export async function _sampleNDispatch(
  distName: string | null,
  params: number[],
  n: number,
  opts: SampleNOptions | undefined,
  jsFallback: (n: number, rng: () => number) => Float64Array
): Promise<Float64Array> {
  // The count is checked before any allocation or worker dispatch. The function is async, so a
  // bad count is a rejected Promise. A negative or fractional count made `new Float64Array`
  // throw an engine error, and a huge one allocated until the process ran out of memory.
  if (!Number.isSafeInteger(n) || n < 0) {
    throw new RangeError(`sampleN: count must be a non-negative integer (got ${n})`);
  }
  assertAllocSize('sampleN', [n]);
  // The function is async, so an unknown key rejects the returned promise.
  if (opts !== undefined && opts !== null) _onlyKeys('sampleN', opts, ['seed', 'workerCount']);
  const seed = opts?.seed !== undefined ? opts.seed >>> 0 : (Math.random() * 0xffffffff) >>> 0;

  if (
    !isDeterministic() &&
    distName !== null &&
    n >= DIST_WORKER_THRESHOLD &&
    computePool.isReady()
  ) {
    const K = opts?.workerCount !== undefined ? opts.workerCount : computePool.workerCount;
    const effectiveK = Math.max(1, Math.min(K, n));
    return computePool.distributionSampleFanOut(distName, params, n, seed, effectiveK);
  }

  // JS fallback (synchronous, wrapped in Promise for uniform API)
  const rng = _makeMulberry32(seed);
  return Promise.resolve(jsFallback(n, rng));
}

/** Inverse-transform continuous sampler using a distribution's quantile. */
export function _contSample(quantile: (p: f64) => f64, rng: () => number): f64 {
  return quantile(rng());
}
