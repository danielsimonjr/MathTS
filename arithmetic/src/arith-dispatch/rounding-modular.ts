import {
  type f64,
  type i64,
  type ScalarOp,
  modForNumberPath,
  scalarCollectionSignatures,
  modKernels,
} from './arithmetic-helpers.js';
import { buildBinaryCollectionRows } from '../ufuncs/helpers.js';
import {
  DimensionError,
  bigintToNumber,
  gcdBigInt,
  roundNumberTol,
  ROUND_DECIMALS_NOT_INTEGER,
} from '@danielsimonjr/mathts-core/internal';
import {
  atWorkPrecision,
  flooredModSnappedBigNumber,
  pNormSumInRange,
} from '@danielsimonjr/mathts-core/factory-substrate';
import {
  collectionSize,
  f64Unary,
  mapEachLeaf,
  mapEachLeafOfSecond,
  unaryCollection,
  collectionBinaryRows,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  factoryScope,
  fractionGcd,
  fractionLcm,
  euclidSnap,
  modWithFloor,
  factorySignatures,
  liveConfig,
} from './dependencies.js';
import {
  mathTyped,
  Complex,
  Fraction,
  BigNumber,
  Unit as CoreUnit,
  isUnit,
  pairwiseSum,
  norm2,
  SQUARES_SAFE_MIN,
  round as coreRound,
  fix as coreFix,
  type UnitInstance as Unit,
  type TypedFunction,
} from '@danielsimonjr/mathts-core';
import { singularValues } from '@danielsimonjr/mathts-matrix';
import {
  roundBigNumberLive,
  roundNumberLive,
  floorNumberSnapped,
  ceilNumberSnapped,
  fixNumberSnapped,
  snappedNumbersOfCall,
  floorBigNumberSnapped,
  ceilBigNumberSnapped,
  directedDecimalRows,
  DIRECTED_FACTORY_KEYS,
  FIX_FACTORY_KEYS,
  assertIntegerDecimals,
} from './exp-log.js';

// =============================================================================
// Rounding Operations
// =============================================================================

/** `u` without its value: the unit in which a one-argument rounding of `u` works. */
function unitAsWritten(u: Unit, fn: string): Unit {
  if (u.value == null) throw new TypeError(`${fn}: the unit has no value`);
  const target = u.clone();
  target.value = null;
  target.clearExactSI();
  return target;
}

/**
 * The one-argument row of a rounding function for a Unit (Mathcad): round the number that the
 * unit is written with, so `floor(5.7 m)` is `5 m` and `floor(570 cm)` is `570 cm`. mathjs has no
 * such row; compat builds its rounding functions from the factories, which do not have it.
 */
function roundUnitAsWritten(fn: string): Record<string, unknown> {
  return {
    Unit: mathTyped.referToSelf(
      (self) =>
        (u: Unit): unknown =>
          (self as (x: Unit, target: Unit) => unknown)(u, unitAsWritten(u, fn))
    ),
  };
}

/**
 * Round to a decimal count (default 0), with the tie rule of mathjs 15.2.0 for each type (#996):
 * a number and a BigNumber round a tie away from zero, after a snap to the live `relTol`
 * (`round(-2.5)` is -3, `round(1.005, 2)` is 1.01); a Fraction rounds it toward +Infinity
 * (fraction.js); a Complex rounds each part toward +Infinity (complex.js).
 */
