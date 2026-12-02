/**
 * Typed Probability & Combinatorics Functions
 *
 * Promotes genuinely-missing exports from the activated `probability/` layer that
 * are not already surfaced by `typed/distributions.ts` (PDF/PMF/CDF/entropy) or
 * `typed/special.ts` (erf, beta, bessel, …).
 *
 * After dedup audit (2026-05-24):
 *
 * | mathjs name        | Promote? | Existing surface (if any)                      | Rationale                                        |
 * | ------------------ | -------- | ---------------------------------------------- | ------------------------------------------------ |
 * | bernoulli          | YES      | —                                              | genuinely missing (bernoulliPMF ≠ Bernoulli number) |
 * | combinations       | YES      | —                                              | genuinely missing                                |
 * | combinationsWithRep| YES      | —                                              | genuinely missing                                |
 * | factorial          | SKIP     | factories/index.ts (tier 7) exports `factorial`| already in active factory surface                |
 * | gamma              | SKIP     | factories/index.ts (tier 6) exports `gamma`    | needs Complex/BigNumber factory deps; in scope   |
 * | kldivergence       | SKIP     | factories/index.ts (tier 13)                   | needs matrix/sum/divide factory wiring           |
 * | lgamma             | SKIP     | factories/index.ts (tier 1)                    | needs WASM bridge + Complex; already wired       |
 * | multinomial        | YES      | —                                              | genuinely missing; clean number[] → number impl  |
 * | permutations       | YES      | —                                              | genuinely missing                                |
 * | pickRandom         | YES      | —                                              | genuinely missing                                |
 * | random             | YES      | —                                              | genuinely missing (scalar seeded-RNG)            |
 * | randomInt          | YES      | —                                              | genuinely missing                                |
 *
 * 8 of 12 promoted; 4 skipped (already in the active factory surface under the
 * same name with richer type coverage than can be achieved in a clean typed/
 * reimplementation).
 *
 * @packageDocumentation
 */

import { boxForScalarConversion } from '../factories/sparse-adapter.js';
import { unaryCollectionCallback } from '@danielsimonjr/mathts-core/internal';
import { mathTyped, BigNumber, isBigNumber } from '@danielsimonjr/mathts-core';
import { bigintToNumber } from '@danielsimonjr/mathts-core/internal';
import { Fraction } from '@danielsimonjr/mathts-core';
import { factorySignatures } from './factory-signatures.js';
import {
  factorialBigInt,
  fallingProductBigInt,
  fractionOf,
  integerOfFraction,
} from './exact-integers.js';
import type { IMatrix as Matrix } from '@danielsimonjr/mathts-core';
import { deepMap } from '../utils/collection.js';
import { assertAllocSize, assertLoopOrder, dimensionNumber } from '../utils/limits.js';
import { binomialBigInt, rangeProductBigInt } from '../probability/bigint-binomial.js';
import { binomialLoop, roundedLoop } from '../probability/rounded-loop.js';
import { activeRng, seedProcessRng } from '../probability/util/live-rng.js';
import { gammaNumber } from '../plain/number/probability.js';
import { product } from '../utils/product.js';
import { denseOfSize, sparseOfSize } from '../factories/matrix-bridge.js';
import {
  DenseMatrix,
  SparseMatrix,
  isDenseMatrix,
  isNativeMatrix,
  isSparseMatrix as isNativeSparse,
} from '@danielsimonjr/mathts-matrix';
import { isSparseMatrix as isBoxedSparse } from '../utils/is.js';
import { collectionSize, type VectorMatrix } from './number-matrix.js';
import { arraySize } from '../utils/array.js';
import { DimensionError } from '../error/DimensionError.js';
import { multinomialExact } from '../probability/multinomial-exact.js';

type CountCollection = unknown[] | Matrix | DenseMatrix | SparseMatrix;

/** Concrete matrices store numeric counts directly. Decimal counts require boxed entries. */
function mapCounts(
  values: CountCollection,
  other: unknown,
  count: (value: unknown) => unknown
): CountCollection {
  if ((isDenseMatrix(values) || isNativeSparse(values)) && !isBigNumber(other)) {
    return values.map((value) => count(value) as number);
  }
  return deepMap(boxForScalarConversion(values) as unknown[], count) as CountCollection;
}

// =============================================================================
// Bernoulli numbers (number-theoretic, NOT the Bernoulli PMF)
//
// Algorithm: cotangent-coefficient recursion from
// https://math.stackexchange.com/a/2844337
// Returns B_n (the n-th Bernoulli number) as a JS number.
// NOTE: B_1 = -1/2 per the convention used in most CAS systems.
// =============================================================================

/** Largest even index n with a finite B_n as a double. */
const BERNOULLI_MAX_FINITE_INDEX = 258;

/**
 * Smallest even index that uses the zeta product. The cotangent recursion below loses range
 * from n = 198 (its cached coefficients underflow and the prefactors overflow, so the product
 * is an infinity), and B_n of every index up to 258 is a finite double (#1102).
 */
const BERNOULLI_ZETA_FROM_INDEX = 190;

/** Cache entry: [cotangent coefficient a_n, prefactor, B_{2n}] */
type BernoulliEntry = [number, number, number];

const _bernoulliCache: (BernoulliEntry | undefined)[] = [undefined];

/**
 * B_n for an even n from 190 to 258: `B_n = (-1)^(n/2+1) · 2 · n! ζ(n) / (2π)^n`. The partial
 * products of `k / 2π` stay below the final value, so nothing overflows. ζ(n) = 1 + 2^-n + ...
 * is 1 in double precision from n = 54, so the sum is not needed.
 */
function bernoulliFromZeta(n: number): number {
  let product = 2;
  for (let k = 1; k <= n; k++) product *= k / (2 * Math.PI);
  return (n / 2) % 2 === 1 ? product : -product;
}

/**
 * Return the n-th Bernoulli number for non-negative integer n.
 *
 * B_0 = 1, B_1 = -1/2, B_{2k+1} = 0 for k ≥ 1.
 * Uses the cotangent-coefficient recursion below n = 190 (O(n²) time, O(n) space) and the
 * zeta product `|B_n| = 2 n! ζ(n) / (2π)^n` from n = 190 up to the last finite value n = 258.
 *
 * @param n - Non-negative integer index
 * @returns B_n as a JS number
 */
