import { type f64, type i64, type ScalarOp } from './arithmetic-helpers.js';
import {
  DimensionError,
  roundNumberWide,
  nearlyEqualBigNumber as bigNearlyEqual,
  ROUND_DECIMALS_NOT_INTEGER,
  roundBigNumberDecimals,
} from '@danielsimonjr/mathts-core/internal';
import {
  f64UnaryDispatched,
  unaryCollection,
  boxedOfNative,
  fractionAsNumberRow,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  factoryScope,
  snapBig,
  snapNumber,
  factoryImplementation,
  matrixWithNumber,
  nativeRoundingResult,
  logReal,
  logRealBase,
  log10Real,
  log2Real,
  log1pReal,
  staysRealLog,
  staysRealLog1p,
  isPredictableMode,
  logBigNumberWith,
  log1pBigNumberWith,
  liveConfig,
} from './dependencies.js';
import {
  mathTyped,
  Complex,
  Fraction,
  BigNumber,
  Dual,
  type UnitInstance,
} from '@danielsimonjr/mathts-core';
import { type PublicExp, type PublicLog, type PublicLog10 } from '../overloads.generated.js';

// =============================================================================
// Exponential and Logarithmic
// =============================================================================

/**
 * Exponential function (e^x). The Float64Array signature is synchronous.
 */
export const exp = mathTyped('exp', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: f64): f64 => Math.exp(a),
  Complex: (a: Complex): Complex => a.exp(),
  BigNumber: (a: BigNumber): BigNumber => a.exp(),
  Dual: (a: Dual): Dual => a.exp(),

  // Float64Array exp (synchronous)
  Float64Array: (a: Float64Array): Float64Array => f64UnaryDispatched(a, 'exp', (x) => Math.exp(x)),
  'Array | Matrix': unaryCollection({ real: Math.exp, wasmKernel: 'exp' }),
}) as PublicExp;

/**
 * Natural logarithm (ln x). The Float64Array signature is synchronous.
 */
/** log10 or log2 of a BigNumber; a negative value gives the Complex logarithm over `lnBase`. */
function logBigNumberScaled(
  a: BigNumber,
  method: 'log10' | 'log2',
  lnBase: number
): BigNumber | Complex {
  const ln = logBigNumberWith(a, isPredictableMode());
  return ln instanceof Complex ? ln.divide(Complex.fromNumber(lnBase)) : a[method]();
}

/** log(a) / log(base) of two BigNumbers; a Complex logarithm makes the quotient Complex. */
function logBigNumberBase(a: BigNumber, base: BigNumber): BigNumber | Complex {
  const predictable = isPredictableMode();
  const x = logBigNumberWith(a, predictable);
  const y = logBigNumberWith(base, predictable);
  if (x instanceof BigNumber && y instanceof BigNumber) return x.divide(y);
  const cx = x instanceof Complex ? x : Complex.fromNumber(x.toNumber());
  const cy = y instanceof Complex ? y : Complex.fromNumber(y.toNumber());
  return cx.divide(cy);
}

/** A BigNumber rounded to `decimals` places with the live `relTol` and `absTol`. */
export function roundBigNumberLive(a: BigNumber, decimals: number): BigNumber {
  const { relTol, absTol } = liveConfig();
  return roundBigNumberDecimals(a, decimals, relTol, absTol);
}

/**
 * A number rounded to `decimals` places with the live `relTol` and `absTol`. A count from 0 to 15
 * takes the mathjs kernel; any other count scales by 10^decimals (an extension, #996).
 */
export function roundNumberLive(a: f64, decimals: f64): f64 {
  const { relTol, absTol } = liveConfig();
  return roundNumberWide(a, decimals, relTol, absTol);
}

/**
 * `toward(a)` (the floor or the ceiling) of a number, snapped as mathjs does (`snapNumber`): a
 * value within the live `relTol` and `absTol` of an integer gives that integer, so
 * `floor(2.9999999999999996)` is 3 and not 2. An integer needs no snap, and it keeps its sign of
 * zero. The snap candidate is the typed `round`, so one rule and one tolerance serve all of them.
 *
 * The snap moves a value only when `nearlyEqual(a, r)` holds for the candidate `r`, and `r` is
 * the floor or the ceiling of `a`. So a value that is farther from both than the bound
 * `max(relTol * (|a| + 1), absTol)` cannot snap, and the function returns `toward(a)` with no
 * call of `round`. That test is exact, and it makes the common case (a value far from an integer)
 * about as cheap as `Math.floor`.
 */