export const round = mathTyped('round', {
  ...roundUnitAsWritten('round'),
  bigint: (a: bigint): bigint => a,
  'bigint, number | BigNumber | bigint': (a: bigint): bigint => a,
  number: (a: f64): f64 => roundNumberLive(a, 0),
  Fraction: (a: Fraction): Fraction => coreRound(a) as Fraction,
  BigNumber: (a: BigNumber): BigNumber => roundBigNumberLive(a, 0),
  Complex: (a: Complex): Complex => coreRound(a) as Complex,
  'number, number': (a: f64, decimals: f64): f64 => roundNumberLive(a, decimals),
  'BigNumber, number': (a: BigNumber, decimals: f64): BigNumber => roundBigNumberLive(a, decimals),
  'BigNumber, BigNumber': (a: BigNumber, decimals: BigNumber): BigNumber => {
    if (!decimals.isInteger()) throw new TypeError(ROUND_DECIMALS_NOT_INTEGER);
    return roundBigNumberLive(a, decimals.toNumber());
  },
  // Without this row the Complex and Fraction rows below take `round(2.55, bignumber(1))`,
  // because the number converts to Complex before it converts to BigNumber.
  'number, BigNumber': (a: f64, decimals: BigNumber): BigNumber => {
    if (!decimals.isInteger()) throw new TypeError(ROUND_DECIMALS_NOT_INTEGER);
    return roundBigNumberLive(BigNumber.fromNumber(a), decimals.toNumber());
  },
  'Fraction, number': (a: Fraction, decimals: f64): Fraction => a.round(decimals),
  'Fraction, BigNumber': (a: Fraction, decimals: BigNumber): Fraction => {
    if (!decimals.isInteger()) throw new TypeError(ROUND_DECIMALS_NOT_INTEGER);
    return a.round(decimals.toNumber());
  },
  'Complex, number': (a: Complex, decimals: f64): Complex => {
    assertIntegerDecimals(decimals);
    return a.round(decimals);
  },
  'Complex, BigNumber': (a: Complex, decimals: BigNumber): Complex => {
    if (!decimals.isInteger()) throw new TypeError(ROUND_DECIMALS_NOT_INTEGER);
    return a.round(decimals.toNumber());
  },

  // Float64Array round, synchronous. Each element takes the 'number' overload (so -0 gives 0);
  // the config is read once per call.
  Float64Array: (a: Float64Array): Float64Array => {
    const { relTol, absTol } = liveConfig();
    return f64Unary(a, (x) => roundNumberTol(x, 0, relTol, absTol));
  },
  // An Array or a Matrix copies a zero element as it is: mathjs maps them with
  // `deepMap(x, self, true)`, whose callback is `x === 0 ? x : self(x)`. So `round([-0])` is
  // `[-0]`, and the scalar `round(-0)` is 0. `Math.round` gave -0 here before #996.
  'Array | Matrix': unaryCollection({
    real: (x: f64): f64 => (x === 0 ? x : roundNumberLive(x, 0)),
  }),
  // A decimal count with a collection maps the scalar rows over the leaves, as mathjs does
  // (`matAlgo14xDs` and `matAlgo11xS0s` call the scalar function). A zero leaf goes through the
  // scalar row here, so `round([-0], 2)` is `[0]`, as in mathjs.
  'Array | Matrix, number | BigNumber': mapEachLeaf((self, x, n) => self(x, n)),
  'Array | Matrix | Unit, Unit': (value: unknown, target: Unit): unknown =>
    (factoryScope.round as ScalarOp)(value, target),
  'Array | Matrix | Unit, number | BigNumber, Unit': (
    value: unknown,
    decimals: number | BigNumber,
    target: Unit
  ): unknown =>
    (factoryScope.round as (x: unknown, n: number | BigNumber, unit: Unit) => unknown)(
      value,
      decimals,
      target
    ),
  'number | bigint | BigNumber | Fraction | Complex, Array | Matrix': mapEachLeafOfSecond(
    (self, x, n) => self(x, n)
  ),
});

/**
 * Floor (round down)
 */
export const floor = mathTyped('floor', {
  // A number and a BigNumber snap to an integer within the live tolerance (mathjs parity). A
  // Fraction is exact, and a Complex does not snap in mathjs.
  number: floorNumberSnapped,
  Fraction: (a: Fraction): Fraction => a.floor(),
  BigNumber: floorBigNumberSnapped,
  Complex: (a: Complex): Complex => new Complex(Math.floor(a.re), Math.floor(a.im)),

  // Float64Array floor (synchronous)
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, snappedNumbersOfCall('floor')),
  'Array | Matrix': unaryCollection({
    real: floorNumberSnapped,
    realOfCall: () => snappedNumbersOfCall('floor'),
  }),
  ...directedDecimalRows('floor'),
  ...roundUnitAsWritten('floor'),
  ...factorySignatures('floor', DIRECTED_FACTORY_KEYS),
});

/**
 * Ceiling (round up)
 */
export const ceil = mathTyped('ceil', {
  number: ceilNumberSnapped,
  Fraction: (a: Fraction): Fraction => a.ceil(),
  BigNumber: ceilBigNumberSnapped,
  Complex: (a: Complex): Complex => new Complex(Math.ceil(a.re), Math.ceil(a.im)),

  // Float64Array ceil (synchronous)
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, snappedNumbersOfCall('ceil')),
  'Array | Matrix': unaryCollection({
    real: ceilNumberSnapped,
    realOfCall: () => snappedNumbersOfCall('ceil'),
  }),
  ...directedDecimalRows('ceil'),
  ...roundUnitAsWritten('ceil'),
  ...factorySignatures('ceil', DIRECTED_FACTORY_KEYS),
});

/**
 * Truncate (round toward zero)
 */
