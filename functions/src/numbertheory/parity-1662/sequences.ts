/**
 * Number-theoretic sequences, partitions, sum-of-squares counts, Mersenne primes,
 * perfect & polygonal numbers, automatic sequences, cellular automata, shift-register
 * sequences, and Riemann's prime-counting function `R(x)`.
 *
 * Covers Issue #1662 rows: `PartitionsQ`, `SquaresR`, `MersennePrimeExponent`,
 * `MersennePrimeExponentQ`, `PerfectNumber`, `PolygonalNumber`, `ThueMorse`,
 * `RudinShapiro`, `CellularAutomaton`, `ShiftRegisterSequence`, and `RiemannR`.
 *
 * @packageDocumentation
 */

import { divisorsBigInt, isPrimeExact } from '../../combinatorics/integers.js';
import { assertAllocSize, assertLoopOrder } from '../../shared/limits.js';
import { integerSqrt } from '../arithmetic-functions.js';

/** Maximum `n` for {@link partitionsQ} (exact pentagonal DP in O(n^1.5)). */
const PARTITIONS_Q_MAX_N = 100_000;
/** Maximum `n` for power-series {@link squaresR} when `d` is not handled by a closed-form Jacobi formula. */
const SQUARES_R_SERIES_MAX_N = 20_000;
/** Maximum exponent tested live by the Lucas-Lehmer primality test in {@link mersennePrimeExponentQ}. */
const LUCAS_LEHMER_MAX_P = 20_000;
/** Maximum index `n` for materializing `2^(p-1)*(2^p - 1)` in {@link perfectNumber} (p_25 = 21701). */
const PERFECT_NUMBER_MAX_INDEX = 25;

/** All 52 known Mersenne prime exponents (OEIS A000043, up to M52 = 2^136279841 - 1). */
const MERSENNE_EXPONENTS: readonly number[] = [
  2, 3, 5, 7, 13, 17, 19, 31, 61, 89, 107, 127, 521, 607, 1279, 2203, 2281, 3217, 4253, 4423, 9689,
  9941, 11213, 19937, 21701, 23209, 44497, 86243, 110503, 132049, 216091, 756839, 859433, 1257787,
  1398269, 2976221, 3021377, 6972593, 13466917, 20996011, 24036583, 25964951, 30402457, 32582657,
  37156667, 42643801, 43112609, 57885161, 74207281, 77232917, 82589933, 136279841,
];

const MERSENNE_EXPONENT_SET: ReadonlySet<number> = new Set(MERSENNE_EXPONENTS);

/** Exact IEEE-754 double values of `zeta(k)` for `k = 2..54` (for `k >= 54`, `zeta(k) === 1.0`). */
const ZETA_INT: readonly number[] = [
  1.6449340668482264, // zeta(2)
  1.2020569031595942, // zeta(3)
  1.0823232337111381, // zeta(4)
  1.03692775514337, // zeta(5)
  1.0173430619844492, // zeta(6)
  1.008349277381923, // zeta(7)
  1.0040773561979444, // zeta(8)
  1.0020083928260821, // zeta(9)
  1.000994575127818, // zeta(10)
  1.0004941886041194, // zeta(11)
  1.000246086553308, // zeta(12)
  1.0001227133475785, // zeta(13)
  1.0000612481350588, // zeta(14)
  1.000030588236307, // zeta(15)
  1.0000152822594086, // zeta(16)
  1.0000076371976379, // zeta(17)
  1.000003817293265, // zeta(18)
  1.0000019082127165, // zeta(19)
  1.0000009539620338, // zeta(20)
  1.0000004769329869, // zeta(21)
  1.0000002384505027, // zeta(22)
  1.000000119219926, // zeta(23)
  1.000000059608189, // zeta(24)
  1.0000000298035034, // zeta(25)
  1.0000000149015549, // zeta(26)
  1.0000000074507118, // zeta(27)
  1.000000003725334, // zeta(28)
  1.0000000018626598, // zeta(29)
  1.0000000009313275, // zeta(30)
  1.0000000004656628, // zeta(31)
  1.000000000232831, // zeta(32)
  1.0000000001164155, // zeta(33)
  1.0000000000582077, // zeta(34)
  1.0000000000291038, // zeta(35)
  1.000000000014552, // zeta(36)
  1.000000000007276, // zeta(37)
  1.000000000003638, // zeta(38)
  1.000000000001819, // zeta(39)
  1.0000000000009095, // zeta(40)
  1.0000000000004547, // zeta(41)
  1.0000000000002274, // zeta(42)
  1.0000000000001137, // zeta(43)
  1.0000000000000568, // zeta(44)
  1.0000000000000284, // zeta(45)
  1.0000000000000142, // zeta(46)
  1.000000000000007, // zeta(47)
  1.0000000000000036, // zeta(48)
  1.0000000000000018, // zeta(49)
  1.0000000000000009, // zeta(50)
  1.0000000000000004, // zeta(51)
  1.0000000000000002, // zeta(52)
  1.0000000000000002, // zeta(53)
  1.0, // zeta(54)
];