function bernoulliNumber(n: number): number {
  if (n < 0 || !Number.isInteger(n)) {
    throw new RangeError('Bernoulli index must be a non-negative integer');
  }
  if (n === 0) return 1;
  if (n === 1) return -0.5;
  if (n % 2 === 1) return 0;
  // |B_n| is above the largest double from n = 260 (B_258 = 1.3e306 is the last finite
  // value). The sign of B_2m is (-1)^(m+1), which the infinity keeps.
  if (n > BERNOULLI_MAX_FINITE_INDEX) return (n / 2) % 2 === 0 ? -Infinity : Infinity;
  if (n >= BERNOULLI_ZETA_FROM_INDEX) return bernoulliFromZeta(n);

  // Seed cache with B_2 = 1/6
  if (_bernoulliCache.length === 1) {
    _bernoulliCache.push([-1 / 3, -1 / 2, 1 / 6]);
  }

  const half = n / 2;
  while (_bernoulliCache.length <= half) {
    const i = _bernoulliCache.length;
    const lim = Math.floor((i + 1) / 2);
    let a = 0;
    for (let m = 1; m < lim; m++) {
      const em = _bernoulliCache[m] as BernoulliEntry;
      const eim = _bernoulliCache[i - m] as BernoulliEntry;
      a += em[0] * eim[0];
    }
    a *= 2;
    if (i % 2 === 0) {
      const elim = _bernoulliCache[lim] as BernoulliEntry;
      a += elim[0] * elim[0];
    }
    a /= -(2 * i + 1);
    const prev = _bernoulliCache[i - 1] as BernoulliEntry;
    const prefactor = (prev[1] * (-i * (2 * i - 1))) / 2;
    _bernoulliCache.push([a, prefactor, prefactor * a]);
  }

  return (_bernoulliCache[half] as BernoulliEntry)[2];
}

// =============================================================================
// Combinatorics helpers
// =============================================================================

/**
 * A bigint or a Fraction as a number. `permutations`, and `combinations` with a number argument,
 * read such an argument as a number and give a number, as they did before they had BigNumber
 * signatures (two exact arguments of `combinations` give an exact result, #1860). Without the
 * explicit signatures that use this function, the engine would convert the argument to a BigNumber.
 */
function scalarToNumber(value: number | bigint | Fraction): number {
  if (typeof value === 'number') return value;
  // The implicit bigint conversion carries the 15.3.0 safe-range guard (#3803, #1566).
  return typeof value === 'bigint' ? bigintToNumber(value) : value.toNumber();
}

/** The integer of a bigint or of an integer Fraction, for `combinations` (#1860). */
function integerOfExact(value: bigint | Fraction): bigint {
  if (typeof value === 'bigint') return value;
  if (value.denominator !== 1n) {
    throw new TypeError('Positive integer value expected in function combinations');
  }
  return value.numerator;
}

/**
 * The integer of an exact count argument of `permutations` or `combinationsWithRep`.
 * @throws TypeError for a non-integer Fraction, with the text of the number row
 */
function exactCountOf(fn: string, value: bigint | Fraction): bigint {
  if (typeof value === 'bigint') return value;
  const integer = integerOfFraction(value);
  if (integer === undefined) {
    throw new TypeError(`Positive integer value expected in function ${fn}`);
  }
  return integer;
}

/**
 * `permutations` of one bigint: n! exactly.
 * @throws RangeError for a negative n (the error of the number row), or above the size limit
 */
function permutationsOfBigInt(n: bigint): bigint {
  if (n < 0n) throw new RangeError('Value must be non-negative');
  return factorialBigInt('permutations', n);
}

/**
 * `permutations` of two bigints: n (n - 1) ... (n - k + 1) exactly, with the checks of the number row.
 * @throws TypeError when an argument is negative or when k > n
 */
function permutationsOfBigInts(n: bigint, k: bigint): bigint {
  if (n < 0n || k < 0n) {
    throw new TypeError('Positive integer value expected in function permutations');
  }
  if (k > n) {
    throw new TypeError('second argument k must be less than or equal to first argument n');
  }
  return fallingProductBigInt('permutations', n, k);
}

/**
 * `combinationsWithRep` of two bigints: the exact multiset coefficient C(n + k - 1, k), with the
 * checks of the number row.
 * @throws TypeError when an argument is negative or when n is 0
 */
function combinationsWithRepBigInt(n: bigint, k: bigint): bigint {
  if (n < 0n || k < 0n) {
    throw new TypeError('Positive integer value expected in function combinationsWithRep');
  }
  if (n < 1n) throw new TypeError('k must be less than or equal to n + k - 1');
  const steps = k < n - 1n ? k : n - 1n;
  assertLoopOrder('combinationsWithRep', 'min(k, n - 1)', Number(steps));
  return binomialBigInt(n + k - 1n, k);
}

/**
 * `combinations` of two integers as the exact bigint C(n, k), with the checks of the number path.
 * @throws TypeError when an argument is negative, or when `k > n`
 * @throws RangeError when the loop would need more than the supported number of steps
 */
function combinationsBigInt(n: bigint, k: bigint): bigint {
  if (n < 0n || k < 0n) {
    throw new TypeError('Positive integer value expected in function combinations');
  }
  if (k > n) throw new TypeError('k must be less than or equal to n');
  assertLoopOrder('combinations', 'k', Number(k < n - k ? k : n - k));
  return binomialBigInt(n, k);
}

/** True when `n` is a non-negative integer BigNumber (false for NaN, Infinity and a fraction). */
function isNonNegativeIntegerBigNumber(n: BigNumber): boolean {
  return n.isInteger() && !n.isNegative();
}

/** The product lo * (lo + 1) * ... * hi, rounded one time to the precision. */
function roundedRangeProduct(lo: bigint, hi: bigint): BigNumber {
  return roundedLoop(
    { steps: hi - lo + 1n, top: hi, divides: false, operations: Number(hi - lo + 1n) },
    () => {
      let result = BigNumber.fromNumber(1);
      for (let i = lo; i <= hi; i++) result = result.times(BigNumber.fromBigInt(i));
      return result;
    },
    () => rangeProductBigInt(lo, hi)
  );
}

/**
 * Binomial coefficient C(n, k) for non-negative integers n, k with k ≤ n.
 * Returns `Infinity` as soon as the running product overflows.
 * Uses the multiplicative formula to avoid overflow for moderate n.
 */