export const fix = mathTyped('fix', {
  number: fixNumberSnapped,
  // Fraction and Complex DELEGATE to core's scalar `fix` (truncate toward zero: floor for
  // non-negative, ceil for negative). Removes the duplicated policy. A BigNumber takes the
  // snapped floor or ceiling, as mathjs does.
  Fraction: (a: Fraction): Fraction => coreFix(a) as Fraction,
  BigNumber: (a: BigNumber): BigNumber =>
    a.isNegative() ? ceilBigNumberSnapped(a) : floorBigNumberSnapped(a),
  Complex: (a: Complex): Complex => coreFix(a) as Complex,

  // Float64Array fix, synchronous (the 'number' overload on each element)
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, snappedNumbersOfCall('fix')),
  'Array | Matrix': unaryCollection({
    real: fixNumberSnapped,
    realOfCall: () => snappedNumbersOfCall('fix'),
  }),
  ...directedDecimalRows('fix'),
  ...roundUnitAsWritten('fix'),
  ...factorySignatures('fix', FIX_FACTORY_KEYS),
});

// =============================================================================
// Modular Operations
// =============================================================================

/** The scalar types of `mod`. Each one combines with an Array or a matrix. */
const MOD_SCALAR_TYPES = ['number', 'bigint', 'Fraction', 'BigNumber'] as const;

/**
 * Modulo operation. The result has the sign of the divisor. A zero divisor returns the dividend
 * (mathjs rule, #923).
 *
 * An Array or a matrix applies the rule to each element, as `add` and `subtract` do. The
 * operands are two collections of the same shape, or a collection and a scalar in either order
 * (`mod([10, 20], 0)` is `[10, 20]`). A matrix operand gives a matrix: dense unless an operand is
 * sparse. The operands do not broadcast: arrays of different lengths throw a `RangeError`.
 *
 * Two Units of one dimension give a Unit in the unit of the dividend (Mathcad `mod`):
 * `mod(5 m, 300 cm)` is `2 m`. mathjs has no Unit row, and compat (built from the factory) has none.
 */
function modBigintCanonical(x: i64, y: i64): i64 {
  if (y === 0n) return x;
  const m = x % y;
  return m !== 0n && m < 0n !== y < 0n ? m + y : m;
}

export const mod = mathTyped('mod', {
  // The kernel is shared with the factory `mod`: exact for two integers, else the mathjs
  // formula with the snapped floor.
  'number, number': (a: f64, b: f64): f64 => modWithFloor(a, b, floorNumberSnapped),
  'bigint, bigint': (a: i64, b: i64): i64 => modBigintCanonical(a, b),
  'number, bigint': (n: f64, b: i64): i64 | f64 =>
    Number.isInteger(n)
      ? modBigintCanonical(BigInt(n), b)
      : modWithFloor(n, bigintToNumber(b), floorNumberSnapped),
  'bigint, number': (b: i64, n: f64): i64 | f64 =>
    Number.isInteger(n)
      ? modBigintCanonical(b, BigInt(n))
      : modWithFloor(bigintToNumber(b), n, floorNumberSnapped),
  'Fraction, Fraction': (a: Fraction, b: Fraction): Fraction => (b.isZero() ? a : a.mod(b)),
  // The floored remainder of the BigNumber, with the snapped floor of the number kernel.
  'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): BigNumber =>
    flooredModSnappedBigNumber(a, b, floorBigNumberSnapped),

  'Unit, Unit': mathTyped.referToSelf((self) => (a: Unit, b: Unit): Unit => {
    const unit = unitAsWritten(a, 'mod');
    unitAsWritten(b, 'mod');
    if (!a.equalBase(b)) {
      throw new DimensionError(
        `mod: incompatible units (${a.formatUnits()} vs ${b.formatUnits()})`
      );
    }
    const rest = (self as ScalarOp)(a.toNumeric(unit), b.toNumeric(unit));
    return new CoreUnit(rest as number | BigNumber | Fraction, unit);
  }),
  'Array, Array': modKernels.array,
  'DenseMatrix, DenseMatrix': modKernels.matrix,
  'SparseMatrix, SparseMatrix': modKernels.matrix,
  'DenseMatrix, SparseMatrix': modKernels.matrix,
  'SparseMatrix, DenseMatrix': modKernels.matrix,
  'Array, DenseMatrix': modKernels.matrix,
  'DenseMatrix, Array': modKernels.matrix,
  'Array, SparseMatrix': modKernels.matrix,
  'SparseMatrix, Array': modKernels.matrix,
  ...scalarCollectionSignatures(
    { scalarFirst: modKernels, collectionFirst: modKernels },
    MOD_SCALAR_TYPES
  ),
});