/** Primitive polynomial feedback tap positions over GF(2) for degrees `n = 1..32`. */
const GF2_PRIMITIVE_TAPS: Readonly<Record<number, readonly number[]>> = {
  1: [1],
  2: [1, 2],
  3: [1, 3],
  4: [1, 4],
  5: [2, 5],
  6: [1, 6],
  7: [1, 7],
  8: [2, 3, 4, 8],
  9: [4, 9],
  10: [3, 10],
  11: [2, 11],
  12: [1, 4, 6, 12],
  13: [1, 3, 4, 13],
  14: [1, 6, 10, 14],
  15: [1, 15],
  16: [1, 3, 12, 16],
  17: [3, 17],
  18: [7, 18],
  19: [1, 2, 5, 19],
  20: [3, 20],
  21: [2, 21],
  22: [1, 22],
  23: [5, 23],
  24: [1, 2, 7, 24],
  25: [3, 25],
  26: [1, 2, 6, 26],
  27: [1, 2, 5, 27],
  28: [3, 28],
  29: [2, 29],
  30: [1, 2, 23, 30],
  31: [3, 31],
  32: [1, 2, 22, 32],
};

/** General cellular automaton rule descriptor for {@link cellularAutomaton}. */
export interface CellularAutomatonRuleSpec {
  /** Integer rule code (Wolfram numbering). */
  readonly ruleNumber: number | bigint;
  /** Number of cell colors/states `k >= 2` (default `2`). */
  readonly k?: number;
  /** Neighborhood radius `r >= 1` (neighborhood width is `2*r + 1`, default `1`). */
  readonly r?: number;
  /** When `true`, rule is totalistic (indexed by neighborhood sum `0..k*(2r+1)-1`). */
  readonly totalistic?: boolean;
}

/** Initial state with uniform background for open-boundary {@link cellularAutomaton} evolution. */
export interface CellularAutomatonBackgroundInit {
  /** Initial finite active cells. */
  readonly list: readonly number[];
  /** Uniform background state outside `list`. */
  readonly background: number;
}

/** Rule accepted by {@link cellularAutomaton}. */
export type CellularAutomatonRule =
  number | CellularAutomatonRuleSpec | ((neighborhood: readonly number[]) => number);

/** LFSR specification accepted by {@link shiftRegisterSequence}. */
export interface ShiftRegisterSpec {
  /** Register length `n >= 1`. */
  readonly n: number;
  /** 1-indexed feedback tap positions in `1..n` (`a[k+n] = sum_{t in taps} a[k+n-t] mod k`). */
  readonly taps: readonly number[];
  /** Modulus `k >= 2` (default `2` for binary LFSR). */
  readonly mod?: number;
}

function assertNonNegInt(value: unknown, fnName: string, paramName: string): bigint {
  if (typeof value === 'bigint') {
    if (value < 0n) throw new RangeError(`${fnName}: ${paramName} must be non-negative`);
    return value;
  }
  if (typeof value === 'number') {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(`${fnName}: ${paramName} must be a non-negative integer`);
    }
    return BigInt(value);
  }
  throw new TypeError(`${fnName}: ${paramName} must be a number or bigint`);
}

function assertInt(value: unknown, fnName: string, paramName: string): bigint {
  if (typeof value === 'bigint') return value;
  if (typeof value === 'number') {
    if (!Number.isSafeInteger(value)) {
      throw new RangeError(`${fnName}: ${paramName} must be a safe integer`);
    }
    return BigInt(value);
  }
  throw new TypeError(`${fnName}: ${paramName} must be a number or bigint`);
}

// =============================================================================
// PartitionsQ (Row 23)
// =============================================================================

/** Exact `q(n)` via Euler's pentagonal recurrence for distinct partitions in `O(n^1.5)`. */
function partitionsQBigInt(n: number): bigint {
  if (n === 0) return 1n;
  assertLoopOrder('partitionsQ', 'n', n, PARTITIONS_Q_MAX_N);
  const q: bigint[] = new Array<bigint>(n + 1).fill(0n);
  q[0] = 1n;

  // Pre-mark rhs(i) = (-1)^m whenever i = m*(3m +- 1) (twice the generalized pentagonal numbers).
  const rhs = new Int8Array(n + 1);
  rhs[0] = 1;
  for (let m = 1; ; m++) {
    const g1 = m * (3 * m - 1);
    const g2 = m * (3 * m + 1);
    if (g1 > n) break;
    const s = m % 2 === 0 ? 1 : -1;
    rhs[g1] = s;
    if (g2 <= n) rhs[g2] = s;
  }

  for (let i = 1; i <= n; i++) {
    let total = BigInt(rhs[i]);
    for (let k = 1; ; k++) {
      const p1 = (k * (3 * k - 1)) >>> 1;
      if (p1 > i) break;
      const p2 = p1 + k;
      if (k % 2 === 1) {
        total += q[i - p1];
        if (p2 <= i) total += q[i - p2];
      } else {
        total -= q[i - p1];
        if (p2 <= i) total -= q[i - p2];
      }
    }
    q[i] = total;
  }
  return q[n];
}