function snapDirectedWith(a: f64, toward: (x: f64) => f64, relTol: f64, absTol: f64): f64 {
  const t = toward(a);
  if (t === a) return t;
  const distance = Math.min(a - Math.floor(a), Math.ceil(a) - a);
  if (distance > Math.max(relTol * (Math.abs(a) + 1), absTol)) return t;
  return snapNumber(a, toward, (v) => roundNumberWide(v, 0, relTol, absTol), relTol, absTol);
}

/** `snapDirectedWith` for the live tolerances. An integer reads no config. */
function snapDirectedNumber(a: f64, toward: (x: f64) => f64): f64 {
  const t = toward(a);
  if (t === a) return t;
  const { relTol, absTol } = liveConfig();
  return snapDirectedWith(a, toward, relTol, absTol);
}

/** Floor of a number with the mathjs snap to an integer. */
export function floorNumberSnapped(a: f64): f64 {
  return snapDirectedNumber(a, Math.floor);
}

/** Ceiling of a number with the mathjs snap to an integer. */
export function ceilNumberSnapped(a: f64): f64 {
  return snapDirectedNumber(a, Math.ceil);
}

/** Truncation of a number toward zero, as mathjs defines it: floor above zero, else ceiling. */
export function fixNumberSnapped(a: f64): f64 {
  return a > 0 ? floorNumberSnapped(a) : ceilNumberSnapped(a);
}

/**
 * The function for one call that works on many numbers: the live tolerances are read once, and
 * not once for each element (the config view reads a getter for each key). Its result for a
 * number equals the one of `floorNumberSnapped`, `ceilNumberSnapped` or `fixNumberSnapped`.
 */
export function snappedNumbersOfCall(kind: 'floor' | 'ceil' | 'fix'): (a: f64) => f64 {
  const { relTol, absTol } = liveConfig();
  if (kind === 'floor') return (a) => snapDirectedWith(a, Math.floor, relTol, absTol);
  if (kind === 'ceil') return (a) => snapDirectedWith(a, Math.ceil, relTol, absTol);
  return (a) => snapDirectedWith(a, a > 0 ? Math.floor : Math.ceil, relTol, absTol);
}

/**
 * `toward(a)` of a BigNumber with the mathjs snap (`snapBig`), with the live tolerances: the
 * floor or the ceiling is replaced by the nearest integer when `a` is within tolerance of it.
 */
function snapDirectedBigNumber(a: BigNumber, toward: (v: BigNumber) => BigNumber): BigNumber {
  // An integer is its own floor and ceiling, so nothing can snap: no config read, no rounding.
  if (a.isInteger()) return toward(a);
  const { relTol, absTol } = liveConfig();
  return snapBig(
    a,
    toward,
    (v) => roundBigNumberDecimals(v, 0, relTol, absTol),
    (x, y) => bigNearlyEqual(x, y, relTol, absTol)
  );
}

export const floorBigNumberSnapped = (a: BigNumber): BigNumber =>
  snapDirectedBigNumber(a, (v) => v.floor());
export const ceilBigNumberSnapped = (a: BigNumber): BigNumber =>
  snapDirectedBigNumber(a, (v) => v.ceil());

/** Every double of magnitude 2^52 or more is an integer. */
const TWO_POW_52 = 2 ** 52;

/**
 * `toward(x * 10^n) / 10^n`: the directed rounding of `x` to `n` decimals. With `n >= 0`, a double
 * of magnitude 2^52 or more is returned as it is: it is an integer, so it is its own floor and
 * ceiling at every count, and `x * 10^n` can overflow to an infinity (the mathjs kernel gives
 * `ceil(1e300, 15) = Infinity`).
 */
function scaledDirected(x: f64, n: f64, toward: (v: f64) => f64): f64 {
  if (n >= 0 && Math.abs(x) >= TWO_POW_52) return x;
  const shift = 10 ** n;
  return toward(x * shift) / shift;
}

/** The directed roundings: `ceil`, `floor` and `fix` (toward zero). */
type DirectedKind = 'ceil' | 'floor' | 'fix';

/** The snapped rounding of a number to an integer, for each kind (mathjs `snapNumber`). */
const DIRECTED_NUMBER: Record<DirectedKind, (a: f64) => f64> = {
  ceil: (a) => ceilNumberSnapped(a),
  floor: (a) => floorNumberSnapped(a),
  fix: (a) => fixNumberSnapped(a),
};

/** The rounding of a part of a Complex, which does not snap (complex.js). */
const DIRECTED_PART: Record<DirectedKind, (a: f64) => f64> = {
  ceil: Math.ceil,
  floor: Math.floor,
  fix: (a) => (a > 0 ? Math.floor(a) : Math.ceil(a)),
};