function floorDivideNumber(a: f64, b: f64): f64 {
  if (b === 0 || !Number.isFinite(a) || !Number.isFinite(b)) {
    if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
    if (b === 0) return a === 0 ? NaN : Math.floor(a / b);
    if (!Number.isFinite(a)) return NaN;
    if (a === 0) return a / b;
    return a > 0 === b > 0 ? 0 : -1;
  }
  // a − mod(a, b) is a multiple of b; its quotient is an integer up to rounding.
  return Math.round((a - modWithFloor(a, b, floorNumberSnapped)) / b);
}

function floorDivideBigint(a: i64, b: i64): i64 {
  if (b === 0n) throw new RangeError('floorDivide: division by zero');
  const q = a / b;
  return a % b !== 0n && a < 0n !== b < 0n ? q - 1n : q;
}

const floorDivideHolder: { fn?: ScalarOp } = {};

/**
 * Floored integer division: the largest integer q with q·b ≤ a for b > 0 (the smallest with
 * q·b ≥ a for b < 0), so that `a = floorDivide(a, b) * b + mod(a, b)` with the floored `mod`
 * (the sign of the divisor). Supports scalars, `Float64Array`, `Array`, and `Matrix` operands
 * with NumPy-style broadcasting. A zero divisor: a RangeError for bigints, Infinity/NaN for numbers.
 *
 * @example
 * floorDivide(7n, 2n)   // 3n
 * floorDivide(-7n, 2n)  // -4n
 * floorDivide(7, -2)    // -4
 */
export const floorDivide = mathTyped('floorDivide', {
  'number, number': (a: f64, b: f64): f64 => floorDivideNumber(a, b),
  'bigint, bigint': (a: i64, b: i64): i64 => floorDivideBigint(a, b),
  'number, bigint': (n: f64, b: i64): i64 | f64 =>
    Number.isInteger(n) ? floorDivideBigint(BigInt(n), b) : floorDivideNumber(n, bigintToNumber(b)),
  'bigint, number': (b: i64, n: f64): i64 | f64 =>
    Number.isInteger(n) ? floorDivideBigint(b, BigInt(n)) : floorDivideNumber(bigintToNumber(b), n),
  'Fraction, Fraction': (a: Fraction, b: Fraction): Fraction => a.divide(b).floor(),
  'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): BigNumber => a.div(b).floor(),
  ...buildBinaryCollectionRows(floorDivideHolder, floorDivideNumber, MOD_SCALAR_TYPES),
});
floorDivideHolder.fn = floorDivide as ScalarOp;
modForNumberPath.fn = mod;

/**
 * These are the call signatures of `gcd`. Each signature returns the type of its arguments: two
 * or more values of one type.
 */
interface GcdOverloads {
  (a: number, b: number, ...rest: number[]): number;
  (a: bigint, b: bigint, ...rest: bigint[]): bigint;
  (a: BigNumber, b: BigNumber, ...rest: BigNumber[]): BigNumber;
  (a: Fraction, b: Fraction, ...rest: Fraction[]): Fraction;
}

/** The scalar and collection types accepted by variadic gcd and lcm. */
const GCD_OPERANDS = 'number | bigint | BigNumber | Fraction | Matrix | Array';

/**
 * The signature of `gcd` and `lcm` for three or more values: the function folds over the values
 * from left to right. The typed function passes the values after the second one as an array.
 */
const variadicGcdSignature = () =>
  mathTyped.referToSelf((self) => (a: unknown, b: unknown, rest: unknown[]) => {
    const pair = self as (x: unknown, y: unknown) => unknown;
    let result = pair(a, b);
    for (const value of rest) result = pair(result, value);
    return result;
  });

/** `gcd` with its precise call signatures. `gcd` is still a `TypedFunction`. */
export type GcdFunction = GcdOverloads & TypedFunction;

/**
 * Greatest common divisor
 */