/**
 * Number of partitions of `n` into **distinct** positive parts (`PartitionsQ[n]`, OEIS A000009).
 *
 * Equivalently, the number of partitions of `n` into odd parts. Computed exactly using
 * Euler's pentagonal-number identity in `O(n^1.5)` `BigInt` additions.
 *
 * @param n - Non-negative integer (`number` or `bigint`)
 * @returns Exact partition count `q(n)` (`number` for `number` input, `bigint` for `bigint` input)
 * @throws TypeError if `n` is not a `number` or `bigint`
 * @throws RangeError if `n < 0`, non-integer, or `n > 100,000`
 *
 * @example
 * ```ts
 * partitionsQ(0);  // 1
 * partitionsQ(5);  // 3 (5, 4+1, 3+2)
 * partitionsQ(10); // 10
 * partitionsQ(100n); // 444793n
 * ```
 */
export function partitionsQ(n: number): number;
export function partitionsQ(n: bigint): bigint;
export function partitionsQ(n: number | bigint): number | bigint {
  const big = assertNonNegInt(n, 'partitionsQ', 'n');
  if (big > BigInt(PARTITIONS_Q_MAX_N)) {
    throw new RangeError(`partitionsQ: n (${big}) exceeds maximum supported ${PARTITIONS_Q_MAX_N}`);
  }
  const exact = partitionsQBigInt(Number(big));
  return typeof n === 'bigint' ? exact : Number(exact);
}

// =============================================================================
// SquaresR (Row 29)
// =============================================================================

function chiMod4(m: bigint): bigint {
  if ((m & 1n) === 0n) return 0n;
  return (m & 3n) === 1n ? 1n : -1n;
}

/** Multiply two truncated BigInt power series of length `len`. */
function polyMulTruncBigInt(a: readonly bigint[], b: readonly bigint[], len: number): bigint[] {
  const out = new Array<bigint>(len).fill(0n);
  for (let i = 0; i < len; i++) {
    const ai = a[i];
    if (ai === 0n) continue;
    const limit = len - i;
    for (let j = 0; j < limit; j++) {
      const bj = b[j];
      if (bj !== 0n) out[i + j] += ai * bj;
    }
  }
  return out;
}

/** Compute `r_d(n)` = coefficient of `q^n` in `theta_3(q)^d` via exact `BigInt` arithmetic. */
function squaresRBigInt(d: number, n: bigint): bigint {
  if (n < 0n) return 0n;
  if (n === 0n) return 1n;
  if (d === 0) return 0n;
  if (d === 1) {
    const r = integerSqrt(n);
    return r * r === n ? 2n : 0n;
  }
  if (d === 2) {
    // Jacobi's 2-square theorem: r_2(n) = 4 * sum_{m|n} chi_4(m).
    let s = 0n;
    for (const m of divisorsBigInt(n)) {
      s += chiMod4(m);
    }
    return 4n * s;
  }
  if (d === 4) {
    // Jacobi's 4-square theorem: r_4(n) = 8 * sum_{m|n, 4 !| m} m.
    let s = 0n;
    for (const m of divisorsBigInt(n)) {
      if ((m & 3n) !== 0n) s += m;
    }
    return 8n * s;
  }
  if (d === 6) {
    // Jacobi's 6-square theorem: r_6(n) = 16 * sum chi_4(n/m) m^2 - 4 * sum chi_4(m) m^2.
    let s1 = 0n;
    let s2 = 0n;
    for (const m of divisorsBigInt(n)) {
      const m2 = m * m;
      s1 += chiMod4(n / m) * m2;
      s2 += chiMod4(m) * m2;
    }
    return 16n * s1 - 4n * s2;
  }
  if (d === 8) {
    // Jacobi's 8-square theorem: r_8(n) = 16 * sum_{m|n} (-1)^(n+m) m^3.
    let s = 0n;
    for (const m of divisorsBigInt(n)) {
      const m3 = m * m * m;
      if (((n + m) & 1n) === 0n) s += m3;
      else s -= m3;
    }
    return 16n * s;
  }

  // Legendre's 3-square obstruction: n = 4^a * (8b + 7) => r_3(n) = 0.
  if (d === 3) {
    let m = n;
    while ((m & 3n) === 0n) m >>= 2n;
    if ((m & 7n) === 7n) return 0n;
  }

  if (n > BigInt(SQUARES_R_SERIES_MAX_N)) {
    throw new RangeError(
      `squaresR: series computation for d=${d} supports n <= ${SQUARES_R_SERIES_MAX_N}`
    );
  }
  const N = Number(n);
  const len = N + 1;
  // Build theta_3(q) = 1 + 2 * sum_{k>=1} q^(k^2) up to q^N.
  const theta = new Array<bigint>(len).fill(0n);
  theta[0] = 1n;
  for (let k = 1; k * k <= N; k++) {
    theta[k * k] = 2n;
  }

  // Binary exponentiation of truncated power series modulo q^(N+1).
  let res = new Array<bigint>(len).fill(0n);
  res[0] = 1n;
  let base = theta;
  let exp = d;
  while (exp > 0) {
    if ((exp & 1) === 1) res = polyMulTruncBigInt(res, base, len);
    exp >>>= 1;
    if (exp > 0) base = polyMulTruncBigInt(base, base, len);
  }
  return res[N];
}