function combinationsExact(n: number, k: number): number {
  if (!Number.isInteger(n) || n < 0) {
    throw new TypeError('Positive integer value expected in function combinations');
  }
  if (!Number.isInteger(k) || k < 0) {
    throw new TypeError('Positive integer value expected in function combinations');
  }
  if (k > n) {
    throw new TypeError('k must be less than or equal to n');
  }
  if (k === 0 || k === n) return 1;
  // Use the smaller of k, n-k to minimise multiplications
  const kk = Math.min(k, n - k);
  // Exact in doubles while every product r·(n − i) stays at or below 2^53: r = C(n, i) is an
  // integer, the product is exact, and so is its division by i + 1, whose result is the integer
  // C(n, i + 1). That covers the common sizes.
  let r = 1;
  let i = 0;
  for (; i < kk; i++) {
    const p = r * (n - i);
    if (p > 2 ** 53) break;
    r = p / (i + 1);
  }
  if (i === kk) return r;
  return roundedOfExactCount(
    kk,
    () => binomialBigInt(BigInt(n), BigInt(kk)),
    () => {
      // The double loop of before, within about 2·kk ulps: only to tell an overflow apart.
      let q = r;
      for (let j = i; j < kk; j++) {
        q = (q * (n - j)) / (j + 1);
        if (q === Infinity) return Infinity;
      }
      return q;
    }
  );
}

/**
 * The correctly rounded double of an exact count of `steps` factors (#1872): `Number` of the exact
 * bigint, unless the double estimate (relative error below 1e-12 for up to 2^12 steps) shows the
 * value is above the largest double, which is then Infinity without the exact product. Each
 * factor of such a count is at least 2 (C(n, k) ≥ 2^k for k ≤ n/2, a falling product of integers
 * ≥ 2), so above 1100 steps the value is above 2^1100 and Infinity.
 */
function roundedOfExactCount(steps: number, exact: () => bigint, estimate: () => number): number {
  if (steps > 1100) return Infinity;
  if (estimate() > Number.MAX_VALUE * (1 + 1e-9)) return Infinity;
  return Number(exact());
}

// =============================================================================
// Public exports
// =============================================================================

/**
 * Return the n-th Bernoulli number.
 *
 * B_0=1, B_1=-1/2, B_{odd>1}=0.
 * For even n, uses the cotangent-coefficient recursion. For an even `n` above 258,
 * `|B_n|` is above the largest double, and the result is `-Infinity` when `n / 2` is
 * even and `Infinity` when it is odd.
 *
 * @example
 * bernoulli(0)  // 1
 * bernoulli(1)  // -0.5
 * bernoulli(2)  // 1/6 ≈ 0.16666…
 * bernoulli(4)  // -1/30
 * bernoulli(7)  // 0 (all odd B_n for n > 1 are zero)
 */
export const bernoulli = mathTyped('bernoulli', {
  number: (n: number): number => bernoulliNumber(n),
  // An exact index gives the exact rational B_n as a Fraction (#1860): the Fraction recursion of the
  // factory. B_2 is 1/6, not the double 0.1666...
  ...factorySignatures('bernoulli', ['bigint', 'Fraction']),
  // A BigNumber index gives the exact rational rounded once to the precision (#1860).
  BigNumber: mathTyped.referToSelf((self) => (n: BigNumber): BigNumber => {
    if (!n.isInteger() || n.isNegative()) {
      throw new RangeError('Bernoulli index must be a non-negative integer');
    }
    const exact = self(n.toBigInt()) as Fraction;
    return exactQuotientBigNumber(exact.numerator, exact.denominator);
  }),
});

/**
 * The BigNumber nearest to `numerator / denominator` at the configured precision. Both operands
 * are exact (a BigNumber of a bigint keeps every digit), and the division rounds once.
 */
function exactQuotientBigNumber(numerator: bigint, denominator: bigint): BigNumber {
  return BigNumber.fromBigInt(numerator).div(BigNumber.fromBigInt(denominator));
}

/** Throws the mathjs `TypeError` when an argument is not a non-negative integer BigNumber. */
function assertNonNegativeIntegers(fnName: string, n: BigNumber, k: BigNumber): void {
  if (!isNonNegativeIntegerBigNumber(n) || !isNonNegativeIntegerBigNumber(k)) {
    throw new TypeError(`Positive integer value expected in function ${fnName}`);
  }
}

/**
 * The exact binomial coefficient C(total, chosen), rounded one time to the precision. The loop of
 * the shorter side is bounded first.
 * @throws RangeError when the loop would need more than the supported number of steps
 */
function roundedBinomial(fnName: string, total: bigint, chosen: bigint): BigNumber {
  const steps = chosen < total - chosen ? chosen : total - chosen;
  assertLoopOrder(fnName, 'k', Number(steps));
  return roundedLoop(
    { steps, top: total, divides: true, operations: 2 * Number(steps) },
    () => binomialLoop(total, steps),
    () => binomialBigInt(total, chosen)
  );
}

/**
 * `combinations` of two BigNumbers: the exact binomial coefficient, rounded one time to the precision.
 * @throws TypeError when an argument is not a non-negative integer, or when `k > n`
 * @throws RangeError when the loop would need more than the supported number of steps
 */
function combinationsBigNumber(n: BigNumber, k: BigNumber): BigNumber {
  assertNonNegativeIntegers('combinations', n, k);
  if (k.greaterThan(n)) {
    throw new TypeError('k must be less than n in function combinations');
  }
  return roundedBinomial('combinations', n.toBigInt(), k.toBigInt());
}

/**
 * Compute the binomial coefficient C(n, k) — the number of ways of choosing
 * k unordered elements from n elements without replacement.
 *
 * Two BigNumbers (or a BigNumber and a number) give the exact value as a BigNumber, rounded one
 * time to the precision. An Array or a Matrix of `n` (or of `k`) gives the collection of the results.
 *
 * @example
 * combinations(5, 2)  // 10
 * combinations(7, 5)  // 21
 * combinations(10, 0) // 1
 */