export const gcd: GcdFunction = mathTyped('gcd', {
  ...collectionBinaryRows('gcd'),
  'number, number': (a: f64, b: f64): f64 => {
    if (!Number.isInteger(a) || !Number.isInteger(b)) {
      throw new Error('Parameters in function gcd must be integer numbers');
    }
    return euclidSnap(a, b, Math.floor);
  },
  'bigint, bigint': (a: i64, b: i64): i64 => gcdBigInt(a, b),
  'Fraction, Fraction': fractionGcd,
  'Fraction, number': (a: Fraction, b: f64): Fraction => fractionGcd(a, Fraction.fromNumber(b)),
  'number, Fraction': (a: f64, b: Fraction): Fraction => fractionGcd(Fraction.fromNumber(a), b),
  [`${GCD_OPERANDS}, ${GCD_OPERANDS}, ...${GCD_OPERANDS}`]: variadicGcdSignature(),
  'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): BigNumber => {
    // NaN, Infinity and a fraction have no integer gcd. The loop below never ends on them.
    if (!a.isInteger() || !b.isInteger()) {
      throw new Error('Parameters in function gcd must be integer numbers');
    }
    let x = a.abs();
    let y = b.abs();
    while (!y.isZero()) {
      const t = y;
      y = x.mod(y);
      x = t;
    }
    return x;
  },
  // The gcd of the entries of a vector, as in mathjs. A matrix of two or more dimensions throws.
  'Array | Matrix': mathTyped.referToSelf((self) => (input: unknown[] | { toArray(): unknown }) => {
    const v = (Array.isArray(input) ? input : input.toArray()) as unknown[];
    if (v.length === 0) throw new TypeError('gcd: expects at least one value');
    if (v.some(Array.isArray)) throw new TypeError('gcd: expects a vector (1-D), not a matrix');
    return v.reduce((acc, x) => (self as (a: unknown, b: unknown) => unknown)(acc, x));
  }),
}) as GcdFunction;

/**
 * Least common multiple
 */
export const lcm = mathTyped('lcm', {
  ...collectionBinaryRows('lcm'),
  'number, number': (a: f64, b: f64): f64 => {
    if (!Number.isInteger(a) || !Number.isInteger(b)) {
      throw new Error('Parameters in function lcm must be integer numbers');
    }
    const g = gcd(a, b);
    return g === 0 ? 0 : Math.abs(a * b) / g;
  },
  'bigint, bigint': (a: i64, b: i64): i64 => {
    const g = gcd(a, b);
    if (g === 0n) return 0n;
    const absA = a < 0n ? -a : a;
    const absB = b < 0n ? -b : b;
    return (absA * absB) / g;
  },
  'Fraction, Fraction': fractionLcm,
  'Fraction, number': (a: Fraction, b: f64): Fraction => fractionLcm(a, Fraction.fromNumber(b)),
  'number, Fraction': (a: f64, b: Fraction): Fraction => fractionLcm(Fraction.fromNumber(a), b),
  [`${GCD_OPERANDS}, ${GCD_OPERANDS}, ...${GCD_OPERANDS}`]: variadicGcdSignature(),
  'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): BigNumber => {
    if (!a.isInteger() || !b.isInteger()) {
      throw new Error('Parameters in function lcm must be integer numbers');
    }
    const g = gcd(a, b);
    if (g.isZero()) return BigNumber.fromNumber(0);
    // The product rounds to the precision (#1118). With the digits of a and b together, the
    // product and the quotient are exact, and the result rounds one time.
    return atWorkPrecision(BigNumber, a.e + b.e + 4, () => a.abs().multiply(b.abs()).divide(g));
  },
});

/**
 * Vector/array norm (Euclidean norm by default). The Float64Array signature is synchronous.
 */
/** Is `arr` a 2-D (matrix) array rather than a flat vector? */
function is2DArray(arr: unknown[]): boolean {
  return Array.isArray(arr[0]);
}

/**
 * The largest (`max` true) or the smallest absolute value of `arr`, as `Math.max` / `Math.min`
 * of the absolute values (a NaN gives NaN; an empty list gives -Infinity / Infinity). A loop, not
 * a spread: a spread of a long list overflows the call stack.
 */
function extremeAbs(arr: readonly f64[], max: boolean): f64 {
  let m = max ? -Infinity : Infinity;
  for (const x of arr) {
    const a = Math.abs(x);
    if (a !== a) return NaN;
    if (max ? a > m : a < m) m = a;
  }
  return m;
}

/** Vector p-norm (`p` defaults to 2). */
function vectorNorm(arr: f64[], p: f64 = 2): f64 {
  if (p === Infinity || p === -Infinity) return extremeAbs(arr, p > 0);
  if (p === 0) return arr.filter((x) => x !== 0).length;

  // 2-norm via LAPACK's dnrm2 scaling, NOT `sqrt(sum(x*x))`.
  //
  // Squaring before adding dies well inside the representable range:
  //   norm([1e200 x 4])  -> Infinity   (the true answer, 2e200, is representable)
  //   norm([1e-200 x 4]) -> 0          (silently wrong, which is worse than Infinity)
  // NumPy has this bug too — `np.linalg.norm([1e200]*4)` is `inf`. We don't.
  if (p === 2) return norm2(arr);

  // General p-norm: still accumulate PAIRWISE so the sum does not drift as O(n)*eps.
  const terms = new Array<f64>(arr.length);
  for (let i = 0; i < arr.length; i++) terms[i] = Math.pow(Math.abs(arr[i]), p);
  const sum = pairwiseSum(terms);
  const plain = Math.pow(sum, 1 / p);
  return p === 1 || pNormSumInRange(sum) ? plain : scaledPNorm(arr, p, terms, plain);
}

