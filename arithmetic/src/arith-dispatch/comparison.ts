import { type f64, type i32, type i64, unitCmp } from './arithmetic-helpers.js';
import { bigintToNumber } from '@danielsimonjr/mathts-core/internal';
import {
  collectionSize,
  extremumWithIndexNumeric,
  flattenNumeric,
  parseReductionFlag,
  parseStatOptions,
  reduceNumericMatrix,
  reduceVecdimNumeric,
  tolEqualBigNumber,
  tolEqualComplex,
  tolEqualNumber,
  collectionBinaryRows,
  unitsEqual,
  type ExtremumIndexResult,
  type StatReduceOptions,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  mathTyped,
  Fraction,
  BigNumber,
  extrema,
  equal as coreEqual,
  type UnitInstance as Unit,
  type TypedFunction,
} from '@danielsimonjr/mathts-core';
import { exactReductions, liveConfig } from './dependencies.js';
import { withAxisOptions, type AxisReductionCall } from './axis-options.js';

// =============================================================================
// Comparison Operations
// =============================================================================

/**
 * Check if values are equal
 */
// Unit comparison (mathjs parity): order by base-unit value once dimensions
// match. Ordering across incompatible dimensions is an error; equality across
// them is simply false.
export const equal = mathTyped('equal', {
  // Tolerance-based equality (relTol / absTol), as in mathjs: floats are almost never bit-equal
  // after arithmetic, so `equal(0.1 + 0.2, 0.3)` is true. The tolerance is read from the active
  // config on every call (#1844), so `config()` and a `runWithConfig` overlay both apply.
  'number, number': tolEqualNumber,
  // bigint and Fraction are exact types; a tolerance has no meaning for them.
  'bigint, bigint': (a: i64, b: i64): boolean => a === b,
  'Complex, Complex': tolEqualComplex,
  'Fraction, Fraction': (a: Fraction, b: Fraction): boolean => coreEqual(a, b),
  'BigNumber, BigNumber': tolEqualBigNumber,
  'Unit, Unit': (a: Unit, b: Unit): boolean => unitsEqual(a, b),
  // An Array or a matrix against any operand: the element-wise comparison of mathjs (#975).
  ...collectionBinaryRows('equal'),
});

// The ordering functions below treat two numbers or two BigNumbers that are equal within the
// active tolerance as equal (#1844), as mathjs does: `larger(1 + 1e-13, 1)` is false at the
// default `relTol` of 1e-12. The cheap comparison runs first, so the tolerance is read only
// when it can change the result. A NaN is never nearly equal to anything.

/**
 * Check if a < b
 */
export const smaller = mathTyped('smaller', {
  'number, number': (a: f64, b: f64): boolean => a < b && !tolEqualNumber(a, b),
  'bigint, bigint': (a: i64, b: i64): boolean => a < b,
  'Fraction, Fraction': (a: Fraction, b: Fraction): boolean => a.compare(b) < 0,
  'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): boolean =>
    a.compare(b) < 0 && !tolEqualBigNumber(a, b),
  'Unit, Unit': (a: Unit, b: Unit): boolean => unitCmp(a, b) < 0,
  'number, Fraction': (a: number, b: Fraction): boolean =>
    (mathTyped.convert(a, 'BigNumber') as BigNumber).compare(BigNumber.fromFraction(b)) < 0,
  'Fraction, number': (a: Fraction, b: number): boolean =>
    BigNumber.fromFraction(a).compare(mathTyped.convert(b, 'BigNumber') as BigNumber) < 0,
  ...collectionBinaryRows('smaller'),
});

/**
 * Check if a > b
 */
export const larger = mathTyped('larger', {
  'number, number': (a: f64, b: f64): boolean => a > b && !tolEqualNumber(a, b),
  'bigint, bigint': (a: i64, b: i64): boolean => a > b,
  'bigint, number': (a: i64, b: f64): boolean => {
    const x = bigintToNumber(a);
    return x > b && !tolEqualNumber(x, b);
  },
  'number, bigint': (a: f64, b: i64): boolean => {
    const y = bigintToNumber(b);
    return a > y && !tolEqualNumber(a, y);
  },
  'Fraction, Fraction': (a: Fraction, b: Fraction): boolean => a.compare(b) > 0,
  'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): boolean =>
    a.compare(b) > 0 && !tolEqualBigNumber(a, b),
  'Unit, Unit': (a: Unit, b: Unit): boolean => unitCmp(a, b) > 0,
  'number, Fraction': (a: number, b: Fraction): boolean =>
    (mathTyped.convert(a, 'BigNumber') as BigNumber).compare(BigNumber.fromFraction(b)) > 0,
  'Fraction, number': (a: Fraction, b: number): boolean =>
    BigNumber.fromFraction(a).compare(mathTyped.convert(b, 'BigNumber') as BigNumber) > 0,
  ...collectionBinaryRows('larger'),
});