/**
 * Checks a decimal count of `ceil`, `floor` or `fix`: an integer, and from 0 to 15 for a number
 * (the mathjs range of the number kernel).
 */
function assertDirectedDecimals(kind: DirectedKind, n: f64, numberRange: boolean): void {
  if (!Number.isInteger(n)) {
    throw new RangeError(`number of decimals in function ${kind} must be an integer`);
  }
  if (numberRange && (n < 0 || n > 15)) {
    throw new RangeError(`number of decimals in ${kind} number must be in range 0-15`);
  }
}

/** A Complex rounded to `n` decimals, each part on its own (#1860). */
function directedComplex(kind: DirectedKind, z: Complex, n: f64): Complex {
  // A NaN count propagates, as in `round` (IEEE 754: an operation on NaN gives NaN).
  if (Number.isNaN(n)) return new Complex(NaN, NaN);
  assertDirectedDecimals(kind, n, false);
  const part = DIRECTED_PART[kind];
  return new Complex(scaledDirected(z.re, n, part), scaledDirected(z.im, n, part));
}

/**
 * The native rows of `ceil`, `floor` and `fix` with a decimal count, and of a bigint (#1860). A
 * bigint is an integer, so it is its own rounding at every count, and it stays a bigint.
 */
export function directedDecimalRows(kind: DirectedKind) {
  return {
    'number, number': (x: f64, n: f64): f64 => {
      // A NaN count propagates, as in `round` (IEEE 754: an operation on NaN gives NaN).
      if (Number.isNaN(n)) return NaN;
      assertDirectedDecimals(kind, n, true);
      return scaledDirected(x, n, DIRECTED_NUMBER[kind]);
    },
    'Complex, number': (z: Complex, n: f64): Complex => directedComplex(kind, z, n),
    'Complex, BigNumber': (z: Complex, n: BigNumber): Complex =>
      directedComplex(kind, z, n.toNumber()),
    bigint: (a: i64): i64 => a,
    'bigint, number | BigNumber': (a: i64): i64 => a,
  };
}

/**
 * The signatures that `ceil` and `floor` take from their factory (#1860): a BigNumber or Fraction
 * count, a valueless unit, and the collection forms. Their elements go back through the public
 * function.
 */
export const DIRECTED_FACTORY_KEYS = [
  'BigNumber,BigNumber',
  'Fraction,number',
  'Fraction,BigNumber',
  'Unit,number,Unit',
  'Unit,BigNumber,Unit',
  'Array,number,Unit',
  'Array,BigNumber,Unit',
  'Matrix,number,Unit',
  'Matrix,BigNumber,Unit',
  'Array,Unit',
  'Matrix,Unit',
  'Unit,Unit',
  'Array,number',
  'Array,BigNumber',
  'SparseMatrix,number',
  'SparseMatrix,BigNumber',
  'DenseMatrix,number',
  'DenseMatrix,BigNumber',
  'number,Array',
  'Complex,Array',
  'Fraction,Array',
  'BigNumber,Array',
  'number,Matrix',
  'Complex,Matrix',
  'Fraction,Matrix',
  'BigNumber,Matrix',
] as const;

/** Apply the existing factory rounding rules, then restore native matrix storage. */
export function nativeDirectedCollection(kind: DirectedKind, key: string) {
  return mathTyped.referToSelf((self) => {
    let applyFactory: ReturnType<typeof factoryImplementation> | undefined;
    return (a: unknown, b: unknown): unknown => {
      const result = (applyFactory ??= factoryImplementation(kind, key, self))(
        boxedOfNative(a),
        boxedOfNative(b)
      );
      const operand = matrixWithNumber(a, b);
      return operand ? nativeRoundingResult(result, operand) : result;
    };
  });
}

/** Throws the mathjs TypeError for a decimal count that is not an integer. */
export function assertIntegerDecimals(decimals: f64): void {
  if (!Number.isInteger(decimals)) throw new TypeError(ROUND_DECIMALS_NOT_INTEGER);
}

/** Preserve the complex branch of log when the mixed real arguments leave its domain. */
function logMixedReal(a: BigNumber | number, base: BigNumber | number): BigNumber | Complex {
  const negative = (x: BigNumber | number) => (typeof x === 'number' ? x < 0 : x.isNegative());
  if (!isPredictableMode() && (negative(a) || negative(base))) {
    return logBigNumberBase(
      typeof a === 'number' ? BigNumber.fromNumber(a) : a,
      typeof base === 'number' ? BigNumber.fromNumber(base) : base
    );
  }
  return logBigNumberBase(
    mathTyped.convert(a, 'BigNumber') as BigNumber,
    mathTyped.convert(base, 'BigNumber') as BigNumber
  );
}