export const combinations = mathTyped('combinations', {
  'number, number': (n: number, k: number): number => combinationsExact(n, k),
  'bigint | Fraction, number': (n: bigint | Fraction, k: number): number =>
    combinationsExact(scalarToNumber(n), k),
  // Exact inputs keep an exact result (#1860): two bigints give the bigint, and a Fraction gives a
  // Fraction. The number result above lost digits from C(57, 28) on (2^53).
  'bigint, bigint': (n: bigint, k: bigint): bigint => combinationsBigInt(n, k),
  'bigint | Fraction, Fraction': (n: bigint | Fraction, k: Fraction): Fraction =>
    new Fraction(combinationsBigInt(integerOfExact(n), integerOfExact(k)), 1n),
  'Fraction, bigint': (n: Fraction, k: bigint): Fraction =>
    new Fraction(combinationsBigInt(integerOfExact(n), k), 1n),
  'number, bigint | Fraction': (n: number, k: bigint | Fraction): number =>
    combinationsExact(n, scalarToNumber(k)),
  'BigNumber, BigNumber': combinationsBigNumber,
  'BigNumber, number': (n: BigNumber, k: number): BigNumber =>
    combinationsBigNumber(n, BigNumber.fromNumber(k)),
  'number, BigNumber': (n: number, k: BigNumber): BigNumber =>
    combinationsBigNumber(BigNumber.fromNumber(n), k),
  // Collections map elementwise over whichever argument is the collection
  // (as `permutations` does); two collections are not zipped.
  'Array | Matrix, number | BigNumber': mathTyped.referToSelf(
    (self) =>
      (n: CountCollection, k: number | BigNumber): CountCollection =>
        mapCounts(n, k, (nVal) => (self as (a: unknown, b: unknown) => unknown)(nVal, k))
  ),
  'number | BigNumber, Array | Matrix': mathTyped.referToSelf(
    (self) =>
      (n: number | BigNumber, k: CountCollection): CountCollection =>
        mapCounts(k, n, (kVal) => (self as (a: unknown, b: unknown) => unknown)(n, kVal))
  ),
});

/** `combinationsWithRep` of two numbers: C(n + k - 1, k) with the mathjs checks and texts. */
function combinationsWithRepOfNumbers(n: number, k: number): number {
  if (!Number.isInteger(n) || n < 0 || !Number.isInteger(k) || k < 0) {
    throw new TypeError('Positive integer value expected in function combinationsWithRep');
  }
  if (n < 1) throw new TypeError('k must be less than or equal to n + k - 1');
  return combinationsExact(n + k - 1, k);
}

/**
 * `combinationsWithRep` of two BigNumbers: the exact multiset coefficient C(n + k - 1, k), rounded
 * one time to the precision. The checks and the texts are the mathjs ones.
 */
function combinationsWithRepBigNumber(n: BigNumber, k: BigNumber): BigNumber {
  assertNonNegativeIntegers('combinationsWithRep', n, k);
  if (n.isZero()) {
    throw new TypeError(
      'k must be less than or equal to n + k - 1 in function combinationsWithRep'
    );
  }
  const chosen = k.toBigInt();
  return roundedBinomial('combinationsWithRep', n.toBigInt() + chosen - 1n, chosen);
}

/**
 * Compute the number of ways of choosing k unordered elements from n elements
 * WITH replacement: C(n + k - 1, k).
 *
 * Two BigNumbers (or a BigNumber and a number) give the exact value as a BigNumber, rounded one
 * time to the precision. Two bigints give the exact bigint, and a Fraction the exact Fraction.
 *
 * @example
 * combinationsWithRep(7, 5)  // 462
 * combinationsWithRep(5, 2)  // 15
 */
export const combinationsWithRep = mathTyped('combinationsWithRep', {
  'number, number': combinationsWithRepOfNumbers,
  // With a number argument, a bigint or a Fraction is read as a number, as in `combinations`.
  'bigint | Fraction, number': (n: bigint | Fraction, k: number): number =>
    combinationsWithRepOfNumbers(scalarToNumber(n), k),
  'number, bigint | Fraction': (n: number, k: bigint | Fraction): number =>
    combinationsWithRepOfNumbers(n, scalarToNumber(k)),
  // Exact arguments keep an exact result (#1860): two bigints give the bigint, and a Fraction gives
  // a Fraction. The number result above lost digits from C(57, 28) on (2^53).
  'bigint, bigint': (n: bigint, k: bigint): bigint => combinationsWithRepBigInt(n, k),
  'bigint | Fraction, Fraction': (n: bigint | Fraction, k: Fraction): Fraction =>
    fractionOf(
      combinationsWithRepBigInt(
        exactCountOf('combinationsWithRep', n),
        exactCountOf('combinationsWithRep', k)
      )
    ),
  'Fraction, bigint': (n: Fraction, k: bigint): Fraction =>
    fractionOf(combinationsWithRepBigInt(exactCountOf('combinationsWithRep', n), k)),
  'BigNumber, BigNumber': combinationsWithRepBigNumber,
  'BigNumber, number': (n: BigNumber, k: number): BigNumber =>
    combinationsWithRepBigNumber(n, BigNumber.fromNumber(k)),
  'number, BigNumber': (n: number, k: BigNumber): BigNumber =>
    combinationsWithRepBigNumber(BigNumber.fromNumber(n), k),
});

/**
 * The multinomial of a flat list of non-negative integer counts, as in mathjs 15.3.0: the
 * empty product is the number 1, a zero count contributes nothing, and the exact bigint
 * engine keeps number results exact while they fit a double.
 *
 * The result type follows the counts: a BigNumber count gives a BigNumber (rounded one time to
 * the precision), else a number count (or a boolean or numeric string) gives a number, else an
 * integer Fraction count gives a Fraction, and bigint counts give a bigint. The last two are
 * exact at every size.
 */
function multinomialOfEntries(entries: unknown[]): number | BigNumber | bigint | Fraction {
  const parts: MultinomialPart[] = [];
  // Validate every entry before any early return, as mathjs does.
  for (const entry of entries) collectMultinomialParts(entry, parts);
  if (parts.length === 0) return 1;
  const counts = parts.map((p) => p.count);
  const kinds = new Set(parts.map((p) => p.kind));
  // A BigNumber entry promotes the whole product to BigNumber, as the typed conversion
  // does for the mixed varargs of mathjs 15.3.0 (#3790, #1563).
  if (kinds.has('BigNumber')) return roundedMultinomial(counts);
  if (kinds.has('number')) {
    // A number count is exact as a number. A bigint or Fraction count above 2^53 is not, so
    // that product is computed on the exact counts and rounded once.
    return parts.every((p) => p.kind === 'number' || p.count <= MAX_SAFE_COUNT)
      ? multinomialExact(counts.map(Number))
      : Number(multinomialBigInt(counts));
  }
  const exact = multinomialBigInt(counts);
  return kinds.has('Fraction') ? new Fraction(exact) : exact;
}