/**
 * Check if a <= b
 */
export const smallerEq = mathTyped('smallerEq', {
  'number, number': (a: f64, b: f64): boolean => a <= b || tolEqualNumber(a, b),
  'bigint, bigint': (a: i64, b: i64): boolean => a <= b,
  'Fraction, Fraction': (a: Fraction, b: Fraction): boolean => a.compare(b) <= 0,
  'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): boolean =>
    a.compare(b) <= 0 || tolEqualBigNumber(a, b),
  'Unit, Unit': (a: Unit, b: Unit): boolean => unitCmp(a, b) <= 0,
  ...collectionBinaryRows('smallerEq'),
});

/**
 * Check if a >= b
 */
export const largerEq = mathTyped('largerEq', {
  'number, number': (a: f64, b: f64): boolean => a >= b || tolEqualNumber(a, b),
  'bigint, bigint': (a: i64, b: i64): boolean => a >= b,
  'Fraction, Fraction': (a: Fraction, b: Fraction): boolean => a.compare(b) >= 0,
  'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): boolean =>
    a.compare(b) >= 0 || tolEqualBigNumber(a, b),
  'Unit, Unit': (a: Unit, b: Unit): boolean => unitCmp(a, b) >= 0,
  ...collectionBinaryRows('largerEq'),
});

/**
 * Compare two values: -1, 0, or 1
 */
export const compare = mathTyped('compare', {
  // Two values that are equal within the active tolerance compare as 0. NaN compares as -1, the
  // same as mathjs compare.
  'number, number': (a: f64, b: f64): i32 =>
    a === b ? 0 : tolEqualNumber(a, b) ? 0 : a > b ? 1 : -1,
  'bigint, bigint': (a: i64, b: i64): i32 | bigint => {
    const sign = a > b ? 1 : a < b ? -1 : 0;
    return liveConfig().number === 'bigint' ? BigInt(sign) : sign;
  },
  'Fraction, Fraction': (a: Fraction, b: Fraction): i32 | Fraction => {
    const sign = a.compare(b);
    return liveConfig().number === 'Fraction' ? new Fraction(sign) : sign;
  },
  'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): i32 | BigNumber => {
    const sign = tolEqualBigNumber(a, b) ? 0 : a.compare(b);
    return liveConfig().number === 'BigNumber' ? BigNumber.fromNumber(sign) : sign;
  },
  'Unit, Unit': (a: Unit, b: Unit): i32 | BigNumber | Fraction => {
    const sign = unitCmp(a, b);
    switch (liveConfig().number) {
      case 'BigNumber':
        return BigNumber.fromNumber(sign);
      case 'Fraction':
        return new Fraction(sign);
      default:
        return sign;
    }
  },
  ...collectionBinaryRows('compare'),
});

// =============================================================================
// Min/Max Operations
// =============================================================================

/**
 * The min (`isMax` false) or max of an array whose leaves are all numbers, at any depth. An empty
 * array gives Infinity or -Infinity. Equal values keep the first one and a NaN makes the result
 * NaN, as in mathjs. Returns `undefined` at the first leaf that is not a number, so the caller can
 * use the exact function. A nested array gives the same value as its flat form.
 */
function numberExtremum(arr: unknown[], isMax: boolean): number | undefined {
  const flat = isMax ? flatMax(arr) : flatMin(arr);
  if (flat !== undefined) return flat;
  const state = { m: isMax ? -Infinity : Infinity, nan: false };
  return extremumWalk(arr, isMax, state) ? (state.nan ? NaN : state.m) : undefined;
}

// The flat loops are the hot path. `Math.min` and `Math.max` compile to a branch-free instruction
// and keep a NaN. A `<` loop with a NaN test measured 2.3x slower on 1e6 numbers. They differ
// from mathjs only on the sign of a zero result, so a zero result is replaced by the first zero.
// They return `undefined` at the first element that is not a number, and the nested walk takes over.

/** The first element that equals zero (0 or -0). Called only when the result is a zero. */
function firstZero(xs: unknown[]): number {
  for (let i = 0; i < xs.length; i++) if (xs[i] === 0) return xs[i] as number;
  return 0;
}

