/**
 * Mathcad hypergeometric functions `dhypergeom`, `phypergeom`, `qhypergeom` and `rhypergeom`
 * (#1712).
 *
 * Mathcad (and R) give the population as `a` successes and `b` failures, and then the sample
 * size `n`. `hypergeometricDist(M, K, N)` has the population size, the number of successes and
 * the sample size, so the law of these functions is `hypergeometricDist(a + b, a, n)`.
 *
 * @packageDocumentation
 */
import { _onlyKeys } from '@danielsimonjr/mathts-core/internal';
import { createSeededRng } from '@danielsimonjr/mathts-core';
import { hypergeometricDist } from '../families/counting.js';
import type { Distribution } from '../families/types.js';

/** Options of {@link rhypergeom}. */
export interface HypergeometricSampleOptions {
  /** Seed for a reproducible sample. Without it the sample is not reproducible. */
  seed?: number | string;
}

function count(fn: string, name: string, v: unknown): number {
  if (typeof v !== 'number') throw new TypeError(`${fn}: ${name} must be a number`);
  if (!Number.isInteger(v) || v < 0) {
    throw new RangeError(`${fn}: ${name} must be a non-negative integer (got ${v})`);
  }
  return v;
}

/** The law, or `undefined` when a parameter is NaN: the density and the quantile are then NaN. */
function lawOrNaN(fn: string, a: number, b: number, n: number): Distribution | undefined {
  return [a, b, n].some(Number.isNaN) ? undefined : law(fn, a, b, n);
}

function law(fn: string, a: number, b: number, n: number): Distribution {
  const successes = count(fn, 'a', a);
  const total = successes + count(fn, 'b', b);
  if (count(fn, 'n', n) > total) {
    throw new RangeError(`${fn}: the sample size n must not be above a + b = ${total}`);
  }
  return hypergeometricDist(total, successes, n);
}

function mapNumbers(
  fn: string,
  name: string,
  x: number | readonly number[],
  f: (v: number) => number
): number | number[] {
  const one = (v: unknown): number => {
    if (typeof v !== 'number') throw new TypeError(`${fn}: ${name} must be a number or an array`);
    return f(v);
  };
  return Array.isArray(x) ? x.map(one) : one(x);
}

/**
 * Mathcad `dhypergeom(m, a, b, n)`: the probability of `m` successes in a sample of `n` items
 * drawn without replacement from `a` successes and `b` failures.
 *
 * @param m - Number of successes, or an array of them
 * @param a - Successes in the population
 * @param b - Failures in the population
 * @param n - Sample size (at most `a + b`)
 * @returns The probability (0 for an `m` outside the support, NaN for a NaN argument)
 *
 * @example dhypergeom(3, 7, 13, 12) // 0.19865841073271417
 */
export function dhypergeom(m: number, a: number, b: number, n: number): number;
export function dhypergeom(m: readonly number[], a: number, b: number, n: number): number[];
export function dhypergeom(
  m: number | readonly number[],
  a: number,
  b: number,
  n: number
): number | number[] {
  const dist = lawOrNaN('dhypergeom', a, b, n);
  return mapNumbers('dhypergeom', 'm', m, (v) => dist?.pdf(v) ?? Number.NaN);
}

/**
 * Mathcad `phypergeom(m, a, b, n)`: the probability of at most `m` successes in a sample of `n`
 * items drawn without replacement from `a` successes and `b` failures.
 *
 * @param m - Number of successes, or an array of them
 * @param a - Successes in the population
 * @param b - Failures in the population
 * @param n - Sample size (at most `a + b`)
 * @returns The cumulative probability
 */
export function phypergeom(m: number, a: number, b: number, n: number): number;
export function phypergeom(m: readonly number[], a: number, b: number, n: number): number[];
export function phypergeom(
  m: number | readonly number[],
  a: number,
  b: number,
  n: number
): number | number[] {
  const dist = lawOrNaN('phypergeom', a, b, n);
  return mapNumbers('phypergeom', 'm', m, (v) => dist?.cdf(v) ?? Number.NaN);
}

/**
 * Mathcad `qhypergeom(p, a, b, n)`: the smallest number of successes `m` with
 * `phypergeom(m, a, b, n) >= p`.
 *
 * @param p - Probability in [0, 1], or an array of them
 * @param a - Successes in the population
 * @param b - Failures in the population
 * @param n - Sample size (at most `a + b`)
 * @returns The quantile
 * @throws RangeError when a probability is outside [0, 1]
 */
export function qhypergeom(p: number, a: number, b: number, n: number): number;
export function qhypergeom(p: readonly number[], a: number, b: number, n: number): number[];
export function qhypergeom(
  p: number | readonly number[],
  a: number,
  b: number,
  n: number
): number | number[] {
  const dist = lawOrNaN('qhypergeom', a, b, n);
  return mapNumbers('qhypergeom', 'p', p, (v) => {
    if (v < 0 || v > 1) throw new RangeError(`qhypergeom: p must be in [0, 1] (got ${v})`);
    return Number.isNaN(v) || !dist ? Number.NaN : dist.quantile(v);
  });
}

/**
 * Mathcad `rhypergeom(m, a, b, n)`: `m` independent random numbers of the hypergeometric law
 * with `a` successes, `b` failures and the sample size `n`.
 *
 * @param m - Number of random numbers
 * @param a - Successes in the population
 * @param b - Failures in the population
 * @param n - Sample size (at most `a + b`)
 * @param options - `seed` for a reproducible sample
 * @returns `m` integers
 */
export function rhypergeom(
  m: number,
  a: number,
  b: number,
  n: number,
  options: HypergeometricSampleOptions = {}
): number[] {
  const { pdf, support } = law('rhypergeom', a, b, n);
  const size = count('rhypergeom', 'm', m);
  if (size > 2 ** 26) throw new RangeError('rhypergeom: m must not be above 67108864');
  if (options === null || typeof options !== 'object') {
    throw new TypeError('rhypergeom: options must be an object');
  }
  _onlyKeys('rhypergeom', options, ['seed']);
  const rng = createSeededRng(options.seed ?? Math.floor(Math.random() * 2 ** 32));
  // Inversion on the cumulative table: one pass over the support, then a binary search per draw.
  const [first, last] = support();
  const cumulative: number[] = [];
  let sum = 0;
  for (let k = first; k <= last; k++) cumulative.push((sum += pdf(k)));
  return Array.from({ length: size }, () => {
    const u = rng.next() * sum;
    let lo = 0;
    let hi = cumulative.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cumulative[mid] > u) hi = mid;
      else lo = mid + 1;
    }
    return first + lo;
  });
}