/** One count of a multinomial: its exact value and the numeric type it came in. */
interface MultinomialPart {
  count: bigint;
  kind: 'number' | 'BigNumber' | 'bigint' | 'Fraction';
}

const MAX_SAFE_COUNT = BigInt(Number.MAX_SAFE_INTEGER);

/**
 * Read the entries of a multinomial argument, in order, into `parts`. A nested Array or Matrix is
 * read recursively. A boolean is 0 or 1, as in mathjs. A hole of an Array is read as `undefined`.
 * A bigint and an integer Fraction are read exactly.
 * @throws TypeError for an entry that is not a non-negative integer
 */
function collectMultinomialParts(value: unknown, parts: MultinomialPart[]): void {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) collectMultinomialParts(value[i], parts);
    return;
  }
  if (value !== null && typeof value === 'object' && (value as { isMatrix?: unknown }).isMatrix) {
    collectMultinomialParts((value as { toArray(): unknown }).toArray(), parts);
    return;
  }
  const entry = typeof value === 'boolean' || typeof value === 'string' ? Number(value) : value;
  let part: MultinomialPart | undefined;
  if (isBigNumber(entry)) {
    if (entry.isInteger() && entry.greaterThanOrEqual(0)) {
      part = { count: entry.toBigInt(), kind: 'BigNumber' };
    }
  } else if (typeof entry === 'bigint') {
    if (entry >= 0n) part = { count: entry, kind: 'bigint' };
  } else if (entry instanceof Fraction) {
    if (entry.denominator === 1n && entry.numerator >= 0n) {
      part = { count: entry.numerator, kind: 'Fraction' };
    }
  } else if (typeof entry === 'number' && Number.isInteger(entry) && entry >= 0) {
    part = { count: BigInt(entry), kind: 'number' };
  }
  if (part === undefined) {
    throw new TypeError(
      'Nonnegative integer value expected in function multinomial, but got ' + String(entry)
    );
  }
  parts.push(part);
}

/**
 * The multinomial of positive integers as an exact bigint: a product of binomials
 * C(total + a, a), as `multinomialExact` computes, with no cap on the size of the result.
 * @throws RangeError when the loops would need more than the supported number of steps
 */
function multinomialBigInt(parts: readonly bigint[]): bigint {
  let total = 0n;
  let steps = 0;
  let result = 1n;
  for (const a of parts) {
    steps += Number(a < total ? a : total);
    assertLoopOrder('multinomial', 'the sum of the entries', steps);
    result *= binomialBigInt(total + a, a);
    total += a;
  }
  return result;
}

/**
 * The multinomial of positive integers as a BigNumber rounded one time to the precision: the exact
 * bigint while that stays short, else the same product of binomials at a working precision.
 * @throws RangeError when the loops would need more than the supported number of steps
 */
function roundedMultinomial(parts: readonly bigint[]): BigNumber {
  let total = 0n;
  let steps = 0n;
  for (const a of parts) {
    steps += a < total ? a : total;
    total += a;
  }
  assertLoopOrder('multinomial', 'the sum of the entries', Number(steps));
  return roundedLoop(
    // Each part runs a binomial loop, and one product joins it to the result.
    { steps, top: total, divides: true, operations: 2 * Number(steps) + parts.length },
    () => {
      let sum = 0n;
      let result = BigNumber.fromNumber(1);
      for (const a of parts) {
        result = result.times(binomialLoop(sum + a, a < sum ? a : sum));
        sum += a;
      }
      return result;
    },
    () => multinomialBigInt(parts)
  );
}

/**
 * Compute the multinomial coefficient n! / (a1! * a2! * … * am!) where
 * n = a1 + a2 + … + am.
 *
 * An entry is a number, a numeric string, a boolean, a BigNumber, a bigint or an integer Fraction.
 * With a BigNumber entry the result is a BigNumber: the exact value, rounded one time to the
 * precision. Else, with a number entry the result is a number. Else the result is exact: a
 * Fraction when an entry is a Fraction, and a bigint for bigint entries.
 *
 * @param a - Array (or Matrix) of positive integers
 * @returns Multinomial coefficient as a number, a BigNumber, a Fraction or a bigint
 *
 * @example
 * multinomial([2, 1, 1])  // 12  (= 4! / (2! * 1! * 1!))
 * multinomial([1, 1])     // 2
 * multinomial([3])        // 1
 * multinomial(2n, 2n)     // 6n
 */
export const multinomial = mathTyped('multinomial', {
  // Varargs of non-negative integers, as in mathjs 15.3.0 (#3790, #1563).
  '...number | BigNumber | bigint | Fraction': (
    values: unknown[]
  ): number | BigNumber | bigint | Fraction => multinomialOfEntries(values),
  // A one-dimensional array or matrix of counts. A matrix with more than one axis throws
  // DimensionError, as in mathjs 15.3.0 (#1563).
  'Array | Matrix': (input: unknown[] | Matrix): number | BigNumber | bigint | Fraction => {
    const nested =
      input !== null && typeof input === 'object' && (input as { toArray?: () => unknown }).toArray
        ? ((input as { toArray(): unknown }).toArray() as unknown[])
        : (input as unknown[]);
    const dims = arraySize(nested);
    if (dims.length !== 1) {
      throw new DimensionError(dims.length, 1);
    }
    return multinomialOfEntries(nested);
  },
});

/**
 * `permutations` of one number: n! of a non-integer n is gamma(n + 1), as in mathjs. An integer n
 * above 170 is Infinity.
 */
function permutationsOfNumber(n: number): number {
  if (n < 0) throw new RangeError('Value must be non-negative');
  if (!Number.isInteger(n)) return gammaNumber(n + 1);
  return n > 170 ? Infinity : product(1, n);
}

