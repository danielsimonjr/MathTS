import { boxForScalarConversion } from '@danielsimonjr/mathts-matrix/internal';
import {
  bigintToNumber,
  DimensionError,
  gammaNumber,
  product,
  unaryCollectionCallback,
  deepMap,
  arraySize,
  assertLoopOrder,
} from '@danielsimonjr/mathts-core/internal';
import {
  mathTyped,
  BigNumber,
  isBigNumber,
  Fraction,
  type IMatrix as Matrix,
} from '@danielsimonjr/mathts-core';
import { lgammaScalar } from '@danielsimonjr/mathts-core/special';
import { factorySignatures } from '@danielsimonjr/mathts-arithmetic/internal';
import {
  factorialBigInt,
  fallingProductBigInt,
  fractionOf,
  integerOfFraction,
} from './integers.js';
import { binomialBigInt, rangeProductBigInt } from './bigint-binomial.js';
import { binomialLoop, roundedLoop } from './rounded-loop.js';
import {
  DenseMatrix,
  SparseMatrix,
  isDenseMatrix,
  isSparseMatrix as isNativeSparse,
} from '@danielsimonjr/mathts-matrix';
import { multinomialExact } from './multinomial-exact.js';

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
      let result = new BigNumber(1);
      for (let i = lo; i <= hi; i++) result = result.times(new BigNumber(i));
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
 * Return the array of Bernoulli numbers `[B_0, B_1, ..., B_n]` (matching `scipy.special.bernoulli`).
 *
 * @param n - Non-negative integer upper index
 * @returns Array of length `n + 1` containing `[B_0, B_1, ..., B_n]`
 */
export function bernoulliNumbers(n: number): number[] {
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError('Bernoulli index must be a non-negative integer');
  }
  const out = new Array<number>(n + 1);
  for (let k = 0; k <= n; k++) {
    out[k] = bernoulliNumber(k);
  }
  return out;
}

/**
 * Options for `combinations(n, k, options)` matching `scipy.special.comb`.
 */
export interface CombinationsOptions {
  /** When `false`, compute the floating-point gamma generalization `Gamma(n+1)/(Gamma(k+1)Gamma(n-k+1))`. Defaults to `true`. */
  exact?: boolean;
  /** When `true`, compute combinations with repetition `C(n + k - 1, k)`. Defaults to `false`. */
  repetition?: boolean;
}

/** Floating-point binomial coefficient via `lgammaScalar` (matching `scipy.special.comb(..., exact=False)`). */
function combinationsFloat(n: number, k: number, repetition: boolean): number {
  if (Number.isNaN(n) || Number.isNaN(k)) return NaN;
  if (k < 0 || n < 0) return 0;
  if (k === 0) return 1;
  let nEff = n;
  if (repetition) {
    if (n === 0) return 0;
    nEff = n + k - 1;
  } else if (k > n) {
    return 0;
  }
  if (nEff === k) return 1;
  if (Number.isInteger(nEff) && Number.isInteger(k) && nEff <= 50) {
    return combinationsExact(nEff, k);
  }
  return Math.exp(lgammaScalar(nEff + 1) - lgammaScalar(k + 1) - lgammaScalar(nEff - k + 1));
}

/** Dispatch `combinations(n, k, options)` with `{ exact, repetition }`. */
function combinationsWithOptions(n: number, k: number, rawOpts: Record<string, unknown>): number {
  const exact = rawOpts.exact === undefined ? true : Boolean(rawOpts.exact);
  const repetition = rawOpts.repetition === undefined ? false : Boolean(rawOpts.repetition);
  if (!exact) return combinationsFloat(n, k, repetition);
  if (repetition) {
    if (n === 0 && k === 0) return 1;
    return combinationsWithRepOfNumbers(n, k);
  }
  return combinationsExact(n, k);
}

/**
 * The BigNumber nearest to `numerator / denominator` at the configured precision. Both operands
 * are exact (a BigNumber of a bigint keeps every digit), and the division rounds once.
 */
function exactQuotientBigNumber(numerator: bigint, denominator: bigint): BigNumber {
  return new BigNumber(numerator).div(new BigNumber(denominator));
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
 * An optional third options object `{ exact?: boolean; repetition?: boolean }` enables the
 * floating-point gamma generalization (`exact: false`) and combinations with repetition (`repetition: true`).
 *
 * @example
 * combinations(5, 2)  // 10
 * combinations(7, 5)  // 21
 * combinations(10, 0) // 1
 * combinations(5.5, 2, { exact: false }) // 12.375
 */
export const combinations = mathTyped('combinations', {
  'number, number': (n: number, k: number): number => combinationsExact(n, k),
  'number, number, Object': (n: number, k: number, options: Record<string, unknown>): number =>
    combinationsWithOptions(n, k, options),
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
    combinationsBigNumber(n, new BigNumber(k)),
  'number, BigNumber': (n: number, k: BigNumber): BigNumber =>
    combinationsBigNumber(new BigNumber(n), k),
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
    combinationsWithRepBigNumber(n, new BigNumber(k)),
  'number, BigNumber': (n: number, k: BigNumber): BigNumber =>
    combinationsWithRepBigNumber(new BigNumber(n), k),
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
      let result = new BigNumber(1);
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
      permutationsBigNumber(n, new BigNumber(k)),
    'number, BigNumber': (n: number, k: BigNumber): BigNumber =>
      permutationsBigNumber(new BigNumber(n), k),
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