/**
 * log(x, base) of two Fractions (#1878): the exact Fraction when the logarithm is rational
 * (`log(10000, 10)` is 4, `log(27/8, 9/4)` is 3/2; `Fraction#log`), else the logarithm of the
 * two values as numbers (`log(3, 2)` is 1.584962500721156), as `pow` of two Fractions falls back
 * to a number when the power is irrational. A zero or negative operand takes the number route
 * too (-Infinity, NaN or a Complex, as `log(number, number)`).
 */
function logFractionBase(x: Fraction, base: Fraction): Fraction | f64 | Complex {
  return x.log(base) ?? logRealBase(x.valueOf(), base.valueOf());
}

/** A mixed real log with Fractions cannot choose the BigNumber signature. */
function rejectFractionLog(): never {
  throw new TypeError(
    'Cannot implicitly convert a Fraction to BigNumber or vice versa. ' +
      'Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.'
  );
}

const mixedFractionLogGuards = {
  'number | BigNumber, Fraction': rejectFractionLog,
  'Fraction, number | BigNumber': rejectFractionLog,
  'Fraction, Fraction': logFractionBase,
};

/** Promote the real operands of a bigint logarithm, retaining the supplied binary64 value. */
function logOfReals(x: number | BigNumber, base: number | BigNumber): BigNumber | Complex {
  return logBigNumberBase(
    typeof x === 'number' ? BigNumber.fromNumber(x) : x,
    typeof base === 'number' ? BigNumber.fromNumber(base) : base
  );
}

/** The factory's `any, any` row of `log`, resolved against the public `log` on first use. */
let logQuotient: ((x: unknown, base: unknown) => unknown) | undefined;

/**
 * log(x) / log(base) through the public `log` (#1860): the `any, any` row of the factory, so a
 * Complex operand, and the quotient, follow mathjs `log(x, base)`.
 */
function logOfBase(x: unknown, base: unknown): unknown {
  logQuotient ??= factoryImplementation('log', 'any,any', typedLog);
  return logQuotient(x, base);
}

/**
 * Apply a logarithm to a Unit. Dimensioned units throw `DimensionError`;
 * dimensionless units (`hasBase('NONE')`) evaluate on their SI scalar value.
 */
function logFromDimensionlessUnit(
  fnName: string,
  u: UnitInstance,
  apply: (x: unknown) => unknown
): f64 | Complex | BigNumber {
  if (!u.hasBase('NONE')) {
    throw new DimensionError(`Unit in function ${fnName} must be dimensionless`);
  }
  if (u.value === null || u.value === undefined) {
    throw new TypeError(`Cannot apply ${fnName} to a valueless unit`);
  }
  return apply(u.value) as f64 | Complex | BigNumber;
}

const typedLog = mathTyped('log', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  ...mixedFractionLogGuards,
  number: (a: f64): f64 | Complex => logReal(a),
  Complex: (a: Complex): Complex => a.log(),
  BigNumber: (a: BigNumber): BigNumber | Complex => logBigNumberWith(a, isPredictableMode()),
  Dual: (a: Dual): Dual => a.log(),
  Unit: (a: UnitInstance): f64 | Complex | BigNumber =>
    logFromDimensionlessUnit('log', a, typedLog),
  'number, number': (a: f64, base: f64): f64 | Complex => logRealBase(a, base),
  'BigNumber, BigNumber': (a: BigNumber, base: BigNumber): BigNumber | Complex =>
    logBigNumberBase(a, base),
  'BigNumber, number': (a: BigNumber, base: number): BigNumber | Complex => logMixedReal(a, base),
  'number, BigNumber': (a: number, base: BigNumber): BigNumber | Complex => logMixedReal(a, base),
  // log(x, base) = log(x) / log(base) for every other pair, a Complex operand among them (#1860).
  'any, any': (x: unknown, base: unknown): unknown => logOfBase(x, base),
  // A bigint operand is exact, so it takes the BigNumber rows, as `log(bigint)` does. Without
  // these rows the bigint converts to a Fraction and meets the Fraction guard above (a
  // conversion outranks an `any` parameter, so the other operand is named here).
  'bigint, number | bigint | BigNumber': (
    x: bigint,
    base: number | bigint | BigNumber
  ): BigNumber | Complex =>
    logOfReals(
      BigNumber.fromBigInt(x),
      typeof base === 'bigint' ? BigNumber.fromBigInt(base) : base
    ),
  'number | BigNumber, bigint': (x: number | BigNumber, base: bigint): BigNumber | Complex =>
    logOfReals(x, BigNumber.fromBigInt(base)),
  'Complex, bigint': (x: Complex, base: bigint): unknown => logOfBase(x, base),
  'bigint, Complex': (x: bigint, base: Complex): unknown => logOfBase(x, base),
  // Float64Array log (synchronous)
  Float64Array: (a: Float64Array): Float64Array => f64UnaryDispatched(a, 'log', (x) => Math.log(x)),
  'Array | Matrix': unaryCollection({
    real: Math.log,
    wasmKernel: 'log',
    inRealDomain: staysRealLog,
  }),
});
const publicLog = typedLog as PublicLog;
export { publicLog as log };