/** `permutations` of two numbers: the product (n - k + 1) * … * n. */
function permutationsOfNumbers(n: number, k: number): number {
  if (!Number.isInteger(n) || n < 0) {
    throw new TypeError('Positive integer value expected in function permutations');
  }
  if (!Number.isInteger(k) || k < 0) {
    throw new TypeError('Positive integer value expected in function permutations');
  }
  if (k > n) {
    throw new TypeError('second argument k must be less than or equal to first argument n');
  }
  // k above 170 gives at least 171!, which is above Number.MAX_VALUE (and n - j would reach 0
  // for k = n).
  if (k > 170) return Infinity;
  // The product, split at the midpoint as mathjs does.
  if (n <= Number.MAX_SAFE_INTEGER) return product(n - k + 1, n);
  // Above 2^53 the midpoint of a range is not exact, so the factors run in order. Each factor
  // is n - j and has one rounding. A count of k factors, not a bound on i, so the loop ends.
  let r = 1;
  for (let j = k - 1; j >= 0; j--) r *= n - j;
  return r;
}

/**
 * `permutations` of two BigNumbers: the exact product (n - k + 1) * … * n, rounded one time to the precision.
 * @throws TypeError when an argument is not a non-negative integer, or when `k > n`
 * @throws RangeError when the loop would need more than the supported number of steps
 */
function permutationsBigNumber(n: BigNumber, k: BigNumber): BigNumber {
  assertNonNegativeIntegers('permutations', n, k);
  if (k.greaterThan(n)) {
    throw new TypeError('second argument k must be less than or equal to first argument n');
  }
  const total = n.toBigInt();
  const chosen = k.toBigInt();
  assertLoopOrder('permutations', 'k', Number(chosen));
  return roundedRangeProduct(total - chosen + 1n, total);
}

/**
 * Compute the number of ordered subsets of k elements from n elements:
 * P(n, k) = n! / (n-k)!
 *
 * When called with a single argument, returns n! (all permutations of n items).
 * Two BigNumbers (or a BigNumber and a number) give the exact value as a BigNumber, rounded one
 * time to the precision. A bigint gives the exact bigint and an integer Fraction the exact
 * Fraction; a number beside them gives a number. An Array or a Matrix of `n` (or of `k`) gives the collection of the results.
 *
 * @example
 * permutations(5)     // 120  (= 5!)
 * permutations(5, 3)  // 60   (= 5*4*3)
 */
export const permutations = /* #__PURE__ */ unaryCollectionCallback(
  mathTyped('permutations', {
    number: permutationsOfNumber,
    // An exact argument keeps an exact result (#1860): n! as a bigint, or as a Fraction for an
    // integer Fraction. A non-integer Fraction has the irrational value gamma(n + 1), a number,
    // as sqrt(fraction(2)) is.
    bigint: (n: bigint): bigint => permutationsOfBigInt(n),
    Fraction: (n: Fraction): Fraction | number => {
      const integer = integerOfFraction(n);
      return integer === undefined
        ? permutationsOfNumber(n.valueOf())
        : fractionOf(permutationsOfBigInt(integer));
    },
    BigNumber: (n: BigNumber): BigNumber => {
      if (!n.isInteger()) throw new Error('Integer BigNumber expected');
      if (n.isNegative()) throw new Error('Value must be non-negative');
      assertLoopOrder('permutations', 'n', n.toNumber());
      return roundedRangeProduct(1n, n.toBigInt());
    },
    'number, number': permutationsOfNumbers,
    // With a number argument, an exact argument is read as a number, as in `combinations`.
    'bigint | Fraction, number': (n: bigint | Fraction, k: number): number =>
      permutationsOfNumbers(scalarToNumber(n), k),
    // Exact arguments keep an exact result (#1860).
    'bigint, bigint': (n: bigint, k: bigint): bigint => permutationsOfBigInts(n, k),
    'bigint | Fraction, Fraction': (n: bigint | Fraction, k: Fraction): Fraction =>
      fractionOf(
        permutationsOfBigInts(exactCountOf('permutations', n), exactCountOf('permutations', k))
      ),
    'Fraction, bigint': (n: Fraction, k: bigint): Fraction =>
      fractionOf(permutationsOfBigInts(exactCountOf('permutations', n), k)),
    'number, bigint | Fraction': (n: number, k: bigint | Fraction): number =>
      permutationsOfNumbers(n, scalarToNumber(k)),
    'BigNumber, BigNumber': permutationsBigNumber,
    'BigNumber, number': (n: BigNumber, k: number): BigNumber =>
      permutationsBigNumber(n, BigNumber.fromNumber(k)),
    'number, BigNumber': (n: number, k: BigNumber): BigNumber =>
      permutationsBigNumber(BigNumber.fromNumber(n), k),
    'Array | Matrix': mathTyped.referToSelf(
      (self) =>
        (n: CountCollection): CountCollection =>
          mapCounts(n, undefined, (v) => (self as (a: unknown) => unknown)(v))
    ),
    'Array | Matrix, number | BigNumber': mathTyped.referToSelf(
      (self) =>
        (n: CountCollection, k: number | BigNumber): CountCollection =>
          mapCounts(n, k, (nVal) => (self as (a: unknown, b: unknown) => unknown)(nVal, k))
    ),
    'number | BigNumber, Array | Matrix': mathTyped.referToSelf(
      (self) =>
        (n: number | BigNumber, k: CountCollection): CountCollection =>
          mapCounts(k, n, (kVal) => (self as (a: unknown, b: unknown) => unknown)(n, kVal))
    ),
  })
);

// =============================================================================
// Seeded random number generation
//
// random / randomInt / pickRandom draw from the generator of the live config
// (`probability/util/live-rng.ts`): `config({ randomSeed })` restarts it, and a
// `runWithConfig({ randomSeed }, fn)` overlay has its own (#1860).
// =============================================================================

/** One draw from the generator of the live config. */
function _rng(): number {
  return activeRng()();
}

/**
 * Reset the process-wide generator used by `random`, `randomInt`, and `pickRandom`,
 * without changing the config. `config({ randomSeed })` is the config-level equivalent.
 *
 * Pass `null` to re-initialize with a time-based seed (non-reproducible).
 * Pass a string or number for a reproducible sequence.
 *
 * @example
 * seedProbabilityRng('my-seed-42');
 * random();      // reproducible
 * randomInt(10); // same sequence
 */