/**
 * Number of ways to write integer `n` as a sum of `d` squares of integers (`SquaresR[d, n]`),
 * counting both order and signs: `r_d(n) = #{ (x_1, ..., x_d) in Z^d : sum x_i^2 = n }`.
 *
 * Uses exact Jacobi divisor formulas for `d = 2, 4, 6, 8` (arbitrary `bigint` size),
 * square check for `d = 1`, Legendre's obstruction check for `d = 3`, and exact `BigInt`
 * theta-series binary exponentiation `theta_3(q)^d` for general `d`.
 *
 * @param d - Non-negative integer number of squares
 * @param n - Integer target sum (`number` or `bigint`; returns `0` for `n < 0`)
 * @returns Exact representation count (`number` for `number` `n`, `bigint` for `bigint` `n`)
 * @throws TypeError if `d` or `n` has an invalid type
 * @throws RangeError if `d < 0` or non-integer, or `n` exceeds the series limit for general `d`
 *
 * @example
 * ```ts
 * squaresR(2, 5);   // 8  ((+-1, +-2) and (+-2, +-1))
 * squaresR(3, 7);   // 0  (7 = 8*0 + 7)
 * squaresR(4, 1);   // 8
 * squaresR(4, 10);  // 144
 * ```
 */
export function squaresR(d: number, n: number): number;
export function squaresR(d: number, n: bigint): bigint;
export function squaresR(d: number, n: number | bigint): number | bigint {
  if (typeof d !== 'number' || !Number.isSafeInteger(d) || d < 0) {
    throw new RangeError('squaresR: d must be a non-negative integer');
  }
  const bigN = assertInt(n, 'squaresR', 'n');
  const exact = squaresRBigInt(d, bigN);
  return typeof n === 'bigint' ? exact : Number(exact);
}

// =============================================================================
// MersennePrimeExponent, MersennePrimeExponentQ, PerfectNumber (Rows 56, 57, 69)
// =============================================================================

/** Lucas-Lehmer primality test for odd prime `p >= 3`: returns `true` iff `2^p - 1` is prime. */
function lucasLehmerTest(p: number): boolean {
  const m = (1n << BigInt(p)) - 1n;
  const shift = BigInt(p);
  let s = 4n;
  for (let i = 0; i < p - 2; i++) {
    const sq = s * s - 2n;
    // Fast Mersenne modular reduction mod (2^p - 1): (sq & m) + (sq >> p).
    let r = (sq & m) + (sq >> shift);
    if (r >= m) r -= m;
    if (r < 0n) r += m;
    s = r;
  }
  return s === 0n;
}

/**
 * Return the `n`-th Mersenne prime exponent `p` such that `2^p - 1` is prime (1-indexed, OEIS A000043).
 *
 * Matches Wolfram Language `MersennePrimeExponent[n]` for all 52 known Mersenne primes
 * (`n = 1..52`, from `p_1 = 2` to `p_52 = 136279841`).
 *
 * @param n - Positive integer index (`1 <= n <= 52`)
 * @returns The `n`-th Mersenne prime exponent
 * @throws TypeError if `n` is not a `number` or `bigint`
 * @throws RangeError if `n < 1`, non-integer, or `n > 52`
 *
 * @example
 * ```ts
 * mersennePrimeExponent(1);  // 2
 * mersennePrimeExponent(5);  // 13
 * mersennePrimeExponent(10); // 89
 * ```
 */
export function mersennePrimeExponent(n: number | bigint): number {
  const big = assertNonNegInt(n, 'mersennePrimeExponent', 'n');
  if (big < 1n || big > BigInt(MERSENNE_EXPONENTS.length)) {
    throw new RangeError(
      `mersennePrimeExponent: index n must be an integer in [1, ${MERSENNE_EXPONENTS.length}]`
    );
  }
  return MERSENNE_EXPONENTS[Number(big) - 1];
}

/**
 * Test whether `p` is a Mersenne prime exponent (i.e. `2^p - 1` is prime).
 *
 * Matches Wolfram Language `MersennePrimeExponentQ[p]`:
 * - Returns `false` for non-integers, non-primes, and `p < 2`.
 * - For `p <= 20,000`, verifies directly using the exact Lucas-Lehmer test.
 * - For `p > 20,000` up to `M_52 = 136279841`, checks the verified GIMPS table
 *   (throws `RangeError` for unverified primes above `M_52`).
 *
 * @param p - Value to test
 * @returns `true` if `2^p - 1` is prime, `false` otherwise
 * @throws RangeError if `p` is a prime above the verified limit `136,279,841`
 *
 * @example
 * ```ts
 * mersennePrimeExponentQ(2);   // true  (2^2 - 1 = 3)
 * mersennePrimeExponentQ(11);  // false (2^11 - 1 = 2047 = 23 * 89)
 * mersennePrimeExponentQ(31);  // true
 * mersennePrimeExponentQ(127); // true
 * ```
 */
export function mersennePrimeExponentQ(p: unknown): boolean {
  let big: bigint;
  if (typeof p === 'bigint') {
    big = p;
  } else if (typeof p === 'number') {
    if (!Number.isSafeInteger(p)) return false;
    big = BigInt(p);
  } else {
    return false;
  }
  if (big < 2n) return false;
  if (big === 2n) return true;
  if (!isPrimeExact(big)) return false;
  const num = Number(big);
  if (MERSENNE_EXPONENT_SET.has(num)) return true;
  if (big <= BigInt(LUCAS_LEHMER_MAX_P)) {
    return lucasLehmerTest(num);
  }
  if (big <= BigInt(MERSENNE_EXPONENTS[MERSENNE_EXPONENTS.length - 1])) {
    // GIMPS has exhaustively verified all exponents below M48 (57,885,161); for primes in
    // (20000, 57885161] not in the known set, they are definitively composite.
    if (big <= 57_885_161n) return false;
    throw new RangeError(
      `mersennePrimeExponentQ: primality of 2^${big} - 1 is above the exhaustive verification bound`
    );
  }
  throw new RangeError(
    `mersennePrimeExponentQ: exponent ${big} exceeds maximum verified exponent 136279841`
  );
}