function flatMin(xs: unknown[]): number | undefined {
  let m = Infinity;
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    if (typeof x !== 'number') return undefined;
    m = Math.min(m, x);
  }
  return m === 0 ? firstZero(xs) : m;
}

function flatMax(xs: unknown[]): number | undefined {
  let m = -Infinity;
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    if (typeof x !== 'number') return undefined;
    m = Math.max(m, x);
  }
  return m === 0 ? firstZero(xs) : m;
}

/** One level of the nested walk of `numberExtremum`. */
function extremumWalk(xs: unknown[], isMax: boolean, state: { m: number; nan: boolean }): boolean {
  let m = state.m;
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    if (typeof x === 'number') {
      if (isMax ? x > m : x < m) m = x;
      else if (x !== x) state.nan = true;
    } else if (Array.isArray(x)) {
      state.m = m;
      if (!extremumWalk(x, isMax, state)) return false;
      m = state.m;
    } else {
      return false;
    }
  }
  state.m = m;
  return true;
}

/** The numeric types that `min` and `max` compare exactly when their types differ. */
const EXTREMUM_TYPES = ['number', 'Fraction', 'BigNumber', 'bigint'] as const;

/** Reject matrices with an empty dimension before a reduction. */
export function assertNonemptyMatrixReduction(m: unknown, quantity: string): void {
  const size = collectionSize(m);
  if (size.length >= 2 && size.includes(0)) {
    throw new Error(`Cannot calculate ${quantity} of an empty array`);
  }
}

/**
 * The signatures that `min` and `max` share. Two arguments of different types go to the exact
 * function, which returns the winning argument itself. A conversion to one common type would
 * change the type of the result (`max(1, fraction(1, 3))` is the number 1).
 */
function extremumSignatures(name: 'min' | 'max'): Record<string, (...args: never[]) => unknown> {
  const isMax = name === 'max';
  const exact = (...args: unknown[]): unknown => exactReductions(name)[name](...args);
  const pick = (a: f64, b: f64): f64 =>
    a !== a || b !== b ? NaN : (isMax ? b > a : b < a) ? b : a;
  const sign = isMax ? 1 : -1;
  const reduceExtremum1D = (xs: ArrayLike<number>): number => {
    let best = isMax ? -Infinity : Infinity;
    let seen = false;
    for (let i = 0; i < xs.length; i++) {
      const v = xs[i];
      if (Number.isNaN(v)) return NaN;
      if (!seen || (isMax ? v > best : v < best)) {
        best = v;
        seen = true;
      }
    }
    return seen ? best : NaN;
  };
  const extremumWithOpts = (
    input: unknown,
    dim: number | { valueOf(): number } | undefined,
    opts: StatReduceOptions
  ): number | number[] | ExtremumIndexResult => {
    const parsed = parseStatOptions(opts);
    const skipNaN = parsed.skipNaN === true;
    const dimNum = dim === undefined ? undefined : typeof dim === 'number' ? dim : dim.valueOf();
    if (parsed.returnIndex) {
      return extremumWithIndexNumeric(input, isMax, parsed.all ? undefined : dimNum, skipNaN);
    }
    if (parsed.vecdim) return reduceVecdimNumeric(input, parsed.vecdim, skipNaN, reduceExtremum1D);
    if (dimNum !== undefined && !parsed.all) {
      return reduceNumericMatrix(input, dimNum, skipNaN, reduceExtremum1D);
    }
    return reduceExtremum1D(flattenNumeric(input, skipNaN));
  };
  const extremumWithFlag = (
    input: unknown,
    dim: number | { valueOf(): number } | undefined,
    flag: string
  ): number | number[] => {
    const { skipNaN, all } = parseReductionFlag(flag);
    if (dim !== undefined && !all)
      return reduceNumericMatrix(input, dim, skipNaN, reduceExtremum1D);
    return reduceExtremum1D(flattenNumeric(input, skipNaN));
  };
  const signatures: Record<string, (...args: never[]) => unknown> = {
    'bigint, bigint': (a: i64, b: i64): i64 => ((isMax ? b > a : b < a) ? b : a),
    'Fraction, Fraction': (a: Fraction, b: Fraction): Fraction => (b.compare(a) * sign > 0 ? b : a),
    'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): BigNumber =>
      b.compare(a) * sign > 0 ? b : a,
    number: (a: f64): f64 => a,
    Fraction: (a: Fraction): Fraction => a,
    BigNumber: (a: BigNumber): BigNumber => a,
    'number, number': pick,
    Array: (arr: unknown[]): unknown => numberExtremum(arr, isMax) ?? exact(arr),
    Matrix: (m: unknown): unknown => {
      assertNonemptyMatrixReduction(m, name);
      const v = (m as { valueOf(): unknown }).valueOf();
      return (Array.isArray(v) ? numberExtremum(v, isMax) : undefined) ?? exact(m);
    },
    'Array, number | BigNumber': (arr: unknown, dim: unknown): unknown => exact(arr, dim),
    'Matrix, number | BigNumber': (m: unknown, dim: unknown): unknown => exact(m, dim),
    'Array | Matrix, string': (input: unknown, flag: string): unknown =>
      extremumWithFlag(input, undefined, flag),
    'Array | Matrix, string, string': (input: unknown, first: string, second: string): unknown => {
      const f1 = parseReductionFlag(first);
      const f2 = parseReductionFlag(second);
      return reduceExtremum1D(flattenNumeric(input, f1.skipNaN || f2.skipNaN));
    },
    'Array | Matrix, number | BigNumber, string': (
      input: unknown,
      dim: number | { valueOf(): number },
      flag: string
    ): unknown => extremumWithFlag(input, dim, flag),
    'Array | Matrix, Object': (input: unknown, opts: StatReduceOptions): unknown =>
      extremumWithOpts(input, undefined, opts),
    'Array | Matrix, number | BigNumber, Object': (
      input: unknown,
      dim: number | { valueOf(): number },
      opts: StatReduceOptions
    ): unknown => extremumWithOpts(input, dim, opts),
    'number | Fraction | BigNumber | bigint, number | Fraction | BigNumber | bigint, ...number | Fraction | BigNumber | bigint':
      (a: unknown, b: unknown, rest: unknown[]): unknown => {
        if (typeof a !== 'number' || typeof b !== 'number') return exact(a, b, ...rest);
        let m = pick(a, b);
        for (let i = 0; i < rest.length; i++) {
          const x = rest[i];
          if (typeof x !== 'number') return exact(a, b, ...rest);
          m = pick(m, x);
        }
        return m;
      },

    // Float64Array, synchronous. The worker versions are parallelStatMin/Max and computePool.
    // All of the versions use the rule of core `extrema`: NaN propagates, and an equal later
    // value does not replace the first value.
    Float64Array: (a: Float64Array): f64 => (isMax ? extrema(a).max : extrema(a).min),
    'Float64Array, string': (a: Float64Array, flag: string): number =>
      extremumWithFlag(a, undefined, flag) as number,
    'Float64Array, Object': (a: Float64Array, opts: StatReduceOptions): unknown =>
      extremumWithOpts(a, undefined, opts),
  };
  for (const x of EXTREMUM_TYPES) {
    for (const y of EXTREMUM_TYPES) {
      if (x !== y) signatures[`${x}, ${y}`] = (a: unknown, b: unknown): unknown => exact(a, b);
    }
  }
  return signatures;
}