export function seedProbabilityRng(seed: string | number | null): void {
  seedProcessRng(seed);
}

/**
 * Return a uniform random number in [min, max).
 *
 * Overloads:
 *  - `random()` → [0, 1)
 *  - `random(max)` → [0, max)
 *  - `random(min, max)` → [min, max)
 *
 * Uses the shared seeded PRNG (reset via `seedProbabilityRng`).
 *
 * @example
 * seedProbabilityRng('test');
 * random();       // always the same value after a given seed
 * random(100);    // uniform in [0, 100)
 * random(30, 40); // uniform in [30, 40)
 */
type Draw = (...args: (number | bigint)[]) => unknown;

/**
 * A signature that takes a size (an Array or a Matrix of dimension lengths). The signature fills
 * an array of that size with draws of the typed function itself. A Matrix size gives a matrix.
 */
function sized(fn: string, draw: (self: Draw, ...args: (number | bigint)[]) => unknown) {
  return mathTyped.referToSelf(
    (self) =>
      (size: unknown[] | Matrix, ...args: (number | bigint)[]) => {
        const dims = ((Array.isArray(size) ? size : size.toArray()) as number[]).map(
          dimensionNumber
        );
        assertAllocSize(fn, dims);
        const fill = (d: number): unknown =>
          d === dims.length
            ? draw(self as Draw, ...args)
            : Array.from({ length: dims[d] }, () => fill(d + 1));
        const out = fill(0);
        // The size is the requested size: the nested form `[]` of a 0 x 3 result does not show it.
        return Array.isArray(size) ? out : denseOfSize(out as number[][], dims);
      }
  );
}

export const random = mathTyped('random', {
  '': (): number => _rng(),
  number: (max: number): number => {
    if (max < 0) throw new RangeError('max must be non-negative');
    return _rng() * max;
  },
  'number, number': (min: number, max: number): number => {
    if (max < min) throw new RangeError('max must be >= min');
    return min + _rng() * (max - min);
  },
  // A size (an Array or a Matrix) gives an array of that size, as in mathjs.
  'Array | Matrix': sized('random', (self) => self()),
  'Array | Matrix, number': sized('random', (self, max) => self(max)),
  'Array | Matrix, number, number': sized('random', (self, min, max) => self(min, max)),
});

/** Draw uniformly from a bigint interval using whole words of the native seeded generator. */
function drawBigint(min: bigint, max: bigint): bigint {
  const width = max - min;
  if (width <= 0n) throw new RangeError('max must be greater than min');
  if (width === 1n) return min;
  const bits = (width - 1n).toString(2).length;
  const firstBits = ((bits - 1) % 32) + 1;
  let value: bigint;
  do {
    value = BigInt(Math.floor(_rng() * 2 ** firstBits));
    for (let used = firstBits; used < bits; used += 32) {
      value = (value << 32n) | BigInt(Math.floor(_rng() * 2 ** 32));
    }
  } while (value >= width);
  return min + value;
}

/**
 * Return a uniform random integer in [min, max).
 *
 * Overloads:
 *  - `randomInt()` → 0 or 1
 *  - `randomInt(max)` → integer in [0, max)
 *  - `randomInt(min, max)` → integer in [min, max)
 *
 * Uses the shared seeded PRNG (reset via `seedProbabilityRng`).
 *
 * @example
 * seedProbabilityRng('test');
 * randomInt(10);     // integer in [0, 10)
 * randomInt(30, 40); // integer in [30, 40)
 */
export const randomInt = mathTyped('randomInt', {
  '': (): number => Math.floor(_rng() * 2),
  number: (max: number): number => {
    if (!Number.isInteger(max) || max < 1) {
      throw new RangeError('max must be a positive integer');
    }
    return Math.floor(_rng() * max);
  },
  'number, number': (min: number, max: number): number => {
    if (!Number.isInteger(min)) throw new TypeError('min must be an integer');
    if (!Number.isInteger(max)) throw new TypeError('max must be an integer');
    if (max <= min) throw new RangeError('max must be greater than min');
    return Math.floor(min + _rng() * (max - min));
  },
  bigint: (max: bigint) => drawBigint(0n, max),
  'bigint, bigint': drawBigint,
  'Array | Matrix, bigint': sized('randomInt', (self, max) => self(max)),
  'Array | Matrix, bigint, bigint': sized('randomInt', (self, min, max) => self(min, max)),
  'Array | Matrix': sized('randomInt', (self) => self()),
  'Array | Matrix, number': sized('randomInt', (self, max) => self(max)),
  'Array | Matrix, number, number': sized('randomInt', (self, min, max) => self(min, max)),
});

/**
 * Pick one or more random elements from an array, using uniform or weighted
 * sampling with replacement.
 *
 * Overloads:
 *  - `pickRandom(array)` → single element (uniform)
 *  - `pickRandom(array, n)` → n elements (uniform, with replacement)
 *  - `pickRandom(array, weights)` → single element (weighted)
 *  - `pickRandom(array, n, weights)` → n elements (weighted, with replacement)
 *  - `pickRandom(array, { number, weights, elementWise })` → see {@link PickRandomOptions}
 *
 * Uses the shared seeded PRNG (reset via `seedProbabilityRng`).
 *
 * @example
 * pickRandom([1, 2, 3, 4])        // one of the four values
 * pickRandom([1, 2, 3, 4], 2)     // array of two values
 * pickRandom(['a','b','c'], 1, [1, 3, 1]) // 'b' chosen 3× more often
 */