/**
 * Base-10 logarithm
 */
export const log10 = mathTyped('log10', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: f64): f64 | Complex => log10Real(a),
  Complex: (a: Complex): Complex => a.log().divide(Complex.fromNumber(Math.LN10)),
  BigNumber: (a: BigNumber): BigNumber | Complex => logBigNumberScaled(a, 'log10', Math.LN10),
  Unit: (a: UnitInstance): f64 | Complex | BigNumber =>
    logFromDimensionlessUnit('log10', a, (v) => log10(v as f64)),

  // Float64Array log10 (synchronous)
  Float64Array: (a: Float64Array): Float64Array =>
    f64UnaryDispatched(a, 'log10', (x) => Math.log10(x)),
  'Array | Matrix': unaryCollection({
    real: Math.log10,
    wasmKernel: 'log10',
    inRealDomain: staysRealLog,
  }),
}) as PublicLog10;

/**
 * Base-2 logarithm
 */
export const log2 = mathTyped('log2', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: f64): f64 | Complex => log2Real(a),
  Complex: (a: Complex): Complex => a.log().divide(Complex.fromNumber(Math.LN2)),
  BigNumber: (a: BigNumber): BigNumber | Complex => logBigNumberScaled(a, 'log2', Math.LN2),
  Unit: (a: UnitInstance): f64 | Complex | BigNumber =>
    logFromDimensionlessUnit('log2', a, (v) => log2(v as f64)),

  // Float64Array log2 (synchronous)
  Float64Array: (a: Float64Array): Float64Array =>
    f64UnaryDispatched(a, 'log2', (x) => Math.log2(x)),
  'Array | Matrix': unaryCollection({
    real: Math.log2,
    wasmKernel: 'log2',
    inRealDomain: staysRealLog,
  }),
});

/**
 * log(1 + x) with higher precision for small x
 */
export const log1p = mathTyped('log1p', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: f64): f64 | Complex => log1pReal(a),
  Complex: (a: Complex): Complex => new Complex(a.re + 1, a.im).log(),
  BigNumber: (a: BigNumber): BigNumber | Complex => log1pBigNumberWith(a, isPredictableMode()),
  Unit: (a: UnitInstance): f64 | Complex | BigNumber =>
    logFromDimensionlessUnit('log1p', a, (v) => log1p(v as f64)),

  // Float64Array log1p (synchronous)
  Float64Array: (a: Float64Array): Float64Array =>
    f64UnaryDispatched(a, 'log1p', (x) => Math.log1p(x)),
  'Array | Matrix': unaryCollection({
    real: Math.log1p,
    wasmKernel: 'log1p',
    inRealDomain: staysRealLog1p,
  }),
  'any, any': mathTyped.referToSelf(
    (self) => (value: unknown, base: unknown) =>
      (factoryScope.divideScalar as ScalarOp)(self(value), typedLog(base))
  ),
});

/**
 * exp(x) - 1 with higher precision for small x
 */
export const expm1 = mathTyped('expm1', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  Complex: (a: Complex): Complex => (factoryScope.expm1 as (value: Complex) => Complex)(a),
  number: (a: f64): f64 => Math.expm1(a),
  // The method keeps a small argument: exp(x) - 1 rounds it to 0 (#1166).
  BigNumber: (a: BigNumber): BigNumber => a.expm1(),

  // Float64Array expm1 (synchronous)
  Float64Array: (a: Float64Array): Float64Array =>
    f64UnaryDispatched(a, 'expm1', (x) => Math.expm1(x)),
  'Array | Matrix': unaryCollection({ real: Math.expm1, wasmKernel: 'expm1' }),
});