/**
 * Return the `n`-th even perfect number `2^(p-1) * (2^p - 1)` as an exact `bigint` (1-indexed).
 *
 * Matches Wolfram Language `PerfectNumber[n]` (OEIS A000396: `6, 28, 496, 8128, 33550336, ...`).
 * Always returns `bigint` because `perfectNumber(8) = 2305843008139952128` exceeds
 * `Number.MAX_SAFE_INTEGER`. Guarded at `n <= 25` to prevent multi-megabyte allocations.
 *
 * @param n - Positive integer index (`1 <= n <= 25`)
 * @returns Exact `n`-th perfect number as `bigint`
 * @throws TypeError if `n` is not a `number` or `bigint`
 * @throws RangeError if `n < 1`, non-integer, or `n > 25`
 *
 * @example
 * ```ts
 * perfectNumber(1); // 6n
 * perfectNumber(2); // 28n
 * perfectNumber(3); // 496n
 * perfectNumber(4); // 8128n
 * ```
 */
export function perfectNumber(n: number | bigint): bigint {
  const big = assertNonNegInt(n, 'perfectNumber', 'n');
  if (big < 1n || big > BigInt(PERFECT_NUMBER_MAX_INDEX)) {
    throw new RangeError(`perfectNumber: n must be an integer in [1, ${PERFECT_NUMBER_MAX_INDEX}]`);
  }
  const p = BigInt(MERSENNE_EXPONENTS[Number(big) - 1]);
  return ((1n << p) - 1n) << (p - 1n);
}

// =============================================================================
// PolygonalNumber, ThueMorse, RudinShapiro (Rows 70, 83, 82)
// =============================================================================

/**
 * Compute the `n`-th `r`-gonal (polygonal) number:
 * `P(r, n) = n * ((r - 2) * n - (r - 4)) / 2`.
 *
 * Matches Wolfram Language `PolygonalNumber[n]` (triangular number, `r = 3`) and
 * `PolygonalNumber[r, n]` (general `r`-gonal number, including negative `n` for
 * generalized polygonal numbers such as Euler's pentagonal numbers).
 *
 * @param rOrN - With 1 argument: index `n` (triangular number). With 2 arguments: polygon sides `r`.
 * @param n - Index `n` when 2 arguments are provided
 * @returns Exact polygonal number (`number` for `number` inputs, `bigint` if any input is `bigint`)
 * @throws TypeError if arguments are not `number` or `bigint`
 * @throws RangeError if a `number` argument is not a safe integer
 *
 * @example
 * ```ts
 * polygonalNumber(5);     // 15 (5th triangular number)
 * polygonalNumber(4, 5);  // 25 (5th square number)
 * polygonalNumber(5, 4);  // 22 (4th pentagonal number)
 * polygonalNumber(5, -2); // 7  (generalized pentagonal number)
 * ```
 */
export function polygonalNumber(n: number): number;
export function polygonalNumber(n: bigint): bigint;
export function polygonalNumber(r: number, n: number): number;
export function polygonalNumber(r: bigint | number, n: bigint | number): bigint;
export function polygonalNumber(rOrN: number | bigint, n?: number | bigint): number | bigint {
  if (n === undefined) {
    const k = assertInt(rOrN, 'polygonalNumber', 'n');
    const res = (k * (k + 1n)) / 2n;
    return typeof rOrN === 'bigint' ? res : Number(res);
  }
  const r = assertInt(rOrN, 'polygonalNumber', 'r');
  const k = assertInt(n, 'polygonalNumber', 'n');
  const res = (k * ((r - 2n) * k - (r - 4n))) / 2n;
  return typeof rOrN === 'bigint' || typeof n === 'bigint' ? res : Number(res);
}