/**
 * The p-norm of `arr` when the plain sum of p-th powers is out of range. It is a function of its
 * own so that `vectorNorm`, the path of every in-range call, stays small.
 */
function scaledPNorm(arr: f64[], p: f64, terms: f64[], plain: f64): f64 {
  // A sum of p-th powers can overflow or underflow when the norm is in range (#1255). Then the
  // norm is m * norm(x / m, p). The scale m is max(abs(x)) for a positive p and min(abs(x)) for a
  // negative p, so each scaled term is at most 1. A NaN, an infinite or a zero scale keeps `plain`.
  let m = p > 0 ? 0 : Infinity;
  for (let i = 0; i < arr.length; i++) {
    const a = Math.abs(arr[i]);
    if (Number.isNaN(a)) return plain;
    if (p > 0 ? a > m : a < m) m = a;
  }
  if (!Number.isFinite(m) || m === 0) return plain;
  for (let i = 0; i < arr.length; i++) terms[i] = Math.pow(Math.abs(arr[i]) / m, p);
  return m * Math.pow(pairwiseSum(terms), 1 / p);
}

/**
 * Matrix norm of a 2-D array. Supports Frobenius (`'fro'`/`'frobenius'`), the
 * max-column-sum 1-norm, the max-row-sum ∞-norm, and the spectral 2-norm (largest
 * singular value). The 2-norm is the default, as in mathjs.
 */
function matrixNorm(data: f64[][], p: f64 | string = 2): f64 {
  const rows = data.length;
  const cols = rows > 0 ? data[0].length : 0;
  if (p === 'fro' || p === 'frobenius') {
    let s = 0;
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) s += data[i][j] * data[i][j];
    // The sum of squares overflows above about 1e154 and loses its digits below about
    // 1e-150 (#1104), and it is NaN for an infinite entry with a NaN entry. Then the scaled norm
    // is returned; `norm2` also applies the IEEE rule to a non-finite entry (#1259).
    if (s >= SQUARES_SAFE_MIN && s < Infinity) return Math.sqrt(s);
    return norm2(data.flat());
  }
  if (p === 1) {
    let max = 0;
    for (let j = 0; j < cols; j++) {
      let s = 0;
      for (let i = 0; i < rows; i++) s += Math.abs(data[i][j]);
      if (s > max) max = s;
    }
    return max;
  }
  if (p === Infinity || p === 'inf') {
    let max = 0;
    for (let i = 0; i < rows; i++) {
      let s = 0;
      for (let j = 0; j < cols; j++) s += Math.abs(data[i][j]);
      if (s > max) max = s;
    }
    return max;
  }
  if (p === -1) {
    let min = Infinity;
    for (let j = 0; j < cols; j++) {
      let s = 0;
      for (let i = 0; i < rows; i++) s += Math.abs(data[i][j]);
      if (s < min) min = s;
    }
    return min;
  }
  if (p === -Infinity || p === '-inf') {
    let min = Infinity;
    for (let i = 0; i < rows; i++) {
      let s = 0;
      for (let j = 0; j < cols; j++) s += Math.abs(data[i][j]);
      if (s < min) min = s;
    }
    return min;
  }
  if (p === 2 || p === -2 || p === 'nuc') {
    let nan = false;
    for (const row of data) {
      for (const x of row) {
        if (x === Infinity || x === -Infinity) return Infinity;
        if (Number.isNaN(x)) nan = true;
      }
    }
    if (nan) return NaN;
    const sv = singularValues(data);
    if (sv.length === 0) return 0;
    if (p === 'nuc') return pairwiseSum(sv);
    return p === 2 ? sv[0] : sv[sv.length - 1];
  }
  throw new Error(
    `Unsupported matrix norm p=${String(p)} (use 'fro', 'nuc', 1, -1, 2, -2, Infinity, or -Infinity)`
  );
}

/** True when every leaf of a 1-D or 2-D array is a number. */
function isNumberArrayDeep(arr: readonly unknown[]): boolean {
  return arr.every((x) =>
    Array.isArray(x) ? x.every((y) => typeof y === 'number') : typeof x === 'number'
  );
}