export const pickRandom = mathTyped('pickRandom', {
  // mathjs picks from all entries, and flattens a nested array or a matrix first.
  'Array | Matrix': (arr: unknown[] | VectorMatrix): unknown =>
    _pick(entries(arr), 1, undefined)[0],
  'Array | Matrix, number': (arr: unknown[] | VectorMatrix, n: number) =>
    pickWithOptions(arr, { number: n }),
  // The weights are flattened as the values are, so nested weights of the shape of the values
  // give one weight per entry (mathjs does the same).
  'Array | Matrix, Array': (arr: unknown[] | VectorMatrix, weights: number[]): unknown =>
    _pick(entries(arr), 1, entries(weights) as number[])[0],
  'Array | Matrix, number, Array': (arr: unknown[] | VectorMatrix, n: number, weights: number[]) =>
    pickWithOptions(arr, { number: n, weights }),
  'Array | Matrix, Array, number': (arr: unknown[] | VectorMatrix, weights: number[], n: number) =>
    pickWithOptions(arr, { number: n, weights }),
  // The options object of mathjs: `{ number, weights, elementWise }`.
  'Array | Matrix, Object': (arr: unknown[] | VectorMatrix, options: PickRandomOptions): unknown =>
    pickWithOptions(arr, options),
}) as {
  <T>(
    values: readonly T[],
    options: PickRandomOptions & { number: number; elementWise?: true }
  ): PickRandomLeaf<T>[];
  <T>(
    values: readonly T[],
    options: PickRandomOptions & { number?: undefined; elementWise?: true }
  ): PickRandomLeaf<T>;
  (values: VectorMatrix, options: PickRandomOptions & { number: number }): SampleMatrix;
  (values: readonly unknown[] | VectorMatrix, options: PickRandomOptions): unknown;
  <T>(values: readonly T[], weights?: PickWeights): PickRandomLeaf<T>;
  <T>(values: readonly T[], count: number, weights?: PickWeights): PickRandomLeaf<T>[];
  <T>(values: readonly T[], weights: PickWeights, count: number): PickRandomLeaf<T>[];
  (values: VectorMatrix, weights?: PickWeights): unknown;
  (values: VectorMatrix, count: number, weights?: PickWeights): SampleMatrix;
  (values: VectorMatrix, weights: PickWeights, count: number): SampleMatrix;
};

type PickWeights = readonly number[] | readonly (readonly number[])[] | VectorMatrix;

type SampleMatrix =
  DenseMatrix | SparseMatrix | ReturnType<typeof denseOfSize> | ReturnType<typeof sparseOfSize>;

type PickRandomLeaf<T> = T extends readonly (infer Entry)[] ? PickRandomLeaf<Entry> : T;

/**
 * The options of `pickRandom(values, options)`, as in mathjs.
 *
 * - `number`: how many values to pick (with replacement). When it is given, the result is a
 *   collection of that many picks in the input storage, also for 1; without it the result is one pick.
 * - `weights`: a non-negative weight per candidate (an Array or a Matrix).
 * - `elementWise`: `true` (the default) picks from all entries of a nested array or a matrix;
 *   `false` picks whole rows (the entries of the first axis), with one weight per row.
 */
export interface PickRandomOptions {
  number?: number;
  weights?: PickWeights;
  elementWise?: boolean;
}

/** The entries of the first axis of an array or a matrix. */
function rows(x: unknown[] | VectorMatrix): unknown[] {
  return Array.isArray(x) ? x : (x.toArray() as unknown[]);
}

/** All entries of an array or a matrix, in row order. */
function entries(x: unknown[] | VectorMatrix): unknown[] {
  return rows(x).flat(Infinity);
}

/** `pickRandom` with an options object. Unknown keys are ignored, as in mathjs. */
function pickWithOptions(values: unknown[] | VectorMatrix, options: PickRandomOptions): unknown {
  const elementWise = options.elementWise ?? true;
  const candidates = elementWise ? entries(values) : rows(values);
  const w = options.weights as unknown[] | VectorMatrix | undefined;
  const weights = w === undefined ? undefined : ((elementWise ? entries(w) : rows(w)) as number[]);
  if (options.number === undefined) return _pick(candidates, 1, weights)[0];
  const picks = _pick(candidates, options.number, weights);
  if (Array.isArray(values)) return picks;
  const tail = elementWise ? [] : collectionSize(values).slice(1);
  if (!isNativeMatrix(values) && !isBoxedSparse(values))
    return denseOfSize(picks, [picks.length, ...tail]);

  // Native and sparse containers have two axes. Individual picks make a column,
  // while row picks retain the number of columns even when zero rows are drawn.
  const cols = tail[0] ?? 1;
  const data = tail.length ? (picks as unknown[][]) : picks.map((v) => [v]);
  if (!isNativeMatrix(values)) return sparseOfSize(data, [picks.length, cols]);
  const dense =
    picks.length && cols
      ? DenseMatrix.fromArray(data as number[][])
      : DenseMatrix.zeros(picks.length, cols);
  return isNativeSparse(values) ? SparseMatrix.fromDense(dense) : dense;
}

/**
 * Internal weighted/unweighted sampling with replacement.
 */
function _pick(arr: unknown[], n: number, weights: number[] | undefined): unknown[] {
  if (arr.length === 0) throw new RangeError('Cannot pick from an empty array');
  // Zero picks is the empty sample, as NumPy's Generator.choice(a, size=0) gives. A negative or
  // non-integer count has no meaning.
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError('number of picks must be a non-negative integer');
  }
  assertLoopOrder('pickRandom', 'n', n);
  if (weights !== undefined) {
    if (weights.length !== arr.length) {
      throw new RangeError('weights must have the same length as the array');
    }
    let total = 0;
    for (const w of weights) {
      if (typeof w !== 'number' || w < 0) {
        throw new TypeError('weights must be an array of non-negative numbers');
      }
      total += w;
    }
    if (total <= 0) throw new RangeError('sum of weights must be positive');
    let lastPositive = weights.length - 1;
    while (weights[lastPositive] === 0) lastPositive--;
    const result: unknown[] = [];
    for (let i = 0; i < n; i++) {
      let r = _rng() * total;
      for (let j = 0; j < arr.length; j++) {
        r -= weights[j];
        if (r < 0) {
          result.push(arr[j]);
          break;
        }
      }
      // Rounding can leave r ≥ 0 after the last weight: take the last candidate whose weight is
      // positive, never one of weight zero.
      if (result.length < i + 1) result.push(arr[lastPositive]);
    }
    return result;
  }
  const result: unknown[] = [];
  for (let i = 0; i < n; i++) {
    result.push(arr[Math.floor(_rng() * arr.length)]);
  }
  return result;
}

// =============================================================================
// Named Export Collection
// =============================================================================

/**
 * All typed probability & combinatorics functions promoted by Slice 4.6.
 * (Seeded-RNG state is shared; call `seedProbabilityRng` to reset.)
 */
export const typedProbability = {
  bernoulli,
  combinations,
  combinationsWithRep,
  multinomial,
  permutations,
  random,
  randomInt,
  pickRandom,
};