/** Count `1` bits in a non-negative `bigint`. */
function popcountBigInt(n: bigint): number {
  let m = n;
  let count = 0;
  while (m > 0n) {
    // Process in 32-bit chunks using fast SWAR popcount.
    let w = Number(m & 0xffffffffn) >>> 0;
    w = w - ((w >>> 1) & 0x55555555);
    w = (w & 0x33333333) + ((w >>> 2) & 0x33333333);
    count += (((w + (w >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
    m >>= 32n;
  }
  return count;
}

/**
 * Return the `n`-th term of the Thue-Morse sequence (`0` or `1`, OEIS A010060).
 *
 * Defined as `popcount(n) mod 2` for non-negative integer `n`.
 * Matches Wolfram Language `ThueMorse[n]`.
 *
 * @param n - Non-negative integer (`number` safe integer or `bigint`)
 * @returns `0` or `1`
 * @throws TypeError if `n` is not a `number` or `bigint`
 * @throws RangeError if `n < 0` or is not an integer
 *
 * @example
 * ```ts
 * thueMorse(0); // 0
 * thueMorse(1); // 1
 * thueMorse(2); // 1
 * thueMorse(3); // 0
 * ```
 */
export function thueMorse(n: number | bigint): 0 | 1 {
  const big = assertNonNegInt(n, 'thueMorse', 'n');
  return (popcountBigInt(big) & 1) === 1 ? 1 : 0;
}

/**
 * Return the `n`-th term of the Rudin-Shapiro sequence (`+1` or `-1`, OEIS A020985).
 *
 * Defined as `(-1)^a(n)` where `a(n)` is the number of (possibly overlapping) `'11'`
 * pairs in the binary representation of `n`, computed via `popcount(n & (n >> 1))`.
 * Matches Wolfram Language `RudinShapiro[n]`.
 *
 * @param n - Non-negative integer (`number` safe integer or `bigint`)
 * @returns `1` or `-1`
 * @throws TypeError if `n` is not a `number` or `bigint`
 * @throws RangeError if `n < 0` or is not an integer
 *
 * @example
 * ```ts
 * rudinShapiro(0); //  1
 * rudinShapiro(3); // -1 (11_2 has one '11')
 * rudinShapiro(7); //  1 (111_2 has two overlapping '11's)
 * ```
 */
export function rudinShapiro(n: number | bigint): -1 | 1 {
  const big = assertNonNegInt(n, 'rudinShapiro', 'n');
  const pairs = popcountBigInt(big & (big >> 1n));
  return (pairs & 1) === 0 ? 1 : -1;
}

// =============================================================================
// CellularAutomaton (Row 9)
// =============================================================================

/**
 * Evolve a 1D cellular automaton for `steps` generations, returning all `steps + 1` rows.
 *
 * Matches Wolfram Language `CellularAutomaton[rule, init, t]`:
 * - Elementary rule (`0..255` integer): `k = 2` colors, radius `r = 1`.
 * - General rule object `{ ruleNumber, k?, r?, totalistic? }`: arbitrary `k`-color,
 *   radius-`r` or totalistic 1D rules.
 * - Custom transition function `(neighborhood: readonly number[]) => number`.
 * - `init` as `number[]`: periodic (wrap-around) boundary conditions of fixed width.
 * - `init` as `{ list, background }`: finite seed embedded in a uniform background
 *   (rows grow by `r` cells on each side per step, matching Wolfram's open evolution).
 *
 * @param rule - Elementary rule number `0..255`, {@link CellularAutomatonRuleSpec}, or callback
 * @param init - Initial 1D cell array (periodic boundary) or `{ list, background }`
 * @param steps - Number of evolution steps (non-negative integer, default `1`)
 * @returns Array of `steps + 1` generations (`result[0]` is the initial state)
 * @throws TypeError if arguments have invalid types
 * @throws RangeError if rule number, color count, radius, state values, or size is out of bounds
 *
 * @example
 * ```ts
 * // Rule 30 on a single 1 with 0 background for 3 steps:
 * cellularAutomaton(30, { list: [1], background: 0 }, 3);
 * // Rule 110 on a periodic 5-cell ring:
 * cellularAutomaton(110, [0, 0, 1, 0, 0], 2);
 * ```
 */
export function cellularAutomaton(
  rule: CellularAutomatonRule,
  init: readonly number[] | CellularAutomatonBackgroundInit,
  steps = 1
): number[][] {
  if (typeof steps !== 'number' || !Number.isSafeInteger(steps) || steps < 0) {
    throw new RangeError('cellularAutomaton: steps must be a non-negative integer');
  }

  let k = 2;
  let r = 1;
  let transition: (nb: readonly number[]) => number;

  if (typeof rule === 'number') {
    if (!Number.isSafeInteger(rule) || rule < 0 || rule > 255) {
      throw new RangeError('cellularAutomaton: elementary rule must be an integer in [0, 255]');
    }
    const ruleCode = rule;
    transition = (nb: readonly number[]): number => {
      const idx = (nb[0] << 2) | (nb[1] << 1) | nb[2];
      return (ruleCode >>> idx) & 1;
    };
  } else if (typeof rule === 'function') {
    transition = rule;
  } else if (typeof rule === 'object' && rule !== null) {
    k = rule.k ?? 2;
    r = rule.r ?? 1;
    const totalistic = rule.totalistic ?? false;
    if (!Number.isSafeInteger(k) || k < 2) {
      throw new RangeError('cellularAutomaton: k must be an integer >= 2');
    }
    if (!Number.isSafeInteger(r) || r < 1 || r > 8) {
      throw new RangeError('cellularAutomaton: r must be an integer in [1, 8]');
    }
    const code = assertNonNegInt(rule.ruleNumber, 'cellularAutomaton', 'ruleNumber');
    const width = 2 * r + 1;
    const bigK = BigInt(k);
    const tableSize = totalistic ? (k - 1) * width + 1 : k ** width;
    if (tableSize > 65536) {
      throw new RangeError('cellularAutomaton: rule table size exceeds maximum 65536');
    }
    const table = new Int32Array(tableSize);
    let rem = code;
    for (let i = 0; i < tableSize; i++) {
      table[i] = Number(rem % bigK);
      rem /= bigK;
    }
    if (totalistic) {
      transition = (nb: readonly number[]): number => {
        let sum = 0;
        for (let i = 0; i < nb.length; i++) sum += nb[i];
        return table[sum];
      };
    } else {
      const radix = k;
      transition = (nb: readonly number[]): number => {
        let idx = 0;
        for (let i = 0; i < nb.length; i++) idx = idx * radix + nb[i];
        return table[idx];
      };
    }
  } else {
    throw new TypeError('cellularAutomaton: rule must be a number, rule spec object, or function');
  }

  const width = 2 * r + 1;

  if (!Array.isArray(init)) {
    const bgInit = init as Partial<CellularAutomatonBackgroundInit>;
    if (typeof bgInit !== 'object' || bgInit === null || !Array.isArray(bgInit.list)) {
      throw new TypeError('cellularAutomaton: init must be a number[] or { list, background }');
    }
    const bg = bgInit.background;
    if (typeof bg !== 'number' || !Number.isInteger(bg)) {
      throw new RangeError('cellularAutomaton: background must be an integer');
    }
    const seed = bgInit.list.slice();
    const maxCols = seed.length + 2 * r * steps;
    assertAllocSize('cellularAutomaton', [steps + 1, Math.max(1, maxCols)]);

    // Embed seed in a fixed-width padded canvas of size seed.length + 2*r*steps.
    const rows: number[][] = [];
    let cur = seed;
    let curBg = bg;
    rows.push(cur.slice());
    const nb = new Array<number>(width);
    for (let t = 0; t < steps; t++) {
      const nextLen = cur.length + 2 * r;
      const next = new Array<number>(nextLen);
      for (let i = 0; i < nextLen; i++) {
        // Cell i in next corresponds to position (i - r) in cur.
        const center = i - r;
        for (let d = -r; d <= r; d++) {
          const pos = center + d;
          nb[d + r] = pos >= 0 && pos < cur.length ? cur[pos] : curBg;
        }
        next[i] = transition(nb);
      }
      // Advance uniform background state.
      for (let j = 0; j < width; j++) nb[j] = curBg;
      curBg = transition(nb);
      cur = next;
      rows.push(cur);
    }
    return rows;
  }

  if (init.length === 0) {
    return Array.from({ length: steps + 1 }, () => []);
  }
  const n = init.length;
  assertAllocSize('cellularAutomaton', [steps + 1, n]);
  for (let i = 0; i < n; i++) {
    if (typeof init[i] !== 'number' || !Number.isInteger(init[i])) {
      throw new TypeError(`cellularAutomaton: init[${i}] must be an integer`);
    }
    if (typeof rule !== 'function' && (init[i] < 0 || init[i] >= k)) {
      throw new RangeError(`cellularAutomaton: init[${i}] must be in [0, ${k - 1}]`);
    }
  }

  const rows: number[][] = [init.slice()];
  let cur = init.slice();
  const nb = new Array<number>(width);
  for (let t = 0; t < steps; t++) {
    const next = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      for (let d = -r; d <= r; d++) {
        nb[d + r] = cur[(((i + d) % n) + n) % n];
      }
      next[i] = transition(nb);
    }
    cur = next;
    rows.push(cur);
  }
  return rows;
}

// =============================================================================
// ShiftRegisterSequence (Row 28)
// =============================================================================

/**
 * Generate a linear feedback shift register (LFSR) sequence.
 *
 * Matches Wolfram Language `ShiftRegisterSequence`:
 * - `shiftRegisterSequence(n, length?)`: maximal-length binary LFSR ($m$-sequence) of
 *   register size `n` (`1 <= n <= 32`) using a verified primitive polynomial over GF(2),
 *   seeded with `[0, ..., 0, 1]`, producing `length` bits (default `2^n - 1`).
 * - `shiftRegisterSequence(spec, init?, length?)`: custom LFSR with `{ n, taps, mod? }`
 *   where `taps` are 1-indexed feedback tap positions (`a[i + n] = (sum_{t in taps} a[i + n - t]) mod m`).
 *
 * @param spec - Register degree `n` (`1..32`) for a maximal-length sequence, or {@link ShiftRegisterSpec}
 * @param lengthOrInit - For numeric `spec`: output length (default `2^n - 1`). For object `spec`: optional initial state array (default `[0, ..., 0, 1]`).
 * @param length - Output length when `spec` is an object (default `mod^n - 1` capped cleanly)
 * @returns Array of integer sequence outputs in `0..mod-1`
 * @throws TypeError if arguments have invalid types
 * @throws RangeError if register length, taps, initial state, or output length is invalid
 *
 * @example
 * ```ts
 * shiftRegisterSequence(3);           // [0, 0, 1, 0, 1, 1, 1] (period 7)
 * shiftRegisterSequence(4, 15);       // period-15 maximal binary sequence
 * shiftRegisterSequence({ n: 3, taps: [1, 3] }, [1, 0, 0], 7);
 * ```
 */
export function shiftRegisterSequence(n: number, length?: number): number[];
export function shiftRegisterSequence(
  spec: ShiftRegisterSpec,
  init?: readonly number[],
  length?: number
): number[];
export function shiftRegisterSequence(
  spec: number | ShiftRegisterSpec,
  lengthOrInit?: number | readonly number[],
  length?: number
): number[] {
  let n: number;
  let taps: readonly number[];
  let mod = 2;
  let initState: number[];
  let outLen: number;

  if (typeof spec === 'number') {
    if (!Number.isSafeInteger(spec) || spec < 1 || spec > 32) {
      throw new RangeError('shiftRegisterSequence: degree n must be an integer in [1, 32]');
    }
    n = spec;
    taps = GF2_PRIMITIVE_TAPS[n];
    initState = new Array<number>(n).fill(0);
    initState[n - 1] = 1;
    if (lengthOrInit === undefined) {
      outLen = Math.pow(2, n) - 1;
    } else if (typeof lengthOrInit === 'number') {
      outLen = lengthOrInit;
    } else {
      throw new TypeError('shiftRegisterSequence: length must be a number');
    }
  } else if (typeof spec === 'object' && spec !== null) {
    if (typeof spec.n !== 'number' || !Number.isSafeInteger(spec.n) || spec.n < 1) {
      throw new RangeError('shiftRegisterSequence: spec.n must be a positive integer');
    }
    n = spec.n;
    if (!Array.isArray(spec.taps) || spec.taps.length === 0) {
      throw new RangeError('shiftRegisterSequence: spec.taps must be a non-empty integer array');
    }
    for (const t of spec.taps) {
      if (typeof t !== 'number' || !Number.isSafeInteger(t) || t < 1 || t > n) {
        throw new RangeError(`shiftRegisterSequence: tap ${t} must be an integer in [1, ${n}]`);
      }
    }
    taps = spec.taps;
    mod = spec.mod ?? 2;
    if (typeof mod !== 'number' || !Number.isSafeInteger(mod) || mod < 2) {
      throw new RangeError('shiftRegisterSequence: spec.mod must be an integer >= 2');
    }
    if (lengthOrInit === undefined) {
      initState = new Array<number>(n).fill(0);
      initState[n - 1] = 1;
    } else if (Array.isArray(lengthOrInit)) {
      if (lengthOrInit.length !== n) {
        throw new RangeError(`shiftRegisterSequence: init length must equal register size ${n}`);
      }
      initState = lengthOrInit.map((v, idx) => {
        if (typeof v !== 'number' || !Number.isSafeInteger(v)) {
          throw new TypeError(`shiftRegisterSequence: init[${idx}] must be an integer`);
        }
        return ((v % mod) + mod) % mod;
      });
    } else {
      throw new TypeError('shiftRegisterSequence: init must be an array of integers');
    }
    outLen = length ?? Math.pow(mod, n) - 1;
  } else {
    throw new TypeError(
      'shiftRegisterSequence: spec must be a register degree or ShiftRegisterSpec'
    );
  }

  if (typeof outLen !== 'number' || !Number.isSafeInteger(outLen) || outLen < 0) {
    throw new RangeError('shiftRegisterSequence: length must be a non-negative integer');
  }
  assertAllocSize('shiftRegisterSequence', [outLen]);
  if (outLen === 0) return [];

  const out = new Array<number>(outLen);
  const seedCopy = Math.min(outLen, n);
  for (let i = 0; i < seedCopy; i++) {
    out[i] = initState[i];
  }
  for (let i = n; i < outLen; i++) {
    let acc = 0;
    for (let j = 0; j < taps.length; j++) {
      acc += out[i - taps[j]];
    }
    out[i] = acc % mod;
  }
  return out;
}

// =============================================================================
// RiemannR (Row 79)
// =============================================================================

/**
 * Riemann's prime-counting function `R(x) = sum_{k=1}^infty mu(k)/k * li(x^(1/k))`.
 *
 * Evaluated to full double precision via the Gram series:
 * `R(x) = 1 + sum_{k=1}^infty (ln x)^k / (k * k! * zeta(k + 1))`.
 *
 * Matches Wolfram Language `RiemannR[x]` and `mpmath.riemannr(x)` for `x >= 0`.
 * Returns `0` at `x === 0`, `Infinity` at `x === Infinity`, and `NaN` for `x < 0` or `NaN`.
 *
 * @param x - Non-negative real argument
 * @returns `R(x)`
 * @throws TypeError if `x` is not a `number`
 *
 * @example
 * ```ts
 * riemannR(100);   // ~25.6616332669242
 * riemannR(1000);  // ~168.359446281167
 * riemannR(1);     // 1
 * ```
 */
export function riemannR(x: number): number {
  if (typeof x !== 'number') {
    throw new TypeError('riemannR: x must be a number');
  }
  if (Number.isNaN(x) || x < 0) return NaN;
  if (x === 0) return 0;
  if (x === Infinity) return Infinity;
  if (x === 1) return 1;

  const lx = Math.log(x);
  let sum = 1;
  let term = 1;
  // For x >= 1, all terms are positive (no cancellation); for 0 < x < 1, alternating series.
  const maxTerms = 400;
  for (let k = 1; k <= maxTerms; k++) {
    term *= lx / k;
    const zetaKp1 = k - 1 < ZETA_INT.length ? ZETA_INT[k - 1] : 1;
    const add = term / (k * zetaKp1);
    sum += add;
    if (Math.abs(add) <= 1e-16 * Math.abs(sum)) {
      break;
    }
  }
  return sum;
}
