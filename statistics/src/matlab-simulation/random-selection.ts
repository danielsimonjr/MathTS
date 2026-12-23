import { assertOptions } from '../families/parametric-families/data-families.js';
import { type StreamOptions, streamOf } from '../matlab-procedures/random-stream.js';

/** Options of {@link randsample}. */
export interface RandsampleOptions extends StreamOptions {
  /** Whether an item can be drawn more than once (default `false`). */
  replacement?: boolean;
  /** Non-negative weight of each item; needs `replacement: true`, as in MATLAB. */
  weights?: ArrayLike<number>;
}

/**
 * Random sample of a population (MATLAB `randsample`).
 *
 * @param population - Items, or an integer `n` for `1, 2, ..., n`
 * @param k - Number of draws
 * @param options - `replacement`, `weights`, and `seed` or `stream`
 * @returns `k` items in random order
 *
 * @example
 * ```ts
 * randsample(10, 3, { seed: 1 }); // three different integers from 1 to 10
 * randsample(['a', 'b'], 5, { replacement: true, weights: [1, 9], seed: 1 }); // mostly 'b'
 * ```
 */
export function randsample(population: number, k: number, options?: RandsampleOptions): number[];
export function randsample<T>(
  population: ArrayLike<T>,
  k: number,
  options?: RandsampleOptions
): T[];
export function randsample<T>(
  population: number | ArrayLike<T>,
  k: number,
  options: RandsampleOptions = {}
): (number | T)[] {
  const fn = 'randsample';
  assertOptions(fn, options, ['replacement', 'weights', 'seed', 'stream']);
  let n: number;
  let item: (i: number) => number | T;
  if (typeof population === 'number') {
    if (!Number.isSafeInteger(population) || population < 0) {
      throw new RangeError(`${fn}: n must be a non-negative integer`);
    }
    n = population;
    item = (i) => i + 1;
  } else {
    if (typeof population !== 'object' || population === null || !('length' in population)) {
      throw new TypeError(`${fn}: the population must be an integer or an array`);
    }
    n = population.length;
    item = (i) => population[i];
  }
  if (typeof k !== 'number') throw new TypeError(`${fn}: k must be a number`);
  if (!Number.isInteger(k) || k < 0) {
    throw new RangeError(`${fn}: k must be a non-negative integer`);
  }
  const { replacement = false, weights } = options;
  if (typeof replacement !== 'boolean') {
    throw new TypeError(`${fn}: replacement must be a boolean`);
  }
  const generator = streamOf(fn, options);
  const integerBelow = (m: number): number => Math.min(m - 1, Math.floor(generator.random() * m));

  if (weights !== undefined) {
    if (!replacement) {
      throw new RangeError(`${fn}: weights need replacement: true`);
    }
    const w = Array.from(weights);
    if (w.length !== n) throw new RangeError(`${fn}: weights must have one entry for each item`);
    let total = 0;
    const cumulative = w.map((v) => {
      if (typeof v !== 'number') throw new TypeError(`${fn}: weights must hold numbers`);
      if (!(v >= 0) || v === Infinity) {
        throw new RangeError(`${fn}: weights must be finite and not negative`);
      }
      return (total += v);
    });
    if (!(total > 0)) throw new RangeError(`${fn}: the weights must have a positive sum`);
    return Array.from({ length: k }, () => {
      const target = generator.random() * total;
      // First index whose cumulative weight is above the target, so a zero weight is never drawn.
      let lo = 0;
      let hi = n - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (cumulative[mid] > target) hi = mid;
        else lo = mid + 1;
      }
      return item(lo);
    });
  }
  if (replacement) {
    if (n === 0 && k > 0) throw new RangeError(`${fn}: the population is empty`);
    return Array.from({ length: k }, () => item(integerBelow(n)));
  }
  if (k > n) throw new RangeError(`${fn}: k must be at most ${n} without replacement`);
  // Partial Fisher-Yates shuffle that stores only the moved entries.
  const moved = new Map<number, number>();
  return Array.from({ length: k }, (_, i) => {
    const j = i + integerBelow(n - i);
    const chosen = moved.get(j) ?? j;
    moved.set(j, moved.get(i) ?? i);
    return item(chosen);
  });
}
