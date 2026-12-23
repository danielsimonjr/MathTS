/**
 * Alternating, hyper- and multiple harmonic numbers, alternating factorials and Fibonorials.
 *
 * @packageDocumentation
 */

import { assertLoopOrder } from '../shared/limits.js';

const MAX_EXACT = 5000;

function index(n: number | bigint, caller: string): number {
  if (typeof n !== 'number' && typeof n !== 'bigint') {
    throw new TypeError(`${caller}: n must be a number or a bigint`);
  }
  const v = Number(n);
  if (!Number.isInteger(v) || v < 0) {
    throw new RangeError(`${caller}: n must be a non-negative integer, got ${n}`);
  }
  return v;
}

/**
 * The alternating factorial `n! - (n-1)! + (n-2)! - ... 1!` (Wolfram `AlternatingFactorial`).
 *
 * @param n - Non-negative integer; a bigint gives the exact bigint
 *
 * @example
 * AlternatingFactorial(5); // => 101
 */
export function AlternatingFactorial(n: number): number;
export function AlternatingFactorial(n: bigint): bigint;
export function AlternatingFactorial(n: number | bigint): number | bigint {
  const v = index(n, 'AlternatingFactorial');
  if (typeof n === 'number' && v > 171) return Infinity;
  if (v > MAX_EXACT) throw new RangeError(`AlternatingFactorial: n must be at most ${MAX_EXACT}`);
  let factorial = 1n;
  let sum = 0n;
  for (let k = 1; k <= v; k++) {
    factorial *= BigInt(k);
    sum = factorial - sum;
  }
  return typeof n === 'bigint' ? sum : Number(sum);
}

/**
 * The product of the first n Fibonacci numbers (Wolfram `Fibonorial`).
 *
 * @param n - Non-negative integer; a bigint gives the exact bigint
 *
 * @example
 * Fibonorial(6); // => 240
 */
export function Fibonorial(n: number): number;
export function Fibonorial(n: bigint): bigint;
export function Fibonorial(n: number | bigint): number | bigint {
  const v = index(n, 'Fibonorial');
  if (typeof n === 'number' && v > 60) return Infinity;
  if (v > MAX_EXACT) throw new RangeError(`Fibonorial: n must be at most ${MAX_EXACT}`);
  let [a, b] = [0n, 1n];
  let product = 1n;
  for (let k = 1; k <= v; k++) {
    [a, b] = [b, a + b];
    product *= a;
  }
  return typeof n === 'bigint' ? product : Number(product);
}

/** Sum with the correction of Neumaier. */
function accurateSum(count: number, term: (k: number) => number): number {
  let sum = 0;
  let lost = 0;
  // The small terms come first.
  for (let k = count; k >= 1; k--) {
    const x = term(k);
    const next = sum + x;
    lost += Math.abs(sum) >= Math.abs(x) ? sum - next + x : x - next + sum;
    sum = next;
  }
  return sum + lost;
}

const realOrder = (r: number, caller: string): void => {
  if (typeof r !== 'number' || !Number.isFinite(r)) {
    throw new TypeError(`${caller}: the order must be a finite number`);
  }
};

/**
 * The alternating harmonic number `1 - 1/2^r + 1/3^r - ... (+/-) 1/n^r` (Wolfram
 * `AlternatingHarmonicNumber`).
 *
 * @param n - Non-negative integer, or Infinity for `r = 1`
 * @param r - Order (default 1)
 *
 * @example
 * AlternatingHarmonicNumber(4); // => 0.583333333333333 (7/12)
 */
export function AlternatingHarmonicNumber(n: number, r = 1): number {
  const caller = 'AlternatingHarmonicNumber';
  realOrder(r, caller);
  if (n === Infinity && r === 1) return Math.LN2;
  const v = index(n, caller);
  assertLoopOrder(caller, 'n', v, 100_000_000);
  return accurateSum(v, (k) => (k % 2 === 1 ? 1 : -1) / k ** r);
}

/**
 * The hyperharmonic number of order r (Wolfram `HyperHarmonicNumber`): order 1 is the harmonic
 * number, and order r is the sum of the first n numbers of order r - 1.
 *
 * @param n - Non-negative integer
 * @param r - Non-negative integer; order 0 is `1/n`
 *
 * @example
 * HyperHarmonicNumber(4, 2); // => 6.416666666666667 (77/12)
 */
export function HyperHarmonicNumber(n: number, r = 1): number {
  const caller = 'HyperHarmonicNumber';
  const v = index(n, caller);
  const order = index(r, caller);
  if (v === 0) return 0;
  if (order === 0) return 1 / v;
  // binomial(n + r - 1, r - 1)*(H(n + r - 1) - H(r - 1))
  assertLoopOrder(caller, 'n', v, 100_000_000);
  let binomial = 1;
  const small = Math.min(order - 1, v);
  for (let k = 1; k <= small; k++) binomial = (binomial * (v + order - 1 - small + k)) / k;
  return binomial * accurateSum(v, (k) => 1 / (order - 1 + k));
}

/**
 * The multiple harmonic number `sum 1/(k1^s1*k2^s2*...)` over `n >= k1 > k2 > ... >= 1` (Wolfram
 * `MultipleHarmonicNumber`).
 *
 * @param n - Non-negative integer
 * @param s - The exponents
 * @returns The sum; 1 for an empty list of exponents
 *
 * @example
 * MultipleHarmonicNumber(3, [1, 1]); // => 1 (1/2 + 1/3 + 1/6)
 */
export function MultipleHarmonicNumber(n: number, s: readonly number[]): number {
  const caller = 'MultipleHarmonicNumber';
  const v = index(n, caller);
  if (!Array.isArray(s)) throw new TypeError(`${caller}: the exponents must be a list`);
  s.forEach((r) => realOrder(r as number, caller));
  assertLoopOrder(caller, 'n*depth', v * s.length, 100_000_000);
  // inner[k]: the sum over the last exponents with all indices at most k.
  let inner = new Float64Array(v + 1).fill(1);
  for (let j = s.length - 1; j >= 0; j--) {
    const next = new Float64Array(v + 1);
    let lost = 0;
    for (let k = 1; k <= v; k++) {
      const x = inner[k - 1] / k ** s[j] - lost;
      const sum = next[k - 1] + x;
      lost = sum - next[k - 1] - x;
      next[k] = sum;
    }
    inner = next;
  }
  return inner[v];
}