/**
 * The norm of an array with exact entries, by the factory norm, which keeps a BigNumber result
 * at the configured precision (#1043). The factory is read at call time from `factoryScope`.
 */
function exactNorm(arr: unknown[], p?: number | string): unknown {
  const factoryNorm = factoryScope.norm as ((x: unknown, p?: unknown) => unknown) | undefined;
  if (factoryNorm === undefined) throw new Error('norm: the factory norm is not loaded');
  return p === undefined ? factoryNorm(arr) : factoryNorm(arr, p);
}

function isUnitValue(x: unknown): x is Unit {
  return isUnit(x);
}

/** True when any leaf of a 1-D or 2-D array is a Unit. */
function hasUnitLeaf(arr: readonly unknown[]): boolean {
  for (let i = 0; i < arr.length; i++) {
    const entry = arr[i];
    if (Array.isArray(entry)) {
      if (hasUnitLeaf(entry)) return true;
    } else if (isUnit(entry)) {
      return true;
    }
  }
  return false;
}

/**
 * Norm of a 1-D vector or 2-D matrix whose entries are compatible Units.
 * Converts all entries to the unit of the first element, delegates to `arrayNorm`,
 * and re-attaches that unit (except for the dimensionless 0-norm or dimensionless units).
 */
function unitArrayNorm(arr: unknown[], p?: f64 | string): unknown {
  const is2D = is2DArray(arr);
  if (is2D && (arr[0] as unknown[]).length === 0) {
    throw new RangeError('Invalid matrix dimensions');
  }

  let baseUnit: Unit | null = null;
  const convertLeaf = (entry: unknown): unknown => {
    if (!isUnitValue(entry)) {
      throw new TypeError('norm: cannot mix Unit and non-Unit values');
    }
    if (entry.value === null || entry.value === undefined) {
      throw new TypeError(`norm: cannot compute norm of a valueless unit (${entry.toString()})`);
    }
    if (baseUnit === null) {
      const copy = entry.clone();
      copy.value = null;
      copy.clearExactSI();
      baseUnit = copy;
    } else if (!entry.equalBase(baseUnit)) {
      throw new DimensionError(
        `norm: incompatible units (${entry.formatUnits()} vs ${baseUnit.formatUnits()})`
      );
    }
    return entry.toNumeric(baseUnit);
  };

  const converted: unknown[] = is2D
    ? arr.map((row) => {
        if (!Array.isArray(row)) {
          throw new TypeError('norm: ragged matrix rows are not supported');
        }
        return row.map(convertLeaf);
      })
    : arr.map(convertLeaf);

  const magnitude = arrayNorm(converted, p);
  if (!is2D && p === 0) return magnitude;
  if (baseUnit === null) return magnitude;
  if (typeof magnitude === 'number' && !Number.isFinite(magnitude)) return magnitude;
  const wrapped = new CoreUnit(magnitude as number | BigNumber | Fraction | Complex, baseUnit);
  if (wrapped.hasBase('NONE')) {
    return typeof wrapped.value === 'number' ? wrapped.value : Number(wrapped.value);
  }
  return wrapped;
}

/** Normalize a single axis index into `[0, ndim)`. */
function resolveNormAxis(axis: number, ndim: number): number {
  const a = axis < 0 ? axis + ndim : axis;
  if (!Number.isInteger(a) || a < 0 || a >= ndim) {
    throw new RangeError(`norm: axis ${axis} is out of bounds for array of dimension ${ndim}`);
  }
  return a;
}

/** Compute axis-aware norm on a 1-D or 2-D array (NumPy `axis` / `keepdims` semantics). */
function axisArrayNorm(
  arr: unknown[],
  p: f64 | string | undefined,
  axis: number | number[] | undefined,
  keepdims: boolean
): unknown {
  if (axis === undefined) {
    const val = arrayNorm(arr, p);
    if (!keepdims) return val;
    return is2DArray(arr) ? [[val]] : [val];
  }
  if (Array.isArray(axis)) {
    if (axis.length === 1) return axisArrayNorm(arr, p, axis[0], keepdims);
    if (axis.length === 2 && is2DArray(arr)) {
      const a0 = resolveNormAxis(axis[0], 2);
      const a1 = resolveNormAxis(axis[1], 2);
      if (a0 === a1) throw new RangeError('norm: duplicate axis');
      const mat =
        a0 === 0 ? arr : (arr[0] as unknown[]).map((_, j) => arr.map((r) => (r as unknown[])[j]));
      const val = arrayNorm(mat, p);
      return keepdims ? [[val]] : val;
    }
    throw new RangeError('norm: invalid axis tuple for array');
  }
  if (!is2DArray(arr)) {
    resolveNormAxis(axis, 1);
    const val = arrayNorm(arr, p);
    return keepdims ? [val] : val;
  }
  const ax = resolveNormAxis(axis, 2);
  const rows = arr as unknown[][];
  const m = rows.length;
  const n = rows[0].length;
  if (ax === 1) {
    const out = rows.map((row) => arrayNorm(row, p));
    return keepdims ? out.map((v) => [v]) : out;
  }
  const out: unknown[] = [];
  for (let j = 0; j < n; j++) {
    const col: unknown[] = new Array(m);
    for (let i = 0; i < m; i++) col[i] = rows[i][j];
    out.push(arrayNorm(col, p));
  }
  return keepdims ? [out] : out;
}