type ExtremumScalar = number | bigint | BigNumber | Fraction;

/** Call signatures for minimum and maximum across scalars, collections and axes. */
export interface ExtremumCall extends Omit<TypedFunction, never> {
  (data: Float64Array): number;
  (data: Float64Array, flag: string): number;
  (data: Float64Array, opts: StatReduceOptions): number | ExtremumIndexResult;
  <T extends ExtremumScalar>(first: T, ...rest: T[]): T;
  <T extends ExtremumScalar>(data: readonly T[] | readonly (readonly T[])[]): T;
  <T extends ExtremumScalar>(data: readonly (readonly T[])[], axis: number): T[];
  (
    data: readonly number[] | readonly (readonly number[])[],
    flagOrOpts: string | StatReduceOptions
  ): number | number[] | ExtremumIndexResult;
  (
    data: readonly number[] | readonly (readonly number[])[],
    dimOrFlag: number | string,
    flagOrOpts: string | StatReduceOptions
  ): number | number[] | ExtremumIndexResult;
  (...args: unknown[]): unknown;
  readonly signatures: Readonly<Record<string, (...args: unknown[]) => unknown>>;
}

/**
 * Minimum of values. The Float64Array signature is synchronous.
 */
export const min = mathTyped(
  'min',
  withAxisOptions('min', extremumSignatures('min'), {
    reduce: (leaves) => min(leaves),
    initial: true,
  })
) as ExtremumCall & AxisReductionCall;

/**
 * Maximum of values. The Float64Array signature is synchronous.
 */
export const max = mathTyped(
  'max',
  withAxisOptions('max', extremumSignatures('max'), {
    reduce: (leaves) => max(leaves),
    initial: true,
  })
) as ExtremumCall & AxisReductionCall;