/** Parse `{ ord?, p?, axis?, keepdims? }` option object for `norm`. */
function optionsArrayNorm(arr: unknown[], opts: Record<string, unknown>): unknown {
  const ord = (opts.ord ?? opts.p) as f64 | string | undefined;
  const axis = opts.axis as number | number[] | undefined;
  const keepdims = Boolean(opts.keepdims);
  return axisArrayNorm(arr, ord, axis, keepdims);
}

/** The norm of a 1-D or 2-D array; see {@link norm}. */
function arrayNorm(arr: unknown[], p?: f64 | string): unknown {
  if (hasUnitLeaf(arr)) return unitArrayNorm(arr, p);
  if (!isNumberArrayDeep(arr)) return exactNorm(arr, p);
  if (is2DArray(arr)) {
    const rows = arr as f64[][];
    if (rows[0].length === 0) throw new RangeError('Invalid matrix dimensions');
    return matrixNorm(rows, p);
  }
  if (p === 'inf' || p === '-inf')
    return vectorNorm(arr as f64[], p === 'inf' ? Infinity : -Infinity);
  if (typeof p === 'string') return matrixNorm([arr as f64[]], p);
  return vectorNorm(arr as f64[], p);
}

function boxedNorm(m: { toArray(): unknown }, p?: number | string): unknown {
  const size = collectionSize(m);
  if (size.length === 2 && size.includes(0)) throw new RangeError('Invalid matrix dimensions');
  return arrayNorm(m.toArray() as unknown[], p);
}

export const norm = mathTyped('norm', {
  number: (a: f64): f64 => Math.abs(a),
  Complex: (a: Complex): f64 => a.abs(),
  BigNumber: (a: BigNumber): BigNumber => a.abs(),
  Unit: (a: Unit): Unit => {
    if (a.value === null || a.value === undefined) {
      throw new TypeError(`norm: cannot compute norm of a valueless unit (${a.toString()})`);
    }
    return a.abs();
  },

  // Array: a flat vector uses the vector norm; a 2-D array is a matrix, whose default is the
  // 2-norm (largest singular value), as in mathjs. An array with a BigNumber, Fraction or Complex
  // entry takes the exact factory norm (#1043). A matrix uses the same rows as its array.
  Array: (arr: unknown[]): unknown => arrayNorm(arr),
  'Array, number': (arr: unknown[], p: f64): unknown => arrayNorm(arr, p),
  'Array, string': (arr: unknown[], p: string): unknown => arrayNorm(arr, p),
  'Array, Object': (arr: unknown[], opts: Record<string, unknown>): unknown =>
    optionsArrayNorm(arr, opts),
  'Array, number | string, number | Array': (
    arr: unknown[],
    p: f64 | string,
    axis: number | number[]
  ): unknown => axisArrayNorm(arr, p, axis, false),
  'Array, number | string, number | Array, boolean': (
    arr: unknown[],
    p: f64 | string,
    axis: number | number[],
    keepdims: boolean
  ): unknown => axisArrayNorm(arr, p, axis, keepdims),
  'DenseMatrix | SparseMatrix': (m: { toArray(): unknown }): unknown => boxedNorm(m),
  'DenseMatrix | SparseMatrix, number | string': boxedNorm,
  'DenseMatrix | SparseMatrix, Object': (
    m: { toArray(): unknown },
    opts: Record<string, unknown>
  ): unknown => optionsArrayNorm(m.toArray() as unknown[], opts),

  // Float64Array norm (Euclidean), synchronous. The worker version is computePool.norm.
  Float64Array: (a: Float64Array): f64 => {
    // Scaled (LAPACK dnrm2), not `sqrt(sum(x*x))` — squaring before adding overflows to Infinity
    // around 1e200 and flushes to ZERO around 1e-200. See `norm2`.
    return norm2(a);
  },
});
