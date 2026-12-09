import { bigintToNumber } from '@danielsimonjr/mathts-core/internal';
import type { PublicSinh, PublicCosh, PublicTanh } from './public-type-exports.js';
/**
 * Typed Arithmetic Functions
 *
 * Polymorphic arithmetic operations using typed-function for runtime dispatch.
 * Supports Complex, Fraction, BigNumber, and Float64Array types.
 *
 * Every typed-function signature in this file is synchronous. Each Float64Array signature
 * returns a Float64Array (element-wise ops) or a number (reductions), not a Promise.
 * The standalone helpers matmul, transpose, matvec and outer are synchronous too. Some unary
 * ops use the WASM tier first after `loadWasm()` loads the tier.
 * For worker threads, use `ComputePool` or
 * `parallelMap` from `@danielsimonjr/mathts-parallel`.
 *
 * @packageDocumentation
 */

import {
  assertRectangular,
  collectionSize,
  isNumberMatrix,
  numberVector,
  sparseToArray,
  squareOrder,
  type SparseLike,
} from './number-matrix.js';
import { factoryScope } from '../factories/scope.js';
import {
  mathTyped,
  Complex,
  Fraction,
  BigNumber,
  Dual,
  DimensionMismatchError,
  extrema,
  isBigNumber,
  isFraction,
  isComplex,
} from '@danielsimonjr/mathts-core';
import { gcdBigInt } from '@danielsimonjr/mathts-core/internal';
import { multiplyMatrixEntries } from '../arithmetic/matrix-product.js';
import { fractionGcd, fractionLcm } from '../arithmetic/fraction-gcd.js';
import { euclidSnap } from './euclid.js';
import {
  f64Unary,
  f64UnaryDispatched,
  mapEachLeaf,
  mapEachLeafOfSecond,
  unaryCollection,
} from './f64-kernels.js';
import {
  pairwiseSum,
  pairwiseSumChecked,
  neumaierSum,
  norm2,
  pairwiseDot,
  pairwiseDotChecked,
  sumSquaredDeviations,
  sumSquaredDeviationsChecked,
  ROOT_SAFE_MIN,
  SQUARES_SAFE_MIN,
} from '@danielsimonjr/mathts-core';
import { rootOfSquaresLostDigits, rescaled } from '../utils/real-scale.js';
import {
  finiteNumbers,
  normalizationFromSecondArg,
  normalizationFromStringAndOptions,
  reduceNumericMatrix,
  type StatReduceOptions,
  type NumericVectorInput,
  type VarianceRequest,
} from '../statistics/numeric-data.js';
// Bucket-C "temperature split": rich-type (BigNumber/Fraction/Complex) POLICY cases
// delegate to core's oracle-pinned scalar primitives instead of re-implementing the
// policy here (where the copies had DIVERGED into three live bugs). Hot number/bigint
// cases stay inline below. A BigNumber method call dwarfs this cross-module call, so
// the delegation is perf-free (see the microbench in the dedup equivalence test).
import {
  pow as corePow,
  round as coreRound,
  fix as coreFix,
  equal as coreEqual,
} from '@danielsimonjr/mathts-core';
import { roundNumberTol, roundNumberWide } from '@danielsimonjr/mathts-core/internal';
// The Unit is now the single merged class; use its instance type in type position.
import type { UnitInstance as Unit, TypedFunction } from '@danielsimonjr/mathts-core';
import {
  DenseMatrix,
  SparseMatrix,
  backendManager,
  isDenseMatrix,
  isSparseMatrix,
  singularValues,
} from '@danielsimonjr/mathts-matrix';
import {
  BridgeDenseMatrix,
  BridgeSparseMatrix,
  boxedOfNative,
  denseOfSize,
  sparseOfSize,
} from '../factories/matrix-bridge.js';
import { createSelectedAdd } from '../arithmetic/selectedAdd.js';
import { createCompatSubtract } from '../arithmetic/subtract.js';
import { createSelectedMultiply } from '../arithmetic/selectedMultiply.js';
import { isUnit } from '../utils/is.js';
import { arraySize, broadcastTo } from '../utils/array.js';

import { computePool, ComputePool, matmulSequential } from '@danielsimonjr/mathts-parallel';
import { numericOperand, withBinaryScalarGuards } from './invalid-scalar-guards.js';
import { fractionAsNumberRow } from './exact-integers.js';
import { atWorkPrecision } from '../utils/bignumber/work-precision.js';
import { flooredModSnappedBigNumber } from '../utils/bignumber/floored-mod.js';
import { nearlyEqual as bigNearlyEqual } from '../utils/bignumber/nearlyEqual.js';
import {
  tolEqualBigNumber,
  tolEqualComplex,
  tolEqualNumber,
} from '../relational/live-tolerance.js';
import { snapBig, snapNumber } from '../arithmetic/snap-to-round.js';
import { modWithFloor } from '../arithmetic/mod-with-floor.js';
import { pNormSumInRange } from '../utils/bignumber-hypot.js';
import { assertAllocSize } from '../utils/limits.js';
import { divideInverse } from './divide-inverse.js';
import { assertInnerDimensions, sparseProduct } from './sparse-product.js';
import {
  collectionBinaryRows,
  unitSiValue,
  unitValuesCompare,
  unitsEqual,
} from './collection-binary.js';
import { exactReductions } from './exact-reductions.js';
import { deepMap } from '../utils/collection.js';
import { factoryImplementation, factorySignatures } from './factory-signatures.js';
import { matrixWithNumber, nativeRoundingResult } from './rounding-matrix-result.js';
import {
  ROUND_DECIMALS_NOT_INTEGER,
  roundBigNumberDecimals,
} from '../utils/bignumber/round-decimals.js';
import type {
  PublicAbs,
  PublicAdd,
  PublicExp,
  PublicLog,
  PublicLog10,
  PublicMean,
  PublicSqrt,
  PublicStd,
  PublicVariance,
} from './public-type-exports.js';
import {
  logReal,
  logRealBase,
  log10Real,
  log2Real,
  log1pReal,
  staysRealLog,
  staysRealLog1p,
  isPredictableMode,
  sqrtBigNumberWith,
  powBigNumberWith,
  logBigNumberWith,
  log1pBigNumberWith,
  liveConfig,
  sqrtReal,
  staysRealSqrt,
  powReal,
  nthRootReal,
} from './complex-promotion.js';
import { isEmpty2DSize, notSquareError } from '@danielsimonjr/mathts-core/internal';

// =============================================================================
// AssemblyScript-Compatible Type Aliases
// =============================================================================

/** 64-bit float (default for decimals) */
type f64 = number;

/** 32-bit signed integer */
type i32 = number;

/** 64-bit signed integer */
type i64 = bigint;

// =============================================================================
// Element-wise Array / Matrix helpers
// =============================================================================

/** A scalar binary operation applied at the leaves of an element-wise walk. */
type ScalarOp = (x: unknown, y: unknown) => unknown;

/**
 * Recursively apply `op` element-wise over two nested-array operands. When one
 * operand is a scalar (non-array) it broadcasts against the other. Same-length
 * arrays are required at every level; a mismatch throws (mathjs parity).
 */
function elementwise(op: ScalarOp, a: unknown, b: unknown): unknown {
  const aArr = Array.isArray(a);
  const bArr = Array.isArray(b);
  if (aArr && bArr) {
    if (a.length !== b.length) {
      throw new RangeError(
        `Dimension mismatch (${a.length} != ${b.length}) in element-wise operation`
      );
    }
    return a.map((x, i) => elementwise(op, x, b[i]));
  }
  if (aArr) return a.map((x) => elementwise(op, x, b));
  if (bArr) return b.map((y) => elementwise(op, a, y));
  return op(a, b);
}

type NumberBin = (a: number, b: number) => number;
const numberBinCache = new WeakMap<object, NumberBin>();

/**
 * Apply `f` element by element to two Float64Arrays of the same length.
 * The result is a new array; the inputs do not change. A length mismatch throws.
 */
function f64Binary(a: Float64Array, b: Float64Array, f: NumberBin): Float64Array {
  if (a.length !== b.length) {
    throw new RangeError(
      `Dimension mismatch (${a.length} != ${b.length}) in element-wise operation`
    );
  }
  const out = new Float64Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = f(a[i], b[i]);
  return out;
}

function getNumberBin(tf: object, fallback: ScalarOp): NumberBin {
  let f = numberBinCache.get(tf);
  if (!f) {
    let found: NumberBin | null = null;
    try {
      found = mathTyped.find(tf as Parameters<typeof mathTyped.find>[0], [
        'number',
        'number',
      ]) as NumberBin;
    } catch {
      found = null;
    }
    f = found ?? ((a, b) => fallback(a, b) as number);
    numberBinCache.set(tf, f);
  }
  return f;
}

function arrayAllNumbersFlat(a: unknown[]): boolean {
  for (let i = 0; i < a.length; i++) {
    if (typeof a[i] !== 'number') return false;
  }
  return true;
}

function arrayAllNumbersPair(a: unknown[], b: unknown[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (typeof a[i] !== 'number' || typeof b[i] !== 'number') return false;
  }
  return true;
}

/**
 * True when two Arrays have the same length and the same depth along their first-element
 * chain. Such a pair needs no broadcast: the walk of {@link elementwiseWalk} applies as it is.
 * The check allocates nothing, because `add([1, 2, 3], [4, 5, 6])` is a hot call.
 */
function sameLeadingShape(a: unknown[], b: unknown[]): boolean {
  let x: unknown = a;
  let y: unknown = b;
  while (Array.isArray(x) && Array.isArray(y)) {
    if (x.length !== y.length) return false;
    x = x[0];
    y = y[0];
  }
  return !Array.isArray(x) && !Array.isArray(y);
}

/**
 * Stretch two Arrays of different shapes to their common shape. The axes are right-aligned
 * (NumPy and mathjs rule): a pair of axis sizes is valid when the sizes are equal or when one
 * of them is 1 and the other is at least 1. A size-1 axis does not stretch to a size-0 axis.
 *
 * @param a - Left operand.
 * @param b - Right operand.
 * @returns The two operands at the common shape.
 * @throws RangeError when an axis pair cannot broadcast, with the text of the same-length check.
 */
function broadcastPair(a: unknown[], b: unknown[]): [unknown[], unknown[]] {
  const common = broadcastSize(arraySize(a), arraySize(b));
  return [broadcastTo(a, common) as unknown[], broadcastTo(b, common) as unknown[]];
}

/**
 * The common size of two sizes under the broadcast rule of {@link broadcastPair}.
 *
 * @param sizeA - Size of the left operand.
 * @param sizeB - Size of the right operand.
 * @returns The common size.
 * @throws RangeError when an axis pair cannot broadcast.
 */
function broadcastSize(sizeA: readonly number[], sizeB: readonly number[]): number[] {
  const rank = Math.max(sizeA.length, sizeB.length);
  const common = new Array<number>(rank);
  for (let k = 1; k <= rank; k++) {
    const da = sizeA[sizeA.length - k] ?? 1;
    const db = sizeB[sizeB.length - k] ?? 1;
    if (da !== db && !((da === 1 && db >= 1) || (db === 1 && da >= 1))) {
      throw new RangeError(`Dimension mismatch (${da} != ${db}) in element-wise operation`);
    }
    common[rank - k] = Math.max(da, db);
  }
  return common;
}

/**
 * The size of the element-wise result of two operands, one of them a matrix at least. The size
 * comes from the operands, never from the nested result: `[]` is the nested form of a 0 x n result
 * as well as of a 0 x 0 result. A matrix gives its own size, an Array gives its axes and a scalar
 * gives none. The size `[0]` is the empty Array `[]` or its boxed form `matrix([])`. `[]` is the
 * only Array form of every matrix with no rows, so this operand has no second axis to show: it
 * takes the size of the other operand. Two operands with no size of their own give `[0]`.
 *
 * @param a - Left operand.
 * @param b - Right operand.
 * @returns The broadcast size of the two operands.
 * @throws RangeError when the sizes cannot broadcast.
 */
function elementwiseSize(a: unknown, b: unknown): number[] {
  const sizeA = operandSize(a);
  const sizeB = operandSize(b);
  if (sizeA === undefined || sizeB === undefined) return sizeA ?? sizeB ?? [0];
  return broadcastSize(sizeA, sizeB);
}

/** The size of an operand; `undefined` for a scalar and for the empty size `[0]`. */
function operandSize(x: unknown): number[] | undefined {
  if (!isCollection(x)) return undefined;
  const size = collectionSize(x);
  return size.length === 1 && size[0] === 0 ? undefined : size;
}

/**
 * Element-wise operation on two operands, one of them an Array at least. Two Arrays of
 * different shapes broadcast first (once per call); then {@link elementwiseWalk} runs.
 */
function elementwiseNumber(tf: object, fallback: ScalarOp, a: unknown, b: unknown): unknown {
  if (Array.isArray(a) && Array.isArray(b) && !sameLeadingShape(a, b)) {
    [a, b] = broadcastPair(a, b);
  }
  return elementwiseWalk(tf, fallback, a, b);
}

/** The element-wise walk. Both operands have the same shape, or one is a scalar. */
function elementwiseWalk(tf: object, fallback: ScalarOp, a: unknown, b: unknown): unknown {
  const f = getNumberBin(tf, fallback);
  const aArr = Array.isArray(a);
  const bArr = Array.isArray(b);
  if (aArr && bArr) {
    if (a.length !== b.length) {
      throw new RangeError(
        `Dimension mismatch (${a.length} != ${b.length}) in element-wise operation`
      );
    }
    if (a.constructor !== Array || b.constructor !== Array) {
      return elementwise(fallback, a, b);
    }
    if (a.length > 0 && (Array.isArray(a[0]) || Array.isArray(b[0]))) {
      const out = new Array(a.length);
      for (let i = 0; i < a.length; i++) {
        out[i] = elementwiseWalk(tf, fallback, a[i], b[i]);
      }
      return out;
    }
    if (arrayAllNumbersPair(a, b)) {
      const n = a.length;
      const out = new Array(n);
      for (let i = 0; i < n; i++) out[i] = f(a[i] as number, b[i] as number);
      return out;
    }
    return elementwise(fallback, a, b);
  }
  if (aArr) {
    if (a.constructor !== Array || typeof b !== 'number') {
      return elementwise(fallback, a, b);
    }
    if (a.length > 0 && Array.isArray(a[0])) {
      return a.map((x) => elementwiseWalk(tf, fallback, x, b));
    }
    if (arrayAllNumbersFlat(a)) {
      const out = new Array(a.length);
      for (let i = 0; i < a.length; i++) out[i] = f(a[i] as number, b as number);
      return out;
    }
    return elementwise(fallback, a, b);
  }
  if (bArr) {
    if (b.constructor !== Array || typeof a !== 'number') {
      return elementwise(fallback, a, b);
    }
    if (b.length > 0 && Array.isArray(b[0])) {
      return b.map((y) => elementwiseWalk(tf, fallback, a, y));
    }
    if (arrayAllNumbersFlat(b)) {
      const out = new Array(b.length);
      for (let i = 0; i < b.length; i++) out[i] = f(a as number, b[i] as number);
      return out;
    }
    return elementwise(fallback, a, b);
  }
  return fallback(a, b);
}

/** Use owned dense storage for ordinary matrix pairs and scalar broadcasts. The
 * element walk builds fresh output axes; the constructor copies the result shape.
 * Other storage classes and mixed shapes use the full dispatch and broadcast rules.
 */
function denseBinaryArithmetic(
  tf: object,
  leaf: ScalarOp,
  a: unknown,
  b: unknown,
  matrixAddition: boolean
): BridgeDenseMatrix | undefined {
  if (a instanceof BridgeDenseMatrix && a.constructor === BridgeDenseMatrix) {
    if (typeof b === 'number') {
      return denseOfSize(elementwiseWalk(tf, leaf, a._data, b) as unknown[], a._size);
    }
    if (
      matrixAddition &&
      b instanceof BridgeDenseMatrix &&
      b.constructor === BridgeDenseMatrix &&
      a._size.length === b._size.length &&
      a._size.every((n, i) => n === b._size[i])
    ) {
      return denseOfSize(elementwiseWalk(tf, leaf, a._data, b._data) as unknown[], a._size);
    }
  } else if (
    typeof a === 'number' &&
    b instanceof BridgeDenseMatrix &&
    b.constructor === BridgeDenseMatrix
  ) {
    return denseOfSize(elementwiseWalk(tf, leaf, a, b._data) as unknown[], b._size);
  }
  return undefined;
}

/** Apply a scalar operation in the matrix operand's storage, including implicit sparse zeros. */
function mapNativeNumbers(matrix: DenseMatrix | SparseMatrix, apply: (x: number) => number) {
  if (isSparseMatrix(matrix)) {
    if (apply(0) === 0) return matrix.mapNonZeros(apply);
    assertAllocSize('matrix scalar arithmetic', [matrix.rows, matrix.cols]);
  }
  return matrix.map(apply);
}

/**
 * Element-wise operation on matrix operands. A matrix-package matrix with a number keeps its
 * class. For boxed operands the result storage follows mathjs: two sparse
 * operands give a sparse result; a sparse operand with a number gives a sparse result when
 * `scalarKeepsSparse` is true (multiply, divide: a zero stays zero; `mod` takes 'left': mathjs gives a sparse result when the first operand is sparse) and a dense result
 * otherwise (add, subtract: a zero becomes the number); a sparse operand with a dense one
 * gives a dense result. A call with a public CSR `SparseMatrix` returns the public class,
 * which stores numbers only; a result with another entry type stays a dense matrix.
 */
function elementwiseMatrixNumber(
  tf: object,
  fallback: ScalarOp,
  a: unknown,
  b: unknown,
  scalarKeepsSparse: boolean | 'left' = false,
  factoryCscOp?: 'add' | 'subtract'
): BridgeDenseMatrix | BridgeSparseMatrix | DenseMatrix | SparseMatrix {
  if (typeof b === 'number' && (isDenseMatrix(a) || isSparseMatrix(a))) {
    const op = getNumberBin(tf, fallback);
    return mapNativeNumbers(a, (x) => op(x, b));
  }
  if (typeof a === 'number' && (isDenseMatrix(b) || isSparseMatrix(b))) {
    const op = getNumberBin(tf, fallback);
    return mapNativeNumbers(b, (x) => op(a, x));
  }
  if (factoryCscOp && factoryCscHasUnitPair(a, b)) {
    const routed =
      factoryCscOp === 'add' ? getFactoryCscAdd()(a, b) : getFactoryCscSubtract()(a, b);
    return routed as BridgeDenseMatrix | BridgeSparseMatrix;
  }
  const data = elementwiseNumber(tf, fallback, toNested(a), toNested(b)) as unknown[][];
  const size = elementwiseSize(a, b);
  const sparseA = isSparseStorage(a);
  const sparseB = isSparseStorage(b);
  const sparseOut =
    (sparseA && sparseB) ||
    (scalarKeepsSparse === 'left' && sparseA) ||
    (scalarKeepsSparse === true &&
      ((sparseA && !isCollection(b)) || (sparseB && !isCollection(a))));
  if (!sparseOut) {
    if (isDenseMatrix(a) && isDenseMatrix(b) && isNumberMatrix(data)) {
      return isEmpty2DSize(size)
        ? DenseMatrix.zeros(size[0], size[1])
        : DenseMatrix.fromArray(data);
    }
    return denseOfSize(data, size);
  }
  if (isSparseMatrix(a) || isSparseMatrix(b)) return publicSparseOrDense(data, size);
  return sparseOfSize(data, size);
}

/**
 * The public `SparseMatrix` of nested numbers; a nested array with another entry type as a dense
 * matrix. A result with an empty axis holds no entry, so it is built from its size alone.
 *
 * @param data - The nested entries of the result.
 * @param size - The size of the result.
 * @returns The public sparse matrix, or a dense matrix for an entry that is not a number.
 */
function publicSparseOrDense(
  data: unknown[][],
  size: readonly number[]
): SparseMatrix | BridgeDenseMatrix {
  if (isEmpty2DSize(size)) {
    return SparseMatrix.fromDense(DenseMatrix.zeros(size[0], size[1]));
  }
  for (const row of data) {
    for (const v of row) {
      if (typeof v !== 'number') return denseOfSize(data, size);
    }
  }
  return SparseMatrix.fromDense(DenseMatrix.fromArray(data as number[][]));
}

/** True for an Array or a matrix; false for a scalar of any type. */
function isCollection(x: unknown): boolean {
  return Array.isArray(x) || typeof (x as { toArray?: unknown } | null)?.toArray === 'function';
}

/**
 * Separate arguments as one flat list of values: an Array or a matrix argument gives its elements
 * (mathjs `...` of the reductions, #1860).
 */
function flatValues(values: unknown[]): unknown[] {
  const out: unknown[] = [];
  const add = (value: unknown): void => {
    if (Array.isArray(value)) for (const element of value) add(element);
    else if (isCollection(value)) add((value as { toArray(): unknown[] }).toArray());
    else out.push(value);
  };
  for (const value of values) add(value);
  return out;
}

/** True if `m` is a matrix in sparse storage (the public CSR class or the factory CSC class). */
function isSparseStorage(m: unknown): boolean {
  if (isSparseMatrix(m)) return true;
  const s = (m as { storage?: () => string }).storage;
  return typeof s === 'function' && s.call(m) === 'sparse';
}

/** Factory CSC sparse matrix (not the public CSR `SparseMatrix`). */
function isFactoryCsc(m: unknown): boolean {
  return isSparseStorage(m) && !isSparseMatrix(m);
}

/** Whether CSC `_values` holds a Unit (implicit `toArray()` zeros are numbers). */
function cscStoresUnits(m: unknown): boolean {
  const vals = (m as { _values?: unknown[] | null })._values;
  if (!Array.isArray(vals)) return false;
  return vals.some((v) => isUnit(v));
}

let factoryCscAdd: ((a: unknown, b: unknown) => unknown) | undefined;
let factoryCscSubtract: ((a: unknown, b: unknown) => unknown) | undefined;
let factoryCscMultiply: ((a: unknown, b: unknown) => unknown) | undefined;

function getFactoryCscAdd(): (a: unknown, b: unknown) => unknown {
  factoryCscAdd ??= createSelectedAdd({
    typed: factoryScope.typed,
    matrix: factoryScope.matrix,
    addScalar: factoryScope.addScalar,
    DenseMatrix: factoryScope.DenseMatrix,
  } as Parameters<typeof createSelectedAdd>[0]) as (a: unknown, b: unknown) => unknown;
  return factoryCscAdd;
}

function getFactoryCscSubtract(): (a: unknown, b: unknown) => unknown {
  factoryCscSubtract ??= createCompatSubtract({
    typed: factoryScope.typed,
    matrix: factoryScope.matrix,
    subtractScalar: factoryScope.subtractScalar,
    DenseMatrix: factoryScope.DenseMatrix,
  } as Parameters<typeof createCompatSubtract>[0]) as (a: unknown, b: unknown) => unknown;
  return factoryCscSubtract;
}

function getFactoryCscMultiply(): (a: unknown, b: unknown) => unknown {
  factoryCscMultiply ??= createSelectedMultiply({
    typed: factoryScope.typed,
    matrix: factoryScope.matrix,
    addScalar: factoryScope.addScalar,
    multiplyScalar: factoryScope.multiplyScalar,
    isZero: factoryScope.isZero,
    dot: factoryScope.dot,
  } as Parameters<typeof createSelectedMultiply>[0]) as (a: unknown, b: unknown) => unknown;
  return factoryCscMultiply;
}

function factoryCscHasUnitPair(a: unknown, b: unknown): boolean {
  return isFactoryCsc(a) && isFactoryCsc(b) && (cscStoresUnits(a) || cscStoresUnits(b));
}

/** The product of two matrix operands of any storage, as nested numbers. */
function matrixProduct(a: unknown, b: unknown): unknown[][] {
  const sizeA = collectionSize(a);
  const sizeB = collectionSize(b);
  const na = toNested(a) as unknown[][];
  const nb = toNested(b) as unknown[][];
  // The numeric backend holds numbers only. A Complex, Fraction or BigNumber entry takes the
  // generic product, which uses the scalar add and multiply (#1040).
  // A product with an empty axis (`[2, 1] x [1, 0]` is `[[], []]`) takes the generic product:
  // `DenseMatrix` holds no empty axis. The sizes show the empty axis, because the nested form
  // of a 0 x n matrix is `[]`.
  if (!isNumberMatrix(na) || !isNumberMatrix(nb) || isEmpty2DSize(sizeA) || isEmpty2DSize(sizeB)) {
    assertRectangular(na);
    assertRectangular(nb);
    return genericMatrixProduct(na, nb, sizeA, sizeB);
  }
  const A = DenseMatrix.fromArray(na as number[][]);
  const B = DenseMatrix.fromArray(nb as number[][]);
  return backendManager.multiply(A, B).toArray();
}

/**
 * The size of the product of two matrix operands with two axes each: the rows of the left
 * operand and the columns of the right operand. The size comes from the operands, never from the
 * nested product.
 *
 * @param a - Left operand, a matrix of any storage.
 * @param b - Right operand, a matrix of any storage.
 * @returns The size `[rows, cols]` of the product.
 */
function productSize(a: unknown, b: unknown): number[] {
  return [collectionSize(a)[0], collectionSize(b)[1]];
}

/**
 * The product of two 2-D arrays with any scalar entries, by the scalar add and multiply. The
 * sizes of the operands give the rows, the inner length and the columns: the nested form of a
 * matrix with a zero first axis is `[]`, which shows neither the inner length nor the columns.
 * With an inner length of 0 every entry is the empty sum, 0.
 *
 * @param a - Left operand, nested.
 * @param b - Right operand, nested.
 * @param sizeA - Size of the left operand.
 * @param sizeB - Size of the right operand.
 * @returns The nested product, `sizeA[0]` rows of `sizeB[1]` entries.
 * @throws Error when the inner lengths differ.
 */
function genericMatrixProduct(
  a: unknown[][],
  b: unknown[][],
  sizeA: readonly number[],
  sizeB: readonly number[]
): unknown[][] {
  assertInnerDimensions(sizeA, sizeB);
  return multiplyMatrixEntries(a, b, sizeA[0], sizeA[1], sizeB[1], addOp, mulOp);
}

/**
 * The sum of the products of the first `n` entries of two sequences. With `conjugateLeft`, a
 * Complex entry of `x` is conjugated first (the scalar product of two vectors, as `dot` of mathjs).
 */
function dotProduct(
  x: ArrayLike<unknown>,
  y: ArrayLike<unknown>,
  n: number,
  conjugateLeft = false
): unknown {
  const left = (k: number): unknown =>
    conjugateLeft && isComplex(x[k]) ? (x[k] as Complex).conjugate() : x[k];
  let acc: unknown = mulOp(left(0), y[0]);
  for (let k = 1; k < n; k++) {
    const p = mulOp(left(k), y[k]);
    acc = typeof acc === 'number' && typeof p === 'number' ? acc + p : addOp(acc, p);
  }
  return acc;
}

/**
 * The product of two Arrays where an operand has one axis, with the rules and the error texts
 * of mathjs (#1007): `[n] x [n]` is the scalar product (it conjugates the Complex entries of
 * the left vector, as mathjs does through `dot`), `[r, n] x [n]` is a vector of length `r`,
 * `[n] x [n, c]` is a vector of length `c` (both without a conjugate). An operand with 3 or more
 * axes throws.
 * A 2-D by 2-D call does not come here (see {@link matrixProduct}).
 *
 * @param a - Left operand.
 * @param b - Right operand.
 * @param sizeA - Size of `a`. A matrix gives its own size, because its nested form shows no empty axis.
 * @param sizeB - Size of `b`.
 * @returns A scalar, or the Array of the product.
 * @throws RangeError when the lengths do not match; Error for an empty vector pair or a 3-D operand;
 *   TypeError for a matrix with no columns times an empty vector.
 */
function vectorProduct(
  a: unknown[],
  b: unknown[],
  sizeA: readonly number[],
  sizeB: readonly number[]
): unknown {
  const rankA = sizeA.length;
  const rankB = sizeB.length;
  if (rankA !== 1 && rankA !== 2) {
    throw new Error(
      `Can only multiply a 1 or 2 dimensional matrix (Matrix A has ${rankA} dimensions)`
    );
  }
  if (rankB !== 1 && rankB !== 2) {
    throw new Error(
      `Can only multiply a 1 or 2 dimensional matrix (Matrix B has ${rankB} dimensions)`
    );
  }
  if (rankA === 1 && rankB === 1) {
    if (sizeA[0] !== sizeB[0]) {
      throw new RangeError(
        'Dimension mismatch in multiplication. Vectors must have the same length'
      );
    }
    if (sizeA[0] === 0) throw new Error('Cannot multiply two empty vectors');
    return dotProduct(a, b, sizeA[0], true);
  }
  if (rankA === 1) {
    if (sizeA[0] !== sizeB[0]) {
      throw new RangeError(
        `Dimension mismatch in multiplication. Vector length (${sizeA[0]}) must match Matrix rows (${sizeB[0]})`
      );
    }
    const cols = sizeB[1];
    const out = new Array<unknown>(cols);
    const column = new Array<unknown>(sizeB[0]);
    for (let j = 0; j < cols; j++) {
      for (let k = 0; k < sizeB[0]; k++) column[k] = (b[k] as unknown[])[j];
      out[j] = sizeA[0] === 0 ? 0 : dotProduct(a, column, sizeA[0]);
    }
    return out;
  }
  const inner = sizeA[1];
  if (inner !== sizeB[0]) {
    throw new RangeError(
      `Dimension mismatch in multiplication. Matrix columns (${inner}) must match Vector length (${sizeB[0]})`
    );
  }
  // An `[r, 0]` matrix times an empty vector has no entry to multiply; mathjs throws a TypeError.
  if (inner === 0) throw new TypeError('Cannot multiply a matrix with an empty vector');
  const out = new Array<unknown>(sizeA[0]);
  for (let i = 0; i < sizeA[0]; i++) out[i] = dotProduct(a[i] as unknown[], b, inner);
  return out;
}

/**
 * The product of two matrix operands where one of them is not 2-D (a factory matrix of size
 * `[n]`): the result of {@link vectorProduct} on their nested data, a scalar or an Array.
 */
function matrixVectorProduct(a: unknown, b: unknown): unknown {
  if (isFactoryCsc(a) && cscStoresUnits(a)) {
    return getFactoryCscMultiply()(a, b);
  }
  if (isFactoryCsc(b) && cscStoresUnits(b)) {
    return getFactoryCscMultiply()(a, b);
  }
  const na = toNested(a) as unknown[];
  const nb = toNested(b) as unknown[];
  return vectorProduct(na, nb, collectionSize(a), collectionSize(b));
}

/** A vector product as a dense matrix of size `[n]`; a scalar stays a scalar. */
function denseVectorProduct(a: unknown, b: unknown): unknown {
  const out = matrixVectorProduct(a, b);
  return Array.isArray(out) ? denseOfSize(out, [out.length]) : out;
}

/** The product of two matrix operands with two axes each, as a dense matrix of the product size. */
function denseMatrixProduct(a: unknown, b: unknown): BridgeDenseMatrix {
  return denseOfSize(matrixProduct(a, b), productSize(a, b));
}

/** A mixed-storage matrix product keeps the sparse operand's storage family. */
function mixedSparseMatrixProduct(a: unknown, b: unknown): unknown {
  const size = productSize(a, b);
  const data = matrixProduct(a, b);
  return isSparseMatrix(a) || isSparseMatrix(b)
    ? publicSparseOrDense(data, size)
    : sparseOfSize(data, size);
}

/** True when a matrix operand has other than two axes (a factory matrix of size `[n]`). */
function isNotTwoDimensional(m: unknown): boolean {
  return collectionSize(m).length !== 2;
}

/** A matrix operand → its dense nested array; a scalar passes through unchanged. */
function toNested(m: unknown): unknown {
  const t = (m as { toArray?: () => unknown }).toArray;
  return typeof t === 'function' ? t.call(m) : m;
}

// Leaf operations for the element-wise walks above — deferred closures so they
// resolve the binary `add` / `subtract` / `multiply` at call time (after all are defined).
const addOp: ScalarOp = (x, y) => (add as unknown as ScalarOp)(x, y);
const subOp: ScalarOp = (x, y) => (subtract as unknown as ScalarOp)(x, y);
const mulOp: ScalarOp = (x, y) => (multiply as unknown as ScalarOp)(x, y);

const addForNumberPath: { fn?: object } = {};
const subtractForNumberPath: { fn?: object } = {};
const multiplyForNumberPath: { fn?: object } = {};
const divideForNumberPath: { fn?: object } = {};
const divOp: ScalarOp = (x, y) => (divide as unknown as ScalarOp)(x, y);
const modForNumberPath: { fn?: object } = {};
const modOp: ScalarOp = (x, y) => (mod as unknown as ScalarOp)(x, y);

// =============================================================================
// Scalar x collection signatures
// =============================================================================

/**
 * The scalar types, other than `number`, that combine with a collection. They go through the
 * element-wise walk, whose leaves fold through the binary operation (so a `Unit` keeps its
 * dimension check, and a `Complex`, `Fraction` or `BigNumber` keeps its type). `number` keeps
 * the rows that each function writes out (`gen-public-overloads` reads the public overloads of
 * `add` from those source rows, and it cannot read rows that a helper builds).
 */
const OTHER_SCALAR_TYPES = ['Unit', 'Complex', 'Fraction', 'BigNumber'] as const;
const ALL_SCALAR_TYPES = ['number', ...OTHER_SCALAR_TYPES] as const;
const COLLECTION_TYPES = ['Array', 'DenseMatrix', 'SparseMatrix'] as const;

type CollectionKernel = (a: unknown, b: unknown) => unknown;

/** What an operation runs for an Array operand, and for a matrix operand of either storage. */
interface CollectionKernels {
  array: CollectionKernel;
  matrix: CollectionKernel;
}

/**
 * The kernels of an operation that applies to each element. `path.fn` is the public typed
 * function (it holds the `number, number` row of the fast path) and `leaf` is the same
 * operation for any pair of scalars. Both are read at call time, after all are defined.
 */
function elementwiseKernels(
  path: { fn?: object },
  leaf: ScalarOp,
  scalarKeepsSparse: boolean | 'left' = false
): CollectionKernels {
  return {
    array: (a, b) => elementwiseNumber(path.fn!, leaf, a, b),
    matrix: (a, b) => elementwiseMatrixNumber(path.fn!, leaf, a, b, scalarKeepsSparse),
  };
}

/**
 * Signatures `<scalar>, <collection>` (from `scalarFirst`) and `<collection>, <scalar>`
 * (from `collectionFirst`) for each of `scalars` and each collection of
 * {@link COLLECTION_TYPES}. `add`, `subtract` and `multiply` pass the same kernels for both
 * orders and the scalars of {@link OTHER_SCALAR_TYPES}; `divide` passes
 * {@link ALL_SCALAR_TYPES}. A matrix operand keeps its matrix type and its storage.
 */
function scalarCollectionSignatures(
  order: {
    scalarFirst?: CollectionKernels;
    collectionFirst?: CollectionKernels;
  },
  scalars: readonly string[] = OTHER_SCALAR_TYPES
): Record<string, CollectionKernel> {
  const rows: Record<string, CollectionKernel> = {};
  for (const scalar of scalars) {
    for (const collection of COLLECTION_TYPES) {
      const pick = (kernels: CollectionKernels): CollectionKernel =>
        collection === 'Array' ? kernels.array : kernels.matrix;
      if (order.scalarFirst) rows[`${scalar}, ${collection}`] = pick(order.scalarFirst);
      if (order.collectionFirst) rows[`${collection}, ${scalar}`] = pick(order.collectionFirst);
    }
  }
  return rows;
}

const addKernels = elementwiseKernels(addForNumberPath, addOp);
const subtractKernels = elementwiseKernels(subtractForNumberPath, subOp);
const multiplyKernels = elementwiseKernels(multiplyForNumberPath, mulOp, true);
const divideKernels = elementwiseKernels(divideForNumberPath, divOp, true);
const modKernels = elementwiseKernels(modForNumberPath, modOp, 'left');

/**
 * `divide(scalar, collection)` is a matrix division, `scalar * inv(collection)` (mathjs
 * parity, #960). A non-square collection throws mathjs's RangeError text. A singular square
 * collection throws the error of `inv` unchanged.
 */
function divideScalarByCollection(scalar: unknown, collection: unknown): unknown {
  const size = collectionSize(collection);
  // A vector of length 1 is a 1 x 1 matrix for this rule, as in mathjs: `divide(4, [-2])` is `[-2]`.
  const oneEntryVector = size.length === 1 && size[0] === 1;
  if (size.length > 2) {
    throw new RangeError(`Matrix must be two dimensional (size: [${size.join(', ')}])`);
  }
  if (!oneEntryVector && (size.length !== 2 || size[0] !== size[1])) {
    throw notSquareError(`Matrix must be square (size: [${size.join(', ')}])`);
  }
  const inverse = divideInverse()(collection);
  if (
    typeof scalar === 'number' &&
    isDenseMatrix(collection) &&
    inverse instanceof BridgeDenseMatrix
  ) {
    return (multiply as unknown as ScalarOp)(scalar, inverse.toNative());
  }
  return (multiply as unknown as ScalarOp)(scalar, inverse);
}

const scalarOverCollection: CollectionKernels = {
  array: divideScalarByCollection,
  matrix: divideScalarByCollection,
};

// =============================================================================
// Unit operator helpers
// =============================================================================

/**
 * The Unit is now the single, core-relocated mathjs `Unit`
 * (`@danielsimonjr/mathts-core`) — the merge collapsed the former core/mathjs
 * duality, so `unit()`, `to()` and `toBest()` all return the SAME class. It keeps
 * add/subtract/comparison at the OPERATOR level and exposes `equalBase` /
 * normalized `value` / `clone` / `multiply` / `divide` / `abs`.
 */
interface UnitLike {
  value?: unknown;
  _exactSI?: unknown;
  equalBase(other: unknown): boolean;
  clone(): UnitLike;
  toSI(): UnitLike;
  multiply(other: unknown): unknown;
  divide(other: unknown): unknown;
  divideInto(numerator: unknown): unknown;
  abs(): unknown;
}

const asUnit = (u: unknown): UnitLike => u as UnitLike;

/** Same-dimension test. */
function unitSameDimension(a: unknown, b: unknown): boolean {
  return asUnit(a).equalBase(b);
}

/** Comparison sign of two dimensionally-compatible units (throws if incompatible). */
function unitCmp(a: Unit, b: Unit): i32 {
  if (!unitSameDimension(a, b)) {
    throw new Error('Cannot compare units with different dimensions');
  }
  return unitValuesCompare(unitSiValue(a), unitSiValue(b));
}

/**
 * Add/subtract: result carries the first operand's unit representation + the
 * combined normalized value.
 */
function unitAddSub(a: unknown, b: unknown, op: ScalarOp): unknown {
  const ua = asUnit(a);
  const ub = asUnit(b);
  if (!ua.equalBase(b)) {
    throw new DimensionMismatchError('Cannot add/subtract units with different dimensions');
  }
  if (ua.value == null || ub.value == null) {
    throw new Error('Cannot add/subtract a valueless unit');
  }
  const res = ua.clone();
  res.value = op(ua.value, ub.value);
  // The compatibility unit class has no `_exactSI` own name. Writing `undefined`
  // would create one. The exact-scale class already has the name; clear it.
  if (Object.hasOwn(res, '_exactSI')) res._exactSI = undefined;
  return res;
}

const unitAdd = (a: unknown, b: unknown): unknown => unitAddSub(a, b, addOp);
const unitSub = (a: unknown, b: unknown): unknown => unitAddSub(a, b, (x, y) => subtract(x, y));
const unitMul = (a: unknown, b: unknown): unknown => asUnit(a).multiply(b);
const unitDiv = (a: unknown, b: unknown): unknown => asUnit(a).divide(b);

// =============================================================================
// Addition
// =============================================================================

/**
 * Polymorphic addition function. The Float64Array signature is synchronous.
 *
 * Float64Array inputs give a new Float64Array in the same thread (no worker pool).
 *
 * @example
 * ```typescript
 * add(1, 2);                                    // 3
 * add(new Complex(1, 2), new Complex(3, 4));   // Complex(4, 6)
 * add(new Fraction(1, 2), new Fraction(1, 3)); // Fraction(5, 6)
 * add(float64A, float64B);                     // Float64Array, synchronous
 * add(true, 1);                                // 2 (boolean coerces to 0/1)
 * ```
 *
 * `null`, `undefined`, nonnumeric strings, symbols, functions, and objects that are not a
 * numeric type, Unit, matrix, array, or typed array throw
 * `TypeError: add: unexpected type …` when passed as scalar arguments.
 * Numeric text uses the active number configuration. An explicit BigNumber or Fraction operand selects its own conversion.
 * `bigint` mixed with `number` returns a `number`, not a Fraction.
 */
export const add = withBinaryScalarGuards(
  'add',
  mathTyped('add', {
    'number, number': (a: f64, b: f64): f64 => a + b,

    'bigint, bigint': (a: i64, b: i64): i64 => a + b,

    'bigint, number': (a: i64, b: f64): f64 => bigintToNumber(a) + b,

    'number, bigint': (a: f64, b: i64): f64 => a + bigintToNumber(b),

    'Complex, Complex': (a: Complex, b: Complex): Complex => a.add(b),

    'Fraction, Fraction': (a: Fraction, b: Fraction): Fraction => a.add(b),

    'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): BigNumber => a.add(b),

    // Unit arithmetic (mathjs parity): same-dimension units add (e.g. 5 cm + 3 mm).
    'Unit, Unit': (a: Unit, b: Unit): Unit => unitAdd(a, b) as Unit,

    // Dual numbers (forward-mode AD).
    'Dual, Dual': (a: Dual, b: Dual): Dual => a.add(b),
    'Dual, number': (a: Dual, b: f64): Dual => a.add(Dual.constant(b)),
    'number, Dual': (a: f64, b: Dual): Dual => Dual.constant(a).add(b),

    // Mixed type operations (auto-coercion via conversions)
    'number, Complex': (a: f64, b: Complex): Complex => Complex.fromNumber(a).add(b),
    'Complex, number': (a: Complex, b: f64): Complex => a.add(Complex.fromNumber(b)),

    'number, Fraction': (a: f64, b: Fraction): Fraction =>
      (mathTyped.convert(a, 'Fraction') as Fraction).add(b),
    'Fraction, number': (a: Fraction, b: f64): Fraction =>
      a.add(mathTyped.convert(b, 'Fraction') as Fraction),

    'number, BigNumber': (a: f64, b: BigNumber): BigNumber =>
      (mathTyped.convert(a, 'BigNumber') as BigNumber).add(b),
    'BigNumber, number': (a: BigNumber, b: f64): BigNumber =>
      a.add(mathTyped.convert(b, 'BigNumber') as BigNumber),

    // Float64Array addition (synchronous)
    'Float64Array, Float64Array': (a: Float64Array, b: Float64Array): Float64Array =>
      f64Binary(a, b, (x, y) => x + y),

    // Element-wise addition over plain (possibly nested / N-D) arrays, with scalar
    // broadcast. Leaves fold through the binary `add`, so number / Complex /
    // Fraction / BigNumber elements all work.
    'Array, Array': (a: unknown[], b: unknown[]): unknown =>
      elementwiseNumber(addForNumberPath.fn!, addOp, a, b),
    'Array, number': (a: unknown[], b: f64): unknown =>
      elementwiseNumber(addForNumberPath.fn!, addOp, a, b),
    'number, Array': (a: f64, b: unknown[]): unknown =>
      elementwiseNumber(addForNumberPath.fn!, addOp, a, b),

    // Element-wise matrix addition (mathjs parity). Sparse⊕sparse stays sparse so
    // the CSparse algebra factories (csAmd's C = A + A', etc.) get CSC output.
    'DenseMatrix, DenseMatrix': (a: unknown, b: unknown): unknown =>
      elementwiseMatrixNumber(addForNumberPath.fn!, addOp, a, b, false, 'add'),
    'SparseMatrix, SparseMatrix': (a: unknown, b: unknown): unknown =>
      elementwiseMatrixNumber(addForNumberPath.fn!, addOp, a, b, false, 'add'),
    'DenseMatrix, number': (a: unknown, b: f64): unknown =>
      elementwiseMatrixNumber(addForNumberPath.fn!, addOp, a, b),
    'number, DenseMatrix': (a: f64, b: unknown): unknown =>
      elementwiseMatrixNumber(addForNumberPath.fn!, addOp, a, b),
    'SparseMatrix, number': (a: unknown, b: f64): unknown =>
      elementwiseMatrixNumber(addForNumberPath.fn!, addOp, a, b),
    'number, SparseMatrix': (a: f64, b: unknown): unknown =>
      elementwiseMatrixNumber(addForNumberPath.fn!, addOp, a, b),

    // An Array with a matrix, and a dense with a sparse matrix (mathjs parity): a dense matrix.
    // Without these rows typed-function converts the matrix to an Array, and the sum loses its
    // matrix type. Two sparse operands stay sparse (above).
    'DenseMatrix, Array': (a: unknown, b: unknown[]): unknown =>
      elementwiseMatrixNumber(addForNumberPath.fn!, addOp, a, b),
    'Array, DenseMatrix': (a: unknown[], b: unknown): unknown =>
      elementwiseMatrixNumber(addForNumberPath.fn!, addOp, a, b),
    'SparseMatrix, Array': (a: unknown, b: unknown[]): unknown =>
      elementwiseMatrixNumber(addForNumberPath.fn!, addOp, a, b),
    'Array, SparseMatrix': (a: unknown[], b: unknown): unknown =>
      elementwiseMatrixNumber(addForNumberPath.fn!, addOp, a, b),
    'DenseMatrix, SparseMatrix': (a: unknown, b: unknown): unknown =>
      elementwiseMatrixNumber(addForNumberPath.fn!, addOp, a, b),
    'SparseMatrix, DenseMatrix': (a: unknown, b: unknown): unknown =>
      elementwiseMatrixNumber(addForNumberPath.fn!, addOp, a, b),

    // A Unit, Complex, Fraction or BigNumber scalar and an Array or a matrix, in either
    // order: the per-element sums.
    ...scalarCollectionSignatures({ scalarFirst: addKernels, collectionFirst: addKernels }),

    // Variadic addition over ANY types (mathjs parity). Folds pairwise through the
    // binary `add`, so Complex / Fraction / BigNumber / mixed arguments work — not
    // only number. (Needed e.g. by polynomialRoot's `add(b, C, …)` where C is a
    // complex cube root.) NOTE: this typed-function fork delivers the variadic
    // rest as a single packed array argument, not via JS spread.
    'any, any, ...any': (a: unknown, b: unknown, rest: unknown[]): unknown => {
      const op = add as unknown as (x: unknown, y: unknown) => unknown;
      let result = op(a, b);
      for (let i = 0; i < rest.length; i++) {
        result = op(result, rest[i]);
      }
      return result;
    },
  }),
  (a, b) => denseBinaryArithmetic(addForNumberPath.fn!, addOp, a, b, true)
) as PublicAdd;
addForNumberPath.fn = add;

// =============================================================================
// Subtraction
// =============================================================================

/**
 * Polymorphic subtraction function. The Float64Array signature is synchronous.
 */
export const subtract = mathTyped('subtract', {
  'number, number': (a: f64, b: f64): f64 => a - b,

  'bigint, bigint': (a: i64, b: i64): i64 => a - b,
  // A bigint with a number gives a number, as `add` and `multiply` do (#1872; before, both
  // converted to a Fraction here and `subtract(7n, 3)` was a Fraction).
  'bigint, number': (a: i64, b: f64): f64 => bigintToNumber(a) - b,
  'number, bigint': (a: f64, b: i64): f64 => a - bigintToNumber(b),

  'Complex, Complex': (a: Complex, b: Complex): Complex => a.subtract(b),

  'Fraction, Fraction': (a: Fraction, b: Fraction): Fraction => a.subtract(b),

  'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): BigNumber => a.subtract(b),

  // Unit subtraction (same dimension): 5 cm − 3 mm.
  'Unit, Unit': (a: Unit, b: Unit): Unit => unitSub(a, b) as Unit,

  // Dual numbers (forward-mode AD).
  'Dual, Dual': (a: Dual, b: Dual): Dual => a.sub(b),
  'Dual, number': (a: Dual, b: f64): Dual => a.sub(Dual.constant(b)),
  'number, Dual': (a: f64, b: Dual): Dual => Dual.constant(a).sub(b),

  'number, Complex': (a: f64, b: Complex): Complex => Complex.fromNumber(a).subtract(b),
  'Complex, number': (a: Complex, b: f64): Complex => a.subtract(Complex.fromNumber(b)),

  'number, Fraction': (a: f64, b: Fraction): Fraction =>
    (mathTyped.convert(a, 'Fraction') as Fraction).subtract(b),
  'Fraction, number': (a: Fraction, b: f64): Fraction =>
    a.subtract(mathTyped.convert(b, 'Fraction') as Fraction),

  'number, BigNumber': (a: f64, b: BigNumber): BigNumber =>
    (mathTyped.convert(a, 'BigNumber') as BigNumber).subtract(b),
  'BigNumber, number': (a: BigNumber, b: f64): BigNumber =>
    a.subtract(mathTyped.convert(b, 'BigNumber') as BigNumber),

  // Float64Array subtraction (synchronous)
  'Float64Array, Float64Array': (a: Float64Array, b: Float64Array): Float64Array =>
    f64Binary(a, b, (x, y) => x - y),

  // Element-wise subtraction over plain (possibly nested / N-D) arrays, with scalar
  // broadcast. Leaves fold through the binary `subtract`, so number / Complex /
  // Fraction / BigNumber elements all work. Unlike `add`, there is no variadic form:
  // subtraction is binary (mathjs parity).
  'Array, Array': (a: unknown[], b: unknown[]): unknown =>
    elementwiseNumber(subtractForNumberPath.fn!, subOp, a, b),

  'Array, number': (a: unknown[], b: f64): unknown =>
    elementwiseNumber(subtractForNumberPath.fn!, subOp, a, b),
  'number, Array': (a: f64, b: unknown[]): unknown =>
    elementwiseNumber(subtractForNumberPath.fn!, subOp, a, b),

  // Element-wise matrix subtraction (mathjs parity). Sparse⊖sparse stays sparse so
  // the CSparse algebra factories get CSC output, as they do for `add`.
  'DenseMatrix, DenseMatrix': (a: unknown, b: unknown): unknown =>
    elementwiseMatrixNumber(subtractForNumberPath.fn!, subOp, a, b, false, 'subtract'),
  'SparseMatrix, SparseMatrix': (a: unknown, b: unknown): unknown =>
    elementwiseMatrixNumber(subtractForNumberPath.fn!, subOp, a, b, false, 'subtract'),
  'DenseMatrix, number': (a: unknown, b: f64): unknown =>
    elementwiseMatrixNumber(subtractForNumberPath.fn!, subOp, a, b),
  'number, DenseMatrix': (a: f64, b: unknown): unknown =>
    elementwiseMatrixNumber(subtractForNumberPath.fn!, subOp, a, b),
  'SparseMatrix, number': (a: unknown, b: f64): unknown =>
    elementwiseMatrixNumber(subtractForNumberPath.fn!, subOp, a, b),
  'number, SparseMatrix': (a: f64, b: unknown): unknown =>
    elementwiseMatrixNumber(subtractForNumberPath.fn!, subOp, a, b),

  // An Array with a matrix, and a dense with a sparse matrix (mathjs parity): a dense matrix.
  // The rows are the ones of `add`.
  'DenseMatrix, Array': (a: unknown, b: unknown[]): unknown =>
    elementwiseMatrixNumber(subtractForNumberPath.fn!, subOp, a, b),
  'Array, DenseMatrix': (a: unknown[], b: unknown): unknown =>
    elementwiseMatrixNumber(subtractForNumberPath.fn!, subOp, a, b),
  'SparseMatrix, Array': (a: unknown, b: unknown[]): unknown =>
    elementwiseMatrixNumber(subtractForNumberPath.fn!, subOp, a, b),
  'Array, SparseMatrix': (a: unknown[], b: unknown): unknown =>
    elementwiseMatrixNumber(subtractForNumberPath.fn!, subOp, a, b),
  'DenseMatrix, SparseMatrix': (a: unknown, b: unknown): unknown =>
    elementwiseMatrixNumber(subtractForNumberPath.fn!, subOp, a, b),
  'SparseMatrix, DenseMatrix': (a: unknown, b: unknown): unknown =>
    elementwiseMatrixNumber(subtractForNumberPath.fn!, subOp, a, b),

  // A Unit, Complex, Fraction or BigNumber scalar and an Array or a matrix, in either
  // order: the per-element differences.
  ...scalarCollectionSignatures({ scalarFirst: subtractKernels, collectionFirst: subtractKernels }),
});
subtractForNumberPath.fn = subtract;

// =============================================================================
// Multiplication
// =============================================================================

/** An Array as a dense matrix of its size (`collectionSize` reads every axis of the Array). */
function arrayAsDense(a: unknown[]): BridgeDenseMatrix {
  return denseOfSize(a, collectionSize(a));
}

/** A 2-D Array as a sparse matrix; any other Array (a vector, an N-D Array) as a dense matrix. */
function arrayAsSparseOrDense(a: unknown[]): BridgeDenseMatrix | BridgeSparseMatrix {
  const size = collectionSize(a);
  return size.length === 2 ? sparseOfSize(a as unknown[][], size) : denseOfSize(a, size);
}

/** Multiply native dense operands in their storage, or use the boxed matrix and vector paths. */
function denseProduct(a: unknown, b: unknown): unknown {
  if (isDenseMatrix(a) && isDenseMatrix(b)) return backendManager.multiply(a, b);
  if (isNotTwoDimensional(a) || isNotTwoDimensional(b)) return denseVectorProduct(a, b);
  return denseMatrixProduct(a, b);
}

/**
 * Polymorphic multiplication function. The Float64Array signature is synchronous.
 * Invalid operands throw `TypeError: multiply: unexpected type …` (same rules as `add`).
 * Booleans coerce to 0/1. `bigint` mixed with `number` returns a `number`.
 */
export const multiply = withBinaryScalarGuards(
  'multiply',
  mathTyped('multiply', {
    'number, number': (a: f64, b: f64): f64 => a * b,

    'bigint, bigint': (a: i64, b: i64): i64 => a * b,

    'bigint, number': (a: i64, b: f64): f64 => bigintToNumber(a) * b,

    'number, bigint': (a: f64, b: i64): f64 => a * bigintToNumber(b),

    'Complex, Complex': (a: Complex, b: Complex): Complex => a.multiply(b),

    'Fraction, Fraction': (a: Fraction, b: Fraction): Fraction => a.multiply(b),

    'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): BigNumber => a.multiply(b),

    // Unit multiplication / scaling (mathjs parity).
    'Unit, Unit': (a: Unit, b: Unit): Unit => unitMul(a, b) as Unit,
    'Unit, number': (a: Unit, b: f64): Unit => unitMul(a, b) as Unit,
    'number, Unit': (a: f64, b: Unit): Unit => unitMul(b, a) as Unit,
    // Real scalars must be explicit. A missing signature lets Fraction/BigNumber
    // convert to Complex and hit `Complex, Unit`, which stores a zero-imaginary Complex
    // and formats as `(2) m` instead of `2 m`.
    'Fraction, Unit': (a: Fraction, b: Unit): Unit => unitMul(b, a) as Unit,
    'Unit, Fraction': (a: Unit, b: Fraction): Unit => unitMul(a, b) as Unit,
    'BigNumber, Unit': (a: BigNumber, b: Unit): Unit => unitMul(b, a) as Unit,
    'Unit, BigNumber': (a: Unit, b: BigNumber): Unit => unitMul(a, b) as Unit,
    'Complex, Unit': (a: Complex, b: Unit): Unit => unitMul(b, a) as Unit,
    'Unit, Complex': (a: Unit, b: Complex): Unit => unitMul(a, b) as Unit,

    // Dual numbers (forward-mode AD).
    'Dual, Dual': (a: Dual, b: Dual): Dual => a.mul(b),
    'Dual, number': (a: Dual, b: f64): Dual => a.mul(Dual.constant(b)),
    'number, Dual': (a: f64, b: Dual): Dual => Dual.constant(a).mul(b),

    // Matrix × matrix (2-D arrays) routed through the native DenseMatrix +
    // BackendManager — i.e. WASM/GPU acceleration for large matrices (GC7).
    // A 1-D operand takes the vector product of mathjs (#1007): vector x vector is the scalar
    // product, matrix x vector and vector x matrix are vectors.
    'Array, Array': (a: unknown[], b: unknown[]): unknown => {
      const sizeA = arraySize(a);
      const sizeB = arraySize(b);
      if (sizeA.length !== 2 || sizeB.length !== 2) return vectorProduct(a, b, sizeA, sizeB);
      return matrixProduct(a, b);
    },

    // Matrix × matrix on boxed matrices returns a boxed matrix (mathjs parity) —
    // NOT a bare array. The `Array, Array` path above returns an array, and
    // reaching it via the Matrix~>Array conversion would strip the matrix type
    // (breaking callers like `sylvester` that call `.toArray()` on the product).
    'DenseMatrix, DenseMatrix': denseProduct,

    // An Array with a matrix gives a matrix (mathjs parity). The Array takes the storage of its
    // partner and the matrix rows decide the product, so the result is the one of two matrices.
    // Without these rows typed-function converts the matrix to an Array, and the product loses
    // its matrix type. A sparse partner takes a sparse 2-D Array and a dense 1-D Array: the
    // result of a sparse matrix times a 1-D vector is then a sparse column (mathjs), and of a
    // 1-D vector times a sparse matrix the dense vector that the row below defines.
    'DenseMatrix, Array': (a: unknown, b: unknown[]): unknown => mulOp(a, arrayAsDense(b)),
    'Array, DenseMatrix': (a: unknown[], b: unknown): unknown => mulOp(arrayAsDense(a), b),
    'SparseMatrix, Array': (a: unknown, b: unknown[]): unknown => mulOp(a, arrayAsSparseOrDense(b)),
    'Array, SparseMatrix': (a: unknown[], b: unknown): unknown => mulOp(arrayAsSparseOrDense(a), b),

    // A 2-D matrix product with a sparse operand returns sparse storage in either order.
    // For two sparse operands, read only stored entries (#1271). A sparse matrix has two axes,
    // so a vector case comes from the dense operand only.
    'SparseMatrix, SparseMatrix': (a: unknown, b: unknown): unknown => {
      if (factoryCscHasUnitPair(a, b)) return getFactoryCscMultiply()(a, b);
      return sparseProduct(a, b, addOp, mulOp);
    },
    // A sparse matrix times a 1-D dense matrix is a sparse column of size [r, 1] (mathjs).
    'SparseMatrix, DenseMatrix': (a: unknown, b: unknown): unknown => {
      if (isFactoryCsc(a) && cscStoresUnits(a)) return getFactoryCscMultiply()(a, b);
      if (!isNotTwoDimensional(b)) return mixedSparseMatrixProduct(a, b);
      const column = (matrixVectorProduct(a, b) as unknown[]).map((x) => [x]);
      const size = [column.length, 1];
      return isSparseMatrix(a) ? publicSparseOrDense(column, size) : sparseOfSize(column, size);
    },
    // A 1-D dense matrix times a sparse matrix is a dense vector of size [c]. mathjs throws
    // here; the product is defined, so MathTS returns it.
    'DenseMatrix, SparseMatrix': (a: unknown, b: unknown): unknown => {
      if (isFactoryCsc(b) && cscStoresUnits(b)) return getFactoryCscMultiply()(a, b);
      return isNotTwoDimensional(a) ? denseVectorProduct(a, b) : mixedSparseMatrixProduct(a, b);
    },

    'number, Complex': (a: f64, b: Complex): Complex => b.multiply(Complex.fromNumber(a)),
    'Complex, number': (a: Complex, b: f64): Complex => a.multiply(Complex.fromNumber(b)),

    'number, Fraction': (a: f64, b: Fraction): Fraction =>
      b.multiply(mathTyped.convert(a, 'Fraction') as Fraction),
    'Fraction, number': (a: Fraction, b: f64): Fraction =>
      a.multiply(mathTyped.convert(b, 'Fraction') as Fraction),

    'number, BigNumber': (a: f64, b: BigNumber): BigNumber =>
      b.multiply(mathTyped.convert(a, 'BigNumber') as BigNumber),
    'BigNumber, number': (a: BigNumber, b: f64): BigNumber =>
      a.multiply(mathTyped.convert(b, 'BigNumber') as BigNumber),

    // Float64Array element-wise multiplication (synchronous)
    'Float64Array, Float64Array': (a: Float64Array, b: Float64Array): Float64Array =>
      f64Binary(a, b, (x, y) => x * y),

    // Float64Array scaled by a number (synchronous)
    'Float64Array, number': (a: Float64Array, scalar: f64): Float64Array =>
      f64Unary(a, (x) => x * scalar),

    'number, Float64Array': (scalar: f64, a: Float64Array): Float64Array =>
      f64Unary(a, (x) => scalar * x),

    // Scalar × collection = element-wise scaling (mathjs parity). Matrix × matrix
    // stays matrix multiplication — the `Array, Array` matmul above (reached for
    // Matrix operands via the Matrix~>Array conversion); element-wise product of
    // two collections is `dotMultiply`.
    'Array, number': (a: unknown[], b: f64): unknown =>
      elementwiseNumber(multiplyForNumberPath.fn!, mulOp, a, b),
    'number, Array': (a: f64, b: unknown[]): unknown =>
      elementwiseNumber(multiplyForNumberPath.fn!, mulOp, a, b),
    'DenseMatrix, number': (a: unknown, b: f64): unknown =>
      elementwiseMatrixNumber(multiplyForNumberPath.fn!, mulOp, a, b, true),
    'number, DenseMatrix': (a: f64, b: unknown): unknown =>
      elementwiseMatrixNumber(multiplyForNumberPath.fn!, mulOp, a, b, true),
    'SparseMatrix, number': (a: unknown, b: f64): unknown =>
      elementwiseMatrixNumber(multiplyForNumberPath.fn!, mulOp, a, b, true),
    'number, SparseMatrix': (a: f64, b: unknown): unknown =>
      elementwiseMatrixNumber(multiplyForNumberPath.fn!, mulOp, a, b, true),

    // The same scaling for a Unit, Complex, Fraction or BigNumber scalar, in either order
    // (#911). Before, `number` was the only scalar with a collection signature.
    ...scalarCollectionSignatures({
      scalarFirst: multiplyKernels,
      collectionFirst: multiplyKernels,
    }),

    // Variadic multiplication over ANY types (mathjs parity); folds pairwise
    // through the binary `multiply`. See the variadic-add note above re: types and
    // the packed-array rest shape.
    'any, any, ...any': (a: unknown, b: unknown, rest: unknown[]): unknown => {
      const op = multiply as unknown as (x: unknown, y: unknown) => unknown;
      let result = op(a, b);
      for (let i = 0; i < rest.length; i++) {
        result = op(result, rest[i]);
      }
      return result;
    },
  }),
  (a, b) => denseBinaryArithmetic(multiplyForNumberPath.fn!, mulOp, a, b, false)
);
multiplyForNumberPath.fn = multiply;

// =============================================================================
// Division
// =============================================================================

/**
 * Polymorphic division function. The Float64Array signature is synchronous.
 */
export const divide = mathTyped('divide', {
  'number, number': (a: f64, b: f64): f64 => a / b,

  // The quotient of two integers is the exact rational, a Fraction for every pair (#1872): the type
  // does not depend on the values (as `mean` of bigints). Before, `divide(3n, 2n)` truncated to 1n,
  // as mathjs does; integer division is `floorDivide`. Division by 0n throws as Fraction division.
  'bigint, bigint': (a: i64, b: i64): Fraction => new Fraction(a, 1n).divide(new Fraction(b, 1n)),
  // A bigint with a number gives a number, as `add` and `multiply` do (#1872; before, a Fraction).
  'bigint, number': (a: i64, b: f64): f64 => bigintToNumber(a) / b,
  'number, bigint': (a: f64, b: i64): f64 => a / bigintToNumber(b),

  'Complex, Complex': (a: Complex, b: Complex): Complex => a.divide(b),

  'Fraction, Fraction': (a: Fraction, b: Fraction): Fraction => a.divide(b),

  'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): BigNumber => a.divide(b),

  // Unit division / scaling (mathjs parity). Unit ÷ Unit may be dimensionless.
  'Unit, Unit': (a: Unit, b: Unit): Unit => unitDiv(a, b) as Unit,
  'Unit, number': (a: Unit, b: f64): Unit => unitDiv(a, b) as Unit,
  // Same conversion trap as multiply: without these, `1 / (2 ohm)` becomes Complex.
  'number, Unit': (a: f64, b: Unit): Unit => asUnit(b).divideInto(a) as Unit,
  'Fraction, Unit': (a: Fraction, b: Unit): Unit => asUnit(b).divideInto(a) as Unit,
  'Unit, Fraction': (a: Unit, b: Fraction): Unit => unitDiv(a, b) as Unit,
  'BigNumber, Unit': (a: BigNumber, b: Unit): Unit => asUnit(b).divideInto(a) as Unit,
  'Unit, BigNumber': (a: Unit, b: BigNumber): Unit => unitDiv(a, b) as Unit,
  'Complex, Unit': (a: Complex, b: Unit): Unit => asUnit(b).divideInto(a) as Unit,
  'Unit, Complex': (a: Unit, b: Complex): Unit => unitDiv(a, b) as Unit,

  // Dual numbers (forward-mode AD).
  'Dual, Dual': (a: Dual, b: Dual): Dual => a.div(b),
  'Dual, number': (a: Dual, b: f64): Dual => a.div(Dual.constant(b)),
  'number, Dual': (a: f64, b: Dual): Dual => Dual.constant(a).div(b),

  'number, Complex': (a: f64, b: Complex): Complex => Complex.fromNumber(a).divide(b),
  'Complex, number': (a: Complex, b: f64): Complex => a.divide(Complex.fromNumber(b)),

  'number, Fraction': (a: f64, b: Fraction): Fraction =>
    (mathTyped.convert(a, 'Fraction') as Fraction).divide(b),
  'Fraction, number': (a: Fraction, b: f64): Fraction =>
    a.divide(mathTyped.convert(b, 'Fraction') as Fraction),

  'number, BigNumber': (a: f64, b: BigNumber): BigNumber =>
    (mathTyped.convert(a, 'BigNumber') as BigNumber).divide(b),
  'BigNumber, number': (a: BigNumber, b: f64): BigNumber =>
    a.divide(mathTyped.convert(b, 'BigNumber') as BigNumber),

  // Float64Array element-wise division (synchronous)
  'Float64Array, Float64Array': (a: Float64Array, b: Float64Array): Float64Array =>
    f64Binary(a, b, (x, y) => x / y),

  // A collection divided by a scalar divides each element (mathjs parity, #911). A scalar
  // divided by a collection is a matrix division and throws a clear error.
  ...scalarCollectionSignatures(
    { collectionFirst: divideKernels, scalarFirst: scalarOverCollection },
    ALL_SCALAR_TYPES
  ),

  // A collection divided by a collection is `a * inv(b)` (mathjs `divide`, #975). The errors
  // of `inv` pass unchanged: a non-square `b` throws RangeError "Matrix must be square", a
  // singular `b` throws Error "Cannot calculate inverse, determinant is zero". The result type
  // follows `multiply`.
  'Array | DenseMatrix | SparseMatrix, Array | DenseMatrix | SparseMatrix': (
    a: unknown,
    b: unknown
  ): unknown => (multiply as unknown as ScalarOp)(a, divideInverse()(b)),
});
divideForNumberPath.fn = divide;

// =============================================================================
// Unary Operations
// =============================================================================

/**
 * Unary negation. The Float64Array signature is synchronous.
 */
export const unaryMinus = mathTyped('unaryMinus', {
  number: (a: f64): f64 => -a,
  bigint: (a: i64): i64 => -a,
  Complex: (a: Complex): Complex => a.negate(),
  Fraction: (a: Fraction): Fraction => a.negate(),
  BigNumber: (a: BigNumber): BigNumber => a.negate(),

  // Float64Array negation (synchronous)
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, (x) => -x),
  'Array | Matrix': unaryCollection({ real: (x) => -x }),
  // A unit: a copy with the value negated by this function (#1860).
  ...factorySignatures('unaryMinus', ['Unit']),
});

/**
 * Unary plus (identity)
 */
export const unaryPlus = mathTyped('unaryPlus', {
  number: (a: f64): f64 => +a,
  bigint: (a: i64): i64 => a,
  Complex: (a: Complex): Complex => a,
  Fraction: (a: Fraction): Fraction => a,
  BigNumber: (a: BigNumber): BigNumber => a,
  Float64Array: (a: Float64Array): Float64Array => a, // Identity, no copy needed
  'Array | Matrix': unaryCollection({ real: (x) => +x }),
  // A unit: a copy of the unit (#1860).
  ...factorySignatures('unaryPlus', ['Unit', 'boolean']),
  string: (text: string): unknown => numericOperand(text),
});

/**
 * Absolute value. The Float64Array signature is synchronous.
 */
export const abs = mathTyped('abs', {
  number: (a: f64): f64 => Math.abs(a),
  bigint: (a: i64): i64 => (a < 0n ? -a : a),
  Complex: (a: Complex): f64 => a.abs(),
  Fraction: (a: Fraction): Fraction => a.abs(),
  BigNumber: (a: BigNumber): BigNumber => a.abs(),
  Dual: (a: Dual): Dual => a.abs(),
  Unit: (a: Unit): Unit => asUnit(a).abs() as unknown as Unit,

  // Float64Array abs (synchronous)
  Float64Array: (a: Float64Array): Float64Array => f64UnaryDispatched(a, 'abs', (x) => Math.abs(x)),
  'Array | Matrix': unaryCollection({ real: Math.abs, wasmKernel: 'abs' }),
}) as PublicAbs;

/**
 * Sign function
 */
export const sign = mathTyped('sign', {
  number: (a: f64): f64 => Math.sign(a),
  bigint: (a: i64): i64 => (a > 0n ? 1n : a < 0n ? -1n : 0n),
  Fraction: (a: Fraction): Fraction => new Fraction(BigInt(a.sign()), 1n),
  BigNumber: (a: BigNumber): BigNumber => BigNumber.fromNumber(a.sign()),
  // sign(z) = z/|z| (unit-modulus complex); sign(0) = 0 (mathjs parity).
  Complex: (a: Complex): Complex => {
    const m = Math.hypot(a.re, a.im);
    return m === 0 ? new Complex(0, 0) : new Complex(a.re / m, a.im / m);
  },

  // Float64Array sign (synchronous)
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, (x) => Math.sign(x)),
  'Array | Matrix': unaryCollection({ real: Math.sign }),
  // A unit: the sign of its value, a plain number or a BigNumber (#1860).
  ...factorySignatures('sign', ['Unit']),
});

// =============================================================================
// Power and Root Operations
// =============================================================================

/** The message of the TypeError for a matrix power of a 1-D array or matrix. */
const POW_NOT_2D =
  'pow(Array, number): expected a square 2-D matrix; use dotPow for element-wise power';

/**
 * Checks the exponent of a matrix power. Every matrix path calls this before it returns a
 * result, an empty result included, so the exponent rule does not depend on the size.
 *
 * @param b - The exponent.
 * @throws An `Error` when `b` is not an integer.
 */
function assertMatrixExponent(b: f64): void {
  if (!Number.isInteger(b)) {
    throw new Error(
      'pow: only integer exponents are supported for matrices here; ' +
        'use matrixPower(A, p) for fractional powers'
    );
  }
}

/**
 * The power of a square matrix of numbers by binary exponentiation on the native `DenseMatrix`
 * backend. A negative exponent raises the inverse, as NumPy `matrix_power` does: `A^-n` is
 * `(A^-1)^n`, and a singular matrix has no negative power (the inverse throws). The 0 x 0 matrix
 * `[]` gives `[]` for every integer exponent.
 *
 * @param m - The square matrix as a nested array.
 * @param b - The exponent, an integer.
 * @returns The power as a nested array.
 * @throws A `RangeError` when `m` is not square, an `Error` when `b` is not an integer, and the
 *   error of `inv` when `b` is negative and `m` is singular.
 */
function matrixPowNumber(m: number[][], b: f64): number[][] {
  const n = m.length;
  if (m.some((row) => row.length !== n)) {
    throw notSquareError(`pow: matrix must be square (got ${n}×${m[0]?.length ?? 0})`);
  }
  assertMatrixExponent(b);
  if (n === 0) return [];
  const base = DenseMatrix.fromArray(b < 0 ? (divideInverse()(m) as number[][]) : m);
  return integerPower(base, Math.abs(b), DenseMatrix.identity(n), (x, y) =>
    backendManager.multiply(x, y)
  ).toArray();
}

function integerPower<T>(base: T, exponent: number, identity: T, product: (a: T, b: T) => T): T {
  let result = identity;
  while (exponent > 0) {
    if (exponent % 2 === 1) result = product(result, base);
    exponent = Math.floor(exponent / 2);
    if (exponent > 0) base = product(base, base);
  }
  return result;
}

/** Keep exact scalar entries out of the binary64 matrix backend. */
function matrixPowRows(rows: unknown[][], exponent: number): unknown[][] {
  if (isNumberMatrix(rows)) return matrixPowNumber(rows, exponent);
  const n = rows.length;
  if (!rows.every((row) => Array.isArray(row) && row.length === n)) {
    throw notSquareError('pow: matrix must be square');
  }
  assertMatrixExponent(exponent);
  const isExact = (x: unknown) => typeof x === 'bigint' || isBigNumber(x) || isFraction(x);
  if (!rows.every((row) => row.every((x) => typeof x === 'number' || isExact(x)))) {
    return matrixPowNumber(rows as number[][], exponent);
  }
  const decimal = rows.some((row) => row.some(isBigNumber));
  const rational = !decimal && (exponent < 0 || rows.some((row) => row.some(isFraction)));
  const scalar = decimal
    ? (v: number) => BigNumber.fromNumber(v)
    : rational
      ? (v: number) => new Fraction(v)
      : BigInt;
  const identity = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => scalar(Number(i === j)))
  );
  // Lift integer entries before inversion, where exact quotients can be fractional.
  const promoted =
    decimal || rational
      ? rows.map((row) =>
          row.map((value) => {
            if (typeof value !== 'bigint') return value;
            return decimal ? BigNumber.fromBigInt(value) : new Fraction(value);
          })
        )
      : rows;
  const base = exponent < 0 ? (divideInverse()(promoted) as unknown[][]) : promoted;
  return integerPower(base, Math.abs(exponent), identity, matrixProduct);
}

/**
 * The power of a boxed dense matrix (from `matrix()`), in the boxed class. The shape comes from
 * `collectionSize`, because a 0 x n matrix converts to `[]` and loses its shape.
 *
 * @param a - The boxed matrix.
 * @param b - The exponent, an integer.
 * @returns A boxed `n` x `n` matrix.
 * @throws A `TypeError` for a 1-D matrix, a `RangeError` for a matrix that is not square, and an `Error` for a bad exponent.
 */
function powBoxedDense(a: { toArray(): unknown }, b: f64): BridgeDenseMatrix {
  const size = collectionSize(a);
  if (size.length === 1 && size[0] > 0) throw new TypeError(POW_NOT_2D);
  const n = squareOrder('pow', size);
  const data = matrixPowRows(n === 0 ? [] : (a.toArray() as unknown[][]), b);
  return denseOfSize(data, [n, n]);
}

/**
 * Power function
 */
export const pow = mathTyped('pow', {
  // Hot cases stay inline.
  'number, number': (a: f64, b: f64): f64 | Complex => powReal(a, b),
  // An integer power of an integer is an integer: two bigints give a bigint, and the type does not
  // depend on the value of the exponent (#1872). A negative exponent leaves the integers, so it is
  // a RangeError that names the exact rational form, pow(fraction(a), b) (before #1872 it returned
  // that Fraction, a result type that depended on the sign of b). JavaScript's own `2n ** -1n`
  // is a RangeError as well.
  'bigint, bigint': (a: i64, b: i64): i64 => {
    if (b < 0n) {
      throw new RangeError(
        `pow: the negative exponent ${b} of a bigint leaves the integers; use pow(fraction(${a}), ${b}) for the exact rational`
      );
    }
    return a ** b;
  },
  // A bigint with a number gives a number, as `add` and `multiply` do (#1872; before,
  // `pow(5n, 2)` was the Fraction 25).
  'bigint, number': (a: i64, b: f64): f64 | Complex => powReal(bigintToNumber(a), b),
  'number, bigint': (a: f64, b: i64): f64 | Complex => powReal(a, bigintToNumber(b)),

  // Rich-type policy cases DELEGATE to core's scalar `pow`, which correctly guards
  // non-integer exponents of exact types (falling back to double-precision Math.pow,
  // returning a plain number). The old inline copies were buggy:
  //   pow(BigNumber(2), 0.5)  -> 1     (unguarded a.pow(0.5); core -> 1.4142…)
  //   pow(Fraction(3), 2.9)   -> 27    (silently floored via a.pow(Math.floor(b)); core -> 24.19…)
  'Complex, number': (a: Complex, b: f64): Complex => corePow(a, b) as Complex,
  'Complex, Complex': (a: Complex, b: Complex): Complex => corePow(a, b) as Complex,
  'Fraction, number': (a: Fraction, b: f64): Fraction | f64 => corePow(a, b) as Fraction | f64,
  'Fraction, Fraction': (a: Fraction, b: Fraction): Fraction | f64 =>
    corePow(a, b) as Fraction | f64,
  // A BigNumber base takes the BigNumber kernel shared with the factory `pow` (mathjs rules).
  'BigNumber, number': (a: BigNumber, b: f64): BigNumber | Complex =>
    powBigNumberWith(a, mathTyped.convert(b, 'BigNumber') as BigNumber, isPredictableMode()),
  'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): BigNumber | Complex =>
    powBigNumberWith(a, b, isPredictableMode()),
  // Dual numbers (forward-mode AD): constant or variable exponent.
  'Dual, number': (a: Dual, b: f64): Dual => a.powConst(b),
  'Dual, Dual': (a: Dual, b: Dual): Dual => a.pow(b),
  // Dimensional power, including physics-mode `e^2` (elementary charge squared).
  'Unit, number': (a: Unit, b: f64): Unit | f64 => a.pow(b) as Unit | f64,
  // A BigNumber exponent keeps a BigNumber value (plan G06, #1860).
  ...factorySignatures('pow', ['Unit,BigNumber']),

  // Matrix power A^n for a square 2-D array and an integer n, via binary exponentiation on the
  // native DenseMatrix backend (accelerated matmul, B2); a negative n raises the inverse (#1860).
  // Element-wise power is `dotPow`; fractional matrix powers need an eigendecomposition: use
  // the async `matrixPower(A, p)`.
  // A matrix argument gives a matrix of a class that the argument decides (#1264, #1278). The shape
  // is read here, before the Matrix to Array conversion, because a 0 x n matrix converts to [].
  'DenseMatrix, number': (a: DenseMatrix, b: f64) => {
    if (!isDenseMatrix(a)) return powBoxedDense(a as never, b);
    const n = squareOrder('pow', collectionSize(a));
    if (n === 0) {
      assertMatrixExponent(b);
      return DenseMatrix.zeros(0, 0);
    }
    return DenseMatrix.fromArray(matrixPowNumber(a.toArray(), b));
  },
  // A non-empty sparse matrix gives a dense matrix, as mathjs does. The 0 x 0 matrix keeps its kind.
  'SparseMatrix, number': (a: SparseLike, b: f64) => {
    const n = squareOrder('pow', collectionSize(a));
    if (n === 0) {
      assertMatrixExponent(b);
      return isSparseMatrix(a)
        ? SparseMatrix.fromDense(DenseMatrix.zeros(0, 0))
        : sparseOfSize([], [0, 0]);
    }
    return denseOfSize(matrixPowRows(sparseToArray(a), b), [n, n]);
  },
  'Array, number': (a: unknown[], b: f64): unknown[][] => {
    // [] is the 0 x 0 matrix, the only Array form of an empty matrix
    if (a.length > 0 && !Array.isArray(a[0])) throw new TypeError(POW_NOT_2D);
    return matrixPowRows(a as unknown[][], b);
  },
});

/**
 * Square root. The Float64Array signature is synchronous.
 */
export const sqrt = mathTyped('sqrt', {
  Unit: (a: Unit): Unit => (factoryScope.sqrt as (value: Unit) => Unit)(a),
  bigint: (a: i64): f64 | Complex => sqrtReal(bigintToNumber(a)),
  number: (a: f64): f64 | Complex => sqrtReal(a),
  Complex: (a: Complex): Complex => a.sqrt(),
  BigNumber: (a: BigNumber): BigNumber | Complex => sqrtBigNumberWith(a, isPredictableMode()),
  // A Fraction has no exact square root in general. Use the number path. The result is a
  // number for x >= 0 and a Complex for x < 0 (#1044).
  Fraction: (a: Fraction): f64 | Complex => sqrtReal(a.valueOf()),
  Dual: (a: Dual): Dual => a.sqrt(),

  // Float64Array sqrt (synchronous)
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, (x) => Math.sqrt(x)),
  'Array | Matrix': unaryCollection({ real: Math.sqrt, inRealDomain: staysRealSqrt }),
}) as PublicSqrt;

/**
 * Square. The Float64Array signature is synchronous.
 */
export const square = mathTyped('square', {
  Unit: (a: Unit): Unit => (factoryScope.square as (value: Unit) => Unit)(a),
  number: (a: f64): f64 => a * a,
  bigint: (a: i64): i64 => a * a,
  Complex: (a: Complex): Complex => a.multiply(a),
  Fraction: (a: Fraction): Fraction => a.multiply(a),
  BigNumber: (a: BigNumber): BigNumber => a.multiply(a),
  Dual: (a: Dual): Dual => a.square(),

  // Float64Array square (synchronous)
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, (x) => x * x),
  'Array | Matrix': unaryCollection({ real: (x) => x * x }),
});

/**
 * Cube
 */
export const cube = mathTyped('cube', {
  Unit: (a: Unit): Unit => (factoryScope.cube as (value: Unit) => Unit)(a),
  number: (a: f64): f64 => a * a * a,
  bigint: (a: i64): i64 => a * a * a,
  Complex: (a: Complex): Complex => a.multiply(a).multiply(a),
  Fraction: (a: Fraction): Fraction => a.multiply(a).multiply(a),
  BigNumber: (a: BigNumber): BigNumber => a.multiply(a).multiply(a),
  Dual: (a: Dual): Dual => a.powConst(3),

  // Float64Array cube (synchronous)
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, (x) => x * x * x),
  'Array | Matrix': unaryCollection({ real: (x) => x * x * x }),
});

/**
 * Cube root
 */
export const cbrt = mathTyped('cbrt', {
  // A Fraction takes the number row, as `sqrt` does (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: f64): f64 => Math.cbrt(a),
  // The principal cube root of core `Complex.cbrt`, the mathjs formula (`pow(1 / 3)` rounds
  // differently).
  Complex: (a: Complex): Complex => a.cbrt(),
  BigNumber: (a: BigNumber): BigNumber => a.cbrt(),
  Unit: (a: Unit): Unit => (factoryScope.cbrt as (value: Unit) => Unit)(a),
  Dual: (a: Dual): Dual => a.powConst(1 / 3),

  // Two-argument allRoots forms (mathjs parity). When `allRoots` is true, all
  // three complex cube roots are returned (principal first); otherwise the
  // principal complex root. The real `number` case routes through the complex
  // path exactly like mathjs `cbrt(8, true)` → [2, -1±i√3].
  'number, boolean': (a: f64, allRoots: boolean): Complex | Complex[] => {
    const z = new Complex(a, 0);
    return allRoots ? z.cbrtRoots() : z.cbrt();
  },
  'Complex, boolean': (a: Complex, allRoots: boolean): Complex | Complex[] =>
    allRoots ? a.cbrtRoots() : a.cbrt(),

  // Float64Array cbrt (synchronous)
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, (x) => Math.cbrt(x)),
  'Array | Matrix': unaryCollection({ real: Math.cbrt }),
});

/**
 * N-th root
 */
export const nthRoot = mathTyped('nthRoot', {
  'number, number': (a: f64, n: f64): f64 => nthRootReal(a, n),
  number: (a: f64): f64 => nthRootReal(a, 2),
  BigNumber: (a: BigNumber): BigNumber => bigNthRoot(a, 2),
  'Complex, number': (a: Complex, n: f64): Complex => a.pow(1 / n),
  'BigNumber, number': (a: BigNumber, n: f64): BigNumber => bigNthRoot(a, n),
  'BigNumber, BigNumber': (a: BigNumber, n: BigNumber): BigNumber => bigNthRoot(a, n.toNumber()),
  'Array | Matrix': mapEachLeaf((self, x) => self(x)),
  'Array | Matrix, number': mapEachLeaf((self, x, n) => self(x, n)),
  // A BigNumber root gives BigNumber elements, as the scalar row does (#1860). Without this row
  // the root converted to a number.
  'Array | Matrix, BigNumber': mapEachLeaf((self, x, n) => self(x, n)),
  // A collection of roots: the element-wise matrix algorithms of the factory, with each pair of
  // elements served by the rows above (#1860).
  ...factorySignatures('nthRoot', [
    'SparseMatrix,SparseMatrix',
    'DenseMatrix,SparseMatrix',
    'Array,SparseMatrix',
    'number,SparseMatrix',
    'BigNumber,SparseMatrix',
    'DenseMatrix,DenseMatrix',
    'Array,Array',
    'Array,DenseMatrix',
    'DenseMatrix,Array',
    'SparseMatrix,DenseMatrix',
    'SparseMatrix,Array',
    'number,DenseMatrix',
    'BigNumber,DenseMatrix',
    'number,Array',
    'BigNumber,Array',
  ]),
});

/**
 * Real n-th root of a BigNumber. The function computes the exponent 1/n in BigNumber
 * precision, not as a double. A negative base with an odd integer root gives
 * a negative real root.
 */
function bigNthRoot(a: BigNumber, n: f64): BigNumber {
  if (n === 0) {
    throw new Error('Root must be non-zero');
  }
  if (a.isNegative() && Number.isInteger(n) && Math.abs(n) % 2 === 1) {
    return bigNthRoot(a.neg(), n).neg();
  }
  // A negative base has no real root for an even or a fractional root, as in the number path.
  if (a.isNegative()) {
    throw new Error('Root must be odd when a is negative.');
  }
  // The error of 1/n is multiplied by ln(a), so the exponent gets extra digits for its order.
  const precision = BigNumber.precision;
  const lnOrder =
    a.isZero() || !a.isFinite() ? 0 : Math.ceil(Math.log10(Math.abs(a.abs().ln().toNumber()) + 1));
  BigNumber.config({ precision: precision + NTH_ROOT_GUARD_DIGITS + lnOrder });
  try {
    return a.pow(new BigNumber(1).div(new BigNumber(n))).toSignificantDigits(precision);
  } finally {
    BigNumber.config({ precision });
  }
}

/** Extra digits for the exponent 1/n in `bigNthRoot`. */
const NTH_ROOT_GUARD_DIGITS = 10;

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
function roundBigNumberLive(a: BigNumber, decimals: number): BigNumber {
  const { relTol, absTol } = liveConfig();
  return roundBigNumberDecimals(a, decimals, relTol, absTol);
}

/**
 * A number rounded to `decimals` places with the live `relTol` and `absTol`. A count from 0 to 15
 * takes the mathjs kernel; any other count scales by 10^decimals (an extension, #996).
 */
function roundNumberLive(a: f64, decimals: f64): f64 {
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
function floorNumberSnapped(a: f64): f64 {
  return snapDirectedNumber(a, Math.floor);
}

/** Ceiling of a number with the mathjs snap to an integer. */
function ceilNumberSnapped(a: f64): f64 {
  return snapDirectedNumber(a, Math.ceil);
}

/** Truncation of a number toward zero, as mathjs defines it: floor above zero, else ceiling. */
function fixNumberSnapped(a: f64): f64 {
  return a > 0 ? floorNumberSnapped(a) : ceilNumberSnapped(a);
}

/**
 * The function for one call that works on many numbers: the live tolerances are read once, and
 * not once for each element (the config view reads a getter for each key). Its result for a
 * number equals the one of `floorNumberSnapped`, `ceilNumberSnapped` or `fixNumberSnapped`.
 */
function snappedNumbersOfCall(kind: 'floor' | 'ceil' | 'fix'): (a: f64) => f64 {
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

const floorBigNumberSnapped = (a: BigNumber): BigNumber =>
  snapDirectedBigNumber(a, (v) => v.floor());
const ceilBigNumberSnapped = (a: BigNumber): BigNumber => snapDirectedBigNumber(a, (v) => v.ceil());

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
function directedDecimalRows(kind: DirectedKind) {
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
const DIRECTED_FACTORY_KEYS = [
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
function nativeDirectedCollection(kind: DirectedKind, key: string) {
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
function assertIntegerDecimals(decimals: f64): void {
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
  logQuotient ??= factoryImplementation('log', 'any,any', log as unknown as TypedFunction);
  return logQuotient(x, base);
}

export const log = mathTyped('log', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  ...mixedFractionLogGuards,
  number: (a: f64): f64 | Complex => logReal(a),
  Complex: (a: Complex): Complex => a.log(),
  BigNumber: (a: BigNumber): BigNumber | Complex => logBigNumberWith(a, isPredictableMode()),
  Dual: (a: Dual): Dual => a.log(),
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
}) as PublicLog;

/**
 * Base-10 logarithm
 */
export const log10 = mathTyped('log10', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: f64): f64 | Complex => log10Real(a),
  Complex: (a: Complex): Complex => a.log().divide(Complex.fromNumber(Math.LN10)),
  BigNumber: (a: BigNumber): BigNumber | Complex => logBigNumberScaled(a, 'log10', Math.LN10),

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
      (factoryScope.divideScalar as ScalarOp)(self(value), (log as (x: unknown) => unknown)(base))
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

// =============================================================================
// Rounding Operations
// =============================================================================

/**
 * Round to a decimal count (default 0), with the tie rule of mathjs 15.2.0 for each type (#996):
 * a number and a BigNumber round a tie away from zero, after a snap to the live `relTol`
 * (`round(-2.5)` is -3, `round(1.005, 2)` is 1.01); a Fraction rounds it toward +Infinity
 * (fraction.js); a Complex rounds each part toward +Infinity (complex.js).
 */
export const round = mathTyped('round', {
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
  ...factorySignatures('floor', DIRECTED_FACTORY_KEYS),
  'DenseMatrix,number': nativeDirectedCollection('floor', 'DenseMatrix,number'),
  'SparseMatrix,number': nativeDirectedCollection('floor', 'SparseMatrix,number'),
  'number,Matrix': nativeDirectedCollection('floor', 'number,Matrix'),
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
  ...factorySignatures('ceil', DIRECTED_FACTORY_KEYS),
  'DenseMatrix,number': nativeDirectedCollection('ceil', 'DenseMatrix,number'),
  'SparseMatrix,number': nativeDirectedCollection('ceil', 'SparseMatrix,number'),
  'number,Matrix': nativeDirectedCollection('ceil', 'number,Matrix'),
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
  // The keys of the fix factory differ from those of ceil and floor: a number with a BigNumber
  // count, a BigNumber with a number count, and one Matrix row for both storages.
  ...factorySignatures('fix', [
    'number,BigNumber',
    'BigNumber,number',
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
    'Matrix,number',
    'Matrix,BigNumber',
    'number,Array',
    'Complex,Array',
    'Fraction,Array',
    'BigNumber,Array',
    'number,Matrix',
    'Complex,Matrix',
    'Fraction,Matrix',
    'BigNumber,Matrix',
  ]),
  'Matrix,number': nativeDirectedCollection('fix', 'Matrix,number'),
  'number,Matrix': nativeDirectedCollection('fix', 'number,Matrix'),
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

/**
 * Floored integer division: the largest integer q with q·b ≤ a for b > 0 (the smallest with
 * q·b ≥ a for b < 0), so that `a = floorDivide(a, b) * b + mod(a, b)` with the floored `mod`
 * (the sign of the divisor). Two bigints give the exact bigint (`divide` of two bigints is the
 * exact Fraction since #1872), a Fraction or a BigNumber the integer of its type, two numbers a
 * number. A zero divisor: a RangeError for bigints, Infinity/NaN for numbers (floor of a / 0).
 *
 * @example
 * floorDivide(7n, 2n)   // 3n
 * floorDivide(-7n, 2n)  // -4n
 * floorDivide(7, -2)    // -4
 */
export const floorDivide = mathTyped('floorDivide', {
  'number, number': (a: f64, b: f64): f64 => {
    if (b === 0 || !Number.isFinite(a) || !Number.isFinite(b)) return Math.floor(a / b);
    // a − mod(a, b) is a multiple of b; its quotient is an integer up to rounding.
    return Math.round((a - modWithFloor(a, b, floorNumberSnapped)) / b);
  },
  'bigint, bigint': (a: i64, b: i64): i64 => {
    if (b === 0n) throw new RangeError('floorDivide: division by zero');
    const q = a / b;
    return a % b !== 0n && a < 0n !== b < 0n ? q - 1n : q;
  },
  'Fraction, Fraction': (a: Fraction, b: Fraction): Fraction => a.divide(b).floor(),
  'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): BigNumber => a.div(b).floor(),
});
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

const XGCD_INTEGER_MESSAGE = 'Parameters in function xgcd must be integer numbers';

/** Floored quotient `a / b` for the number and BigNumber xgcd paths (not mathjs `_xgcdBigint`). */
function floorDivBigInt(a: bigint, b: bigint): bigint {
  const q = a / b;
  return a % b !== 0n && a < 0n !== b < 0n ? q - 1n : q;
}

/**
 * Extended Euclid on bigints for **number** inputs (floored division). See the comment on
 * `xgcdBigIntTruncating` for the bigint-native path.
 */
function xgcdBigIntFloored(a: bigint, b: bigint): [bigint, bigint, bigint] {
  let x = 0n;
  let lastx = 1n;
  let y = 1n;
  let lasty = 0n;
  while (b !== 0n) {
    const q = floorDivBigInt(a, b);
    const r = a - q * b;
    const tx = x;
    x = lastx - q * x;
    lastx = tx;
    const ty = y;
    y = lasty - q * y;
    lasty = ty;
    a = b;
    b = r;
  }
  return a < 0n ? [-a, -lastx, -lasty] : [a, a !== 0n ? lastx : 0n, lasty];
}

/**
 * mathjs 15.3.0 `_xgcdBigint` (truncating `a / b`). Used when either operand is a bigint.
 */
function xgcdBigIntTruncating(a: bigint, b: bigint): [bigint, bigint, bigint] {
  // mathjs 15.3.0 `_xgcdBigint` (node_modules/mathjs/.../xgcd.js): truncating `a / b`, not floored.
  let x = 0n;
  let lastx = 1n;
  let y = 1n;
  let lasty = 0n;
  while (b !== 0n) {
    const q = a / b;
    const r = a - q * b;
    const tx = x;
    x = lastx - q * x;
    lastx = tx;
    const ty = y;
    y = lasty - q * y;
    lasty = ty;
    a = b;
    b = r;
  }
  return a < 0n ? [-a, -lastx, -lasty] : [a, a !== 0n ? lastx : 0n, lasty];
}

/**
 * `xgcd` of two BigNumbers. The three results are exact integers at every precision (a Bezout
 * coefficient has about as many digits as an operand, and a rounded one breaks `a*x + b*y = g`).
 * As in mathjs, the middle result of `xgcd(0, 0)` is the number 0.
 * @throws Error when an operand is NaN, Infinity or not an integer
 */
function xgcdBigNumber(a: BigNumber, b: BigNumber): [BigNumber, BigNumber | number, BigNumber] {
  if (!a.isInteger() || !b.isInteger()) throw new Error(XGCD_INTEGER_MESSAGE);
  const [g, x, y] = xgcdBigIntFloored(a.toBigInt(), b.toBigInt());
  return [BigNumber.fromBigInt(g), g === 0n ? 0 : BigNumber.fromBigInt(x), BigNumber.fromBigInt(y)];
}

/** The largest safe integer as a bigint. */
const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);

/**
 * `xgcd` of two numbers. The loop runs on bigints, so it is exact. A Bezout coefficient above
 * 2^53 does not convert to a number without rounding, and a rounded coefficient breaks
 * `a*x + b*y = g` (`xgcd(2^60, 3)`: y = -384307168202282325 becomes -384307168202282300).
 * The gcd always converts exactly: it is a power of two times a divisor of the odd parts of
 * the operands, which have at most 53 bits.
 * @throws Error when an operand is NaN, Infinity or not an integer
 * @throws RangeError when a coefficient is not a safe integer
 */
function xgcdNumber(a: f64, b: f64): [f64, f64, f64] {
  if (!Number.isInteger(a) || !Number.isInteger(b)) throw new Error(XGCD_INTEGER_MESSAGE);
  const [g, x, y] = xgcdBigIntFloored(BigInt(a), BigInt(b));
  for (const c of [x, y]) {
    if (c > MAX_SAFE_BIGINT || c < -MAX_SAFE_BIGINT) {
      throw new RangeError(
        'A coefficient of xgcd is not a safe integer: use bigint or BigNumber operands for the exact result'
      );
    }
  }
  return [Number(g), Number(x), Number(y)];
}

/**
 * Extended greatest common divisor
 * Returns [gcd, x, y] where gcd = a*x + b*y (Bezout coefficients). The operands must be integers.
 * The results of two BigNumbers (or a BigNumber and a number) are BigNumbers. For two numbers a
 * coefficient above 2^53 throws a RangeError; bigint and BigNumber operands give it exactly.
 */
export const xgcd = mathTyped('xgcd', {
  'number, number': xgcdNumber,
  'bigint, bigint': (a: i64, b: i64): [i64, i64, i64] => xgcdBigIntTruncating(a, b),
  'bigint, number': (a: i64, b: f64) => {
    if (!Number.isInteger(b)) throw new Error(`xgcd: second argument ${b} not an integer`);
    return xgcdBigIntTruncating(a, BigInt(b));
  },
  'number, bigint': (a: f64, b: i64) => {
    if (!Number.isInteger(a)) throw new Error(`xgcd: first argument ${a} not an integer`);
    return xgcdBigIntTruncating(BigInt(a), b);
  },
  'BigNumber, BigNumber': xgcdBigNumber,
  'BigNumber, number': (a: BigNumber, b: f64) => xgcdBigNumber(a, BigNumber.fromNumber(b)),
  'number, BigNumber': (a: f64, b: BigNumber) => xgcdBigNumber(BigNumber.fromNumber(a), b),
  // As in mathjs, the middle result of `xgcd(0, 0)` is the number 0.
  'Fraction, Fraction': (a: Fraction, b: Fraction): [Fraction, Fraction | number, Fraction] => {
    if (!a.isInteger() || !b.isInteger()) throw new Error(XGCD_INTEGER_MESSAGE);
    const [g, x, y] = xgcdBigIntFloored(a.numerator, b.numerator);
    return [new Fraction(g, 1n), g === 0n ? 0 : new Fraction(x, 1n), new Fraction(y, 1n)];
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
  if (p === 2) {
    // An infinite entry gives Infinity, also with a NaN entry; else a NaN entry gives NaN (the
    // IEEE rule of `hypot`, #1259). The singular value iteration cannot read a non-finite entry
    // (#1285).
    let nan = false;
    for (const row of data) {
      for (const x of row) {
        if (x === Infinity || x === -Infinity) return Infinity;
        if (Number.isNaN(x)) nan = true;
      }
    }
    if (nan) return NaN;
    // spectral norm = largest singular value
    const sv = singularValues(data);
    return sv.length > 0 ? Math.max(...sv) : 0;
  }
  throw new Error(`Unsupported matrix norm p=${String(p)} (use 'fro', 1, 2, or Infinity)`);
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

/** The norm of a 1-D or 2-D array; see {@link norm}. */
function arrayNorm(arr: unknown[], p?: f64 | string): unknown {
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

  // Array: a flat vector uses the vector norm; a 2-D array is a matrix, whose default is the
  // 2-norm (largest singular value), as in mathjs. An array with a BigNumber, Fraction or Complex
  // entry takes the exact factory norm (#1043). A matrix uses the same rows as its array.
  Array: (arr: unknown[]): unknown => arrayNorm(arr),
  'Array, number': (arr: unknown[], p: f64): unknown => arrayNorm(arr, p),
  'Array, string': (arr: unknown[], p: string): unknown => arrayNorm(arr, p),
  'DenseMatrix | SparseMatrix': (m: { toArray(): unknown }): unknown => boxedNorm(m),
  'DenseMatrix | SparseMatrix, number | string': boxedNorm,

  // Float64Array norm (Euclidean), synchronous. The worker version is computePool.norm.
  Float64Array: (a: Float64Array): f64 => {
    // Scaled (LAPACK dnrm2), not `sqrt(sum(x*x))` — squaring before adding overflows to Infinity
    // around 1e200 and flushes to ZERO around 1e-200. See `norm2`.
    return norm2(a);
  },
});

// =============================================================================
// Hyperbolic Functions
// =============================================================================

/**
 * Hyperbolic sine
 */
export const sinh = mathTyped('sinh', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: f64): f64 => Math.sinh(a),
  Complex: (a: Complex): Complex => a.sinh(),
  BigNumber: (a: BigNumber): BigNumber => a.sinh(),

  // Float64Array sinh (synchronous)
  Float64Array: (a: Float64Array): Float64Array =>
    f64UnaryDispatched(a, 'sinh', (x) => Math.sinh(x)),
  'Array | Matrix': unaryCollection({ real: Math.sinh, wasmKernel: 'sinh' }),
}) as PublicSinh;

/**
 * Hyperbolic cosine
 */
export const cosh = mathTyped('cosh', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: f64): f64 => Math.cosh(a),
  Complex: (a: Complex): Complex => a.cosh(),
  BigNumber: (a: BigNumber): BigNumber => a.cosh(),

  // Float64Array cosh (synchronous)
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, (x) => Math.cosh(x)),
  'Array | Matrix': unaryCollection({ real: Math.cosh }),
}) as PublicCosh;

/**
 * Hyperbolic tangent
 */
export const tanh = mathTyped('tanh', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: f64): f64 => Math.tanh(a),
  Complex: (a: Complex): Complex => a.tanh(),
  BigNumber: (a: BigNumber): BigNumber => a.tanh(),

  // Float64Array tanh (synchronous)
  Float64Array: (a: Float64Array): Float64Array =>
    f64UnaryDispatched(a, 'tanh', (x) => Math.tanh(x)),
  'Array | Matrix': unaryCollection({ real: Math.tanh, wasmKernel: 'tanh' }),
}) as PublicTanh;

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

function assertNonemptyMatrixReduction(m: unknown, quantity: string): void {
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
  };
  for (const x of EXTREMUM_TYPES) {
    for (const y of EXTREMUM_TYPES) {
      if (x !== y) signatures[`${x}, ${y}`] = (a: unknown, b: unknown): unknown => exact(a, b);
    }
  }
  return signatures;
}

type ExtremumScalar = number | bigint | BigNumber | Fraction;

interface ExtremumCall extends Omit<TypedFunction, never> {
  (data: Float64Array): number;
  <T extends ExtremumScalar>(first: T, ...rest: T[]): T;
  <T extends ExtremumScalar>(data: readonly T[] | readonly (readonly T[])[]): T;
  <T extends ExtremumScalar>(data: readonly (readonly T[])[], axis: number): T[];
  (...args: unknown[]): unknown;
  readonly signatures: Readonly<Record<string, (...args: unknown[]) => unknown>>;
}

/**
 * Minimum of values. The Float64Array signature is synchronous.
 */
export const min = mathTyped('min', extremumSignatures('min')) as ExtremumCall;

/**
 * Maximum of values. The Float64Array signature is synchronous.
 */
export const max = mathTyped('max', extremumSignatures('max')) as ExtremumCall;

// =============================================================================
// Statistical Operations
// =============================================================================

/**
 * Sum. The Float64Array signature is synchronous.
 */
/**
 * Exactly-rounded sum — the equivalent of Python's `math.fsum` / NumPy's `math.fsum` idiom.
 *
 * `sum` uses pairwise summation, which is accurate to ~machine epsilon and free. But pairwise
 * cannot recover a value that has already been annihilated by catastrophic cancellation:
 *
 *     sum([1e16, 1, -1e16])   ->  0     (so does np.sum — the 1 is lost the moment it meets 1e16)
 *     fsum([1e16, 1, -1e16])  ->  1     (exact)
 *
 * Neumaier compensation tracks the low-order bits each addition discards and folds them back in.
 * ~2-4x slower than `sum`, so it is opt-in. Reach for it when the result is a small difference of
 * large terms: conservation checks, residuals, long-running accumulators.
 */
export const fsum = mathTyped('fsum', {
  Array: (arr: f64[]): f64 => neumaierSum(numberVector('fsum', arr)),
  Float64Array: (a: Float64Array): f64 => neumaierSum(a),
});

/**
 * The pairwise sum of an array whose leaves are all numbers, at any depth. A nested array gives
 * the same bits as its flat form. Returns `undefined` when any leaf is not a number, so the
 * caller can use the exact sum.
 */
function numberSum(arr: unknown[]): number | undefined {
  const flat = pairwiseSumChecked(arr);
  if (flat !== undefined) return flat;
  const leaves = numberLeaves(arr, false);
  return leaves === undefined ? undefined : pairwiseSum(leaves);
}

export const sum = mathTyped('sum', {
  // PAIRWISE summation, not `total += arr[i]`.
  //
  // Naive accumulation lets the running total grow large while the addends stay small, so each
  // addition rounds off a bit more of the total: error grows as O(n)*eps. Measured on 1e6 copies
  // of 0.1 (exact answer 100000):
  //
  //     naive (what shipped)  relative error 1.3e-11
  //     pairwise (this)       relative error 2.9e-16   <- identical to NumPy's np.sum
  //
  // We were ~46,000x less accurate than NumPy on a bog-standard `sum`, and `mean`/`std`/`variance`
  // all inherit it. Pairwise costs the same number of additions — the naive loop was simply worse.
  // For catastrophic cancellation (e.g. [1e16, 1, -1e16], which pairwise AND np.sum both
  // annihilate to 0) use `fsum`.
  Array: (arr: unknown[]): unknown => numberSum(arr) ?? exactReductions('sum').sum(arr),
  Matrix: (m: unknown): unknown => {
    const v = (m as { valueOf(): unknown }).valueOf();
    return (Array.isArray(v) ? numberSum(v) : undefined) ?? exactReductions('sum').sum(m);
  },
  'Array, number | BigNumber': (arr: unknown, dim: unknown): unknown =>
    exactReductions('sum').sum(arr, dim),
  'Matrix, number | BigNumber': (m: unknown, dim: unknown): unknown =>
    exactReductions('sum').sum(m, dim),

  // Synchronous pairwise sum on typed arrays (no worker pool).
  Float64Array: (a: Float64Array): f64 => pairwiseSum(a),
  Float32Array: (a: Float32Array): f64 => pairwiseSum(a),
  // sum(a, b, c, ...): the values as separate arguments, as in mathjs. The array form
  // computes the result, so an exact scalar type stays exact.
  '...number | bigint | Fraction | BigNumber | Complex | Unit': (values: unknown[]): unknown =>
    sum(values) as unknown,
});

/**
 * Synchronous pairwise mean. Returns a number for `number[]`, `Float32Array` and `Float64Array`.
 * The worker-pool mean is `parallelStatMean` and returns a Promise.
 */
function meanOfNumeric(xs: ArrayLike<number>, total = pairwiseSum(xs)): f64 {
  const n = xs.length;
  if (n === 0) return NaN;
  if (Number.isFinite(total)) return total / n;

  // A sum can overflow even though the mean lies between the finite inputs.
  // Divide by the largest magnitude first, then rescale after dividing by n.
  let scale = 0;
  for (let i = 0; i < n; i++) {
    const magnitude = Math.abs(xs[i]);
    if (!Number.isFinite(magnitude)) return total / n;
    scale = Math.max(scale, magnitude);
  }
  const normalized = Float64Array.from(xs, (x) => x / scale);
  return (pairwiseSum(normalized) / n) * scale;
}

/**
 * The data of a mean, variance or std call: a typed array or an array is itself, and a Matrix
 * gives its `toArray()` (or `valueOf()`) when that is an array. Anything else (a Fraction, BigNumber, Complex,
 * string, ...) is not data, so the caller uses the exact factory.
 */
function statData(input: unknown): ArrayLike<unknown> | undefined {
  if (input instanceof Float64Array || input instanceof Float32Array) return input;
  if (Array.isArray(input)) return input;
  if (input !== null && typeof input === 'object') {
    const o = input as { toArray?: () => unknown; valueOf(): unknown };
    const v = typeof o.toArray === 'function' ? o.toArray() : o.valueOf();
    if (Array.isArray(v)) return v;
  }
  return undefined;
}

/**
 * The number leaves of a nested array, in order, dropping NaN when `skipNaN`. `undefined` when a
 * leaf is not a number. Flat and nested input give the same leaves.
 */
function numberLeaves(xs: ArrayLike<unknown>, skipNaN: boolean): number[] | undefined {
  const out: number[] = [];
  const collect = (ys: ArrayLike<unknown>): boolean => {
    for (let i = 0; i < ys.length; i++) {
      const y = ys[i];
      if (typeof y === 'number') {
        if (!skipNaN || !Number.isNaN(y)) out.push(y);
      } else if (!Array.isArray(y) || !collect(y)) {
        return false;
      }
    }
    return true;
  };
  return collect(xs) ? out : undefined;
}

/** Mean of number data at any depth, or `undefined` for exact data. */
function meanOfData(xs: ArrayLike<unknown>): f64 | undefined {
  const flat = pairwiseSumChecked(xs);
  if (flat !== undefined) return meanOfNumeric(xs as ArrayLike<number>, flat);
  const leaves = numberLeaves(xs, false);
  return leaves === undefined ? undefined : meanOfNumeric(leaves);
}

/** The mean of number data, or `undefined` when the data is exact. */
function meanOfInput(input: unknown, skipNaN: boolean): f64 | undefined {
  const xs = statData(input);
  if (xs === undefined) return undefined;
  if (!skipNaN) return meanOfData(xs);
  const leaves = numberLeaves(xs, true);
  return leaves === undefined ? undefined : meanOfData(leaves);
}

/**
 * True when `xs` has the shape that the number kernel reduces along a dimension: a vector of
 * numbers, or a rectangular grid of number rows. Allocates nothing.
 */
function isNumberGrid(xs: ArrayLike<unknown>): boolean {
  if (xs.length === 0 || !Array.isArray(xs[0])) {
    for (let i = 0; i < xs.length; i++) if (typeof xs[i] !== 'number') return false;
    return true;
  }
  const cols = (xs[0] as unknown[]).length;
  for (let r = 0; r < xs.length; r++) {
    const row = xs[r];
    if (!Array.isArray(row) || row.length !== cols) return false;
    for (let c = 0; c < cols; c++) if (typeof row[c] !== 'number') return false;
  }
  return true;
}

/**
 * True when `input` is number data in the shape of the number kernel. The dimension path checks
 * `input` before the dimension path reduces. Other data (exact values, 3-D or ragged arrays) goes to the factory path,
 * which reduces any number of dimensions.
 */
function isNumberData(input: unknown): boolean {
  const xs = statData(input);
  return xs !== undefined && isNumberGrid(xs);
}

function meanAlongData(
  input: unknown,
  dim: number | { valueOf(): number },
  skipNaN: boolean
): number | number[] | undefined {
  return isNumberData(input) ? reduceNumericMatrix(input, dim, skipNaN, meanOfNumeric) : undefined;
}

/**
 * The leaves of exact data at any depth, in order. With `skipNaN`, the function drops the leaves that the
 * factory `isNaN` reports.
 */
function exactLeaves(
  xs: ArrayLike<unknown>,
  skipNaN: boolean,
  isNaNOf: (x: unknown) => unknown
): unknown[] {
  const out: unknown[] = [];
  const collect = (ys: ArrayLike<unknown>): void => {
    for (let i = 0; i < ys.length; i++) {
      const y = ys[i];
      if (Array.isArray(y)) collect(y);
      else if (!skipNaN || isNaNOf(y) !== true) out.push(y);
    }
  };
  collect(xs);
  return out;
}

/** The number of array levels of `xs`, read along its first elements. */
function arrayDepth(xs: unknown): number {
  let depth = 0;
  for (let y = xs; Array.isArray(y); y = y[0]) depth++;
  return depth;
}

/** Apply `reduce` to each slice of `xs` along `dim`. The result has one level less than `xs`. */
function reduceSlices(xs: unknown[], dim: number, reduce: (slice: unknown[]) => unknown): unknown {
  if (dim > 0) return xs.map((row) => reduceSlices(row as unknown[], dim - 1, reduce));
  if (!Array.isArray(xs[0])) return reduce(xs);
  return (xs[0] as unknown[]).map((_, j) =>
    reduceSlices(
      xs.map((row) => (row as unknown[])[j]),
      0,
      reduce
    )
  );
}

/**
 * Reduce exact data for a call with an options object: the whole data, or each slice along `dim`.
 * `reduce` gets the leaves of the data or the slice, with NaN dropped when `skipNaN`.
 */
function exactWithOptions(
  name: string,
  input: unknown,
  dim: number | { valueOf(): number } | undefined,
  skipNaN: boolean,
  reduce: (leaves: unknown[]) => unknown
): unknown {
  const xs = statData(input);
  if (xs === undefined) throw new TypeError(`${name}: expected an array or a matrix`);
  const { isNaN: isNaNOf } = exactReductions(name);
  const ofLeaves = (ys: ArrayLike<unknown>): unknown => reduce(exactLeaves(ys, skipNaN, isNaNOf));
  if (dim === undefined) return ofLeaves(xs);
  const d = Number(dim.valueOf());
  const depth = arrayDepth(xs);
  if (!Number.isInteger(d) || d < 0 || d >= depth) {
    throw new RangeError(`${name}: dimension ${String(d)} is out of range for ${depth}-D data`);
  }
  return reduceSlices(Array.from(xs), d, ofLeaves);
}

/** The exact mean of `leaves`. No leaves give NaN, as on number data. */
function exactMeanOf(leaves: unknown[]): unknown {
  return leaves.length === 0
    ? NaN
    : exactReductions('mean').mean(bigintDataAsFractions(leaves) ?? leaves);
}

/**
 * The exact variance of `leaves`. A `ddof` request divides the sum of squared deviations by
 * `n - ddof` and gives NaN when the divisor is not positive, as on number data.
 */
function exactVarianceOf(leaves: unknown[], request: VarianceRequest): unknown {
  const n = leaves.length;
  const ex = exactReductions('variance');
  if (request.kind === 'norm') return n === 0 ? NaN : ex.variance(leaves, request.norm);
  const divisor = n - request.ddof;
  if (divisor <= 0) return NaN;
  return ex.varianceDdof(leaves, request.ddof);
}

/** The exact variance, or with `sqrt` the standard deviation, for a call with options. */
function exactVarianceWith(
  name: 'variance' | 'std',
  input: unknown,
  dim: number | { valueOf(): number } | undefined,
  request: VarianceRequest,
  skipNaN: boolean
): unknown {
  const of =
    name === 'std'
      ? (leaves: unknown[]): unknown => exactReductions(name).sqrt(exactVarianceOf(leaves, request))
      : (leaves: unknown[]): unknown => exactVarianceOf(leaves, request);
  return exactWithOptions(name, input, dim, skipNaN, of);
}

/** The mean for a call with an options object: the number path, else the exact path. */
function meanWithOptions(
  input: unknown,
  dim: number | { valueOf(): number } | undefined,
  opts: StatReduceOptions
): number | number[] {
  const { skipNaN } = normalizationFromSecondArg(opts);
  const r = dim === undefined ? meanOfInput(input, skipNaN) : meanAlongData(input, dim, skipNaN);
  return (r ?? exactWithOptions('mean', input, dim, skipNaN, exactMeanOf)) as number | number[];
}

/**
 * The result of an exact reduction along a dimension, in the container of the number path: a
 * plain array. A matrix result becomes its array. A sparse input gives a column matrix of size
 * [n, 1]. A sparse matrix has no 1-D form, so that result becomes a 1-D array.
 */
function asAlongResult(input: unknown, result: unknown): unknown {
  const r = result as { toArray?: () => unknown[] } | null;
  if (!r || typeof r.toArray !== 'function') return result;
  const data = r.toArray();
  const sparseInput = (input as { storage?: () => string } | null)?.storage?.() === 'sparse';
  return sparseInput && data.every((row) => Array.isArray(row) && row.length === 1)
    ? data.map((row) => (row as unknown[])[0])
    : data;
}

/**
 * The data of a mean whose values are all bigints, as Fractions; `undefined` for any other data.
 * The mean of integers is a rational number, so bigint data gives an exact Fraction, as `median`
 * does, instead of a rounded number (#1860).
 */
function bigintDataAsFractions(input: unknown): unknown[] | undefined {
  const data = (
    input !== null && typeof input === 'object' && 'toArray' in input
      ? (input as { toArray(): unknown }).toArray()
      : input
  ) as unknown[];
  let all = true;
  let any = false;
  const converted = deepMap(data, (value: unknown) => {
    if (typeof value !== 'bigint') {
      all = false;
      return value;
    }
    any = true;
    return new Fraction(value, 1n);
  }) as unknown[];
  return all && any ? converted : undefined;
}

const exactMean = (...args: unknown[]): unknown => {
  const fractions = bigintDataAsFractions(args[0]);
  return fractions === undefined
    ? asAlongResult(args[0], exactReductions('mean').mean(...args))
    : asAlongResult(fractions, exactReductions('mean').mean(fractions, ...args.slice(1)));
};

export const mean = mathTyped('mean', {
  // The number keys keep `number` as their public type. Exact data is not a number, so the
  // `unknown` fallback overloads in the manifest type it; the cast marks that split.
  Array: (arr: f64[]): f64 => (meanOfInput(arr, false) ?? exactMean(arr)) as f64,
  'Array, Object': (arr: f64[], opts: StatReduceOptions): f64 =>
    meanWithOptions(arr, undefined, opts) as f64,
  'Array, number | BigNumber': (
    arr: f64[],
    dim: number | { valueOf(): number }
  ): number | number[] =>
    (meanAlongData(arr, dim, false) ?? exactMean(arr, dim)) as number | number[],
  'Array, number | BigNumber, Object': (
    arr: f64[],
    dim: number | { valueOf(): number },
    opts: StatReduceOptions
  ): number | number[] => meanWithOptions(arr, dim, opts),

  Float64Array: (a: Float64Array): f64 => meanOfNumeric(a),
  'Float64Array, Object': (a: Float64Array, opts: StatReduceOptions): f64 => {
    const { skipNaN } = normalizationFromSecondArg(opts);
    return meanOfNumeric(skipNaN ? finiteNumbers(a, true) : a);
  },
  Float32Array: (a: Float32Array): f64 => meanOfNumeric(a),
  'Float32Array, Object': (a: Float32Array, opts: StatReduceOptions): f64 => {
    const { skipNaN } = normalizationFromSecondArg(opts);
    return meanOfNumeric(skipNaN ? finiteNumbers(a, true) : a);
  },

  Matrix: (m: unknown): f64 => {
    assertNonemptyMatrixReduction(m, 'the mean');
    return (meanOfInput(m, false) ?? exactMean(m)) as f64;
  },
  'Matrix, Object': (m: unknown, opts: StatReduceOptions): f64 => {
    assertNonemptyMatrixReduction(m, 'the mean');
    return meanWithOptions(m, undefined, opts) as f64;
  },
  'Matrix, number | BigNumber': (
    m: unknown,
    dim: number | { valueOf(): number }
  ): number | number[] => (meanAlongData(m, dim, false) ?? exactMean(m, dim)) as number | number[],
  'Matrix, number | BigNumber, Object': (
    m: unknown,
    dim: number | { valueOf(): number },
    opts: StatReduceOptions
  ): number | number[] => meanWithOptions(m, dim, opts),
  // mean(a, b, c, ...): the values as separate arguments, as in mathjs. The array form
  // computes the result, so an exact scalar type stays exact.
  '...number | bigint | Fraction | BigNumber | Complex | Unit': (values: unknown[]): f64 =>
    mean(values) as f64,
  // The manifest puts `(...values: bigint[]): Fraction` ahead of the rest key (#1860), which the
  // inferred `number` of that key does not overlap, so the cast goes through `unknown`.
}) as unknown as PublicMean;

/**
 * Variance normalization, matching mathjs's `variance(array, normalization)`:
 *   - 'unbiased'    → sum2 / (n - 1)   (sample variance; mathjs DEFAULT)
 *   - 'uncorrected' → sum2 / n         (population variance)
 *   - 'biased'      → sum2 / (n + 1)
 */
export type VarNormalization = 'unbiased' | 'uncorrected' | 'biased';

/** Normalize a precomputed sum of squared deviations (`m2`) by the chosen convention. */
function varianceFromM2(m2: f64, n: i32, norm: VarNormalization): f64 {
  if (n === 0) return NaN;
  switch (norm) {
    case 'biased':
      return m2 / (n + 1);
    case 'uncorrected':
      return m2 / n;
    case 'unbiased':
      // mathjs returns 0 (not NaN) for a single value under the unbiased string.
      return n > 1 ? m2 / (n - 1) : 0;
    default:
      throw new TypeError(
        `Unknown normalization "${String(norm)}". Choose "unbiased" (default), "uncorrected", or "biased".`
      );
  }
}

/** NumPy divisor `n - ddof`. `NaN` when `ddof >= n` (degrees of freedom exhausted). */
function varianceFromDdof(m2: f64, n: i32, ddof: number): f64 {
  if (n === 0 || n <= ddof) return NaN;
  return m2 / (n - ddof);
}

function varianceFromSum(m2: f64, n: i32, request: VarianceRequest): f64 {
  return request.kind === 'ddof'
    ? varianceFromDdof(m2, n, request.ddof)
    : varianceFromM2(m2, n, request.norm);
}

/** Variance of a number vector (no NaN handling; the caller filters). */
function varianceOf(xs: ArrayLike<number>, request: VarianceRequest): f64 {
  const n = xs.length;
  return varianceFromSum(n < 2 ? 0 : sumSquaredDeviations(xs), n, request);
}

/** Variance of number data at any depth, or `undefined` for exact data. */
function varianceOfData(xs: ArrayLike<unknown>, request: VarianceRequest): f64 | undefined {
  const m2 = sumSquaredDeviationsChecked(xs);
  if (m2 !== undefined) return varianceFromSum(m2, xs.length, request);
  const leaves = numberLeaves(xs, false);
  return leaves === undefined ? undefined : varianceOf(leaves, request);
}

/** The variance of number data, or `undefined` when the data is exact. */
function varianceWith(input: unknown, request: VarianceRequest, skipNaN: boolean): f64 | undefined {
  const xs = statData(input);
  if (xs === undefined) return undefined;
  if (!skipNaN) return varianceOfData(xs, request);
  const leaves = numberLeaves(xs, true);
  return leaves === undefined ? undefined : varianceOfData(leaves, request);
}

function varianceAlong(
  input: unknown,
  dim: number | { valueOf(): number },
  request: VarianceRequest,
  skipNaN: boolean
): number | number[] {
  return reduceNumericMatrix(input, dim, skipNaN, (xs) => varianceOf(xs, request));
}

function varianceAlongData(
  input: unknown,
  dim: number | { valueOf(): number },
  request: VarianceRequest,
  skipNaN: boolean
): number | number[] | undefined {
  return isNumberData(input) ? varianceAlong(input, dim, request, skipNaN) : undefined;
}

const UNBIASED: VarianceRequest = { kind: 'norm', norm: 'unbiased' };

const exactVariance = (...args: unknown[]): unknown =>
  asAlongResult(args[0], exactReductions('variance').variance(...args));

/**
 * Variance. The Float64Array signature is synchronous.
 *
 * Defaults to **unbiased** (sample, ÷(n-1)) to match mathjs and the
 * `parallelStatVariance` variant. An optional normalization argument selects
 * 'unbiased' | 'uncorrected' (population) | 'biased'. See VarNormalization.
 */
export const variance = mathTyped('variance', {
  Array: (arr: f64[]): f64 => (varianceWith(arr, UNBIASED, false) ?? exactVariance(arr)) as f64,
  'Array, string': (arr: f64[], norm: string): f64 => {
    const { request, skipNaN } = normalizationFromSecondArg(norm);
    return (varianceWith(arr, request, skipNaN) ?? exactVariance(arr, norm)) as f64;
  },
  'Array, Object': (arr: f64[], arg: StatReduceOptions): f64 => {
    const { request, skipNaN } = normalizationFromSecondArg(arg);
    return (varianceWith(arr, request, skipNaN) ??
      exactVarianceWith('variance', arr, undefined, request, skipNaN)) as f64;
  },
  'Array, string, Object': (arr: f64[], norm: string, arg: StatReduceOptions): f64 => {
    const { request, skipNaN } = normalizationFromStringAndOptions(norm, arg);
    return (varianceWith(arr, request, skipNaN) ??
      exactVarianceWith('variance', arr, undefined, request, skipNaN)) as f64;
  },
  'Array, number | BigNumber': (
    arr: f64[],
    dim: number | { valueOf(): number }
  ): number | number[] =>
    (varianceAlongData(arr, dim, UNBIASED, false) ?? exactVariance(arr, dim)) as number | number[],
  'Array, number | BigNumber, string': (
    arr: f64[],
    dim: number | { valueOf(): number },
    norm: string
  ): number | number[] => {
    const { request } = normalizationFromSecondArg(norm);
    return (varianceAlongData(arr, dim, request, false) ?? exactVariance(arr, dim, norm)) as
      number | number[];
  },
  'Array, number | BigNumber, Object': (
    arr: f64[],
    dim: number | { valueOf(): number },
    arg: StatReduceOptions
  ): number | number[] => {
    const { request, skipNaN } = normalizationFromSecondArg(arg);
    return (varianceAlongData(arr, dim, request, skipNaN) ??
      exactVarianceWith('variance', arr, dim, request, skipNaN)) as number | number[];
  },

  Float64Array: (a: Float64Array): f64 => varianceOf(a, UNBIASED),
  Float32Array: (a: Float32Array): f64 => varianceOf(a, UNBIASED),
  'Float64Array, string': (a: Float64Array, norm: string): f64 => {
    const { request } = normalizationFromSecondArg(norm);
    return varianceOf(a, request);
  },
  'Float32Array, string': (a: Float32Array, norm: string): f64 => {
    const { request } = normalizationFromSecondArg(norm);
    return varianceOf(a, request);
  },
  'Float64Array, Object': (a: Float64Array, arg: StatReduceOptions): f64 => {
    const { request, skipNaN } = normalizationFromSecondArg(arg);
    return varianceOf(skipNaN ? finiteNumbers(a, true) : a, request);
  },
  'Float32Array, Object': (a: Float32Array, arg: StatReduceOptions): f64 => {
    const { request, skipNaN } = normalizationFromSecondArg(arg);
    return varianceOf(skipNaN ? finiteNumbers(a, true) : a, request);
  },
  'Float64Array, string, Object': (a: Float64Array, norm: string, arg: StatReduceOptions): f64 => {
    const { request, skipNaN } = normalizationFromStringAndOptions(norm, arg);
    return varianceOf(skipNaN ? finiteNumbers(a, true) : a, request);
  },
  'Float32Array, string, Object': (a: Float32Array, norm: string, arg: StatReduceOptions): f64 => {
    const { request, skipNaN } = normalizationFromStringAndOptions(norm, arg);
    return varianceOf(skipNaN ? finiteNumbers(a, true) : a, request);
  },

  Matrix: (m: unknown): f64 => (varianceWith(m, UNBIASED, false) ?? exactVariance(m)) as f64,
  'Matrix, string': (m: unknown, norm: string): f64 => {
    const { request, skipNaN } = normalizationFromSecondArg(norm);
    return (varianceWith(m, request, skipNaN) ?? exactVariance(m, norm)) as f64;
  },
  'Matrix, Object': (m: unknown, arg: StatReduceOptions): f64 => {
    const { request, skipNaN } = normalizationFromSecondArg(arg);
    return (varianceWith(m, request, skipNaN) ??
      exactVarianceWith('variance', m, undefined, request, skipNaN)) as f64;
  },
  'Matrix, string, Object': (m: unknown, norm: string, arg: StatReduceOptions): f64 => {
    const { request, skipNaN } = normalizationFromStringAndOptions(norm, arg);
    return (varianceWith(m, request, skipNaN) ??
      exactVarianceWith('variance', m, undefined, request, skipNaN)) as f64;
  },
  'Matrix, number | BigNumber': (
    m: unknown,
    dim: number | { valueOf(): number }
  ): number | number[] =>
    (varianceAlongData(m, dim, UNBIASED, false) ?? exactVariance(m, dim)) as number | number[],
  'Matrix, number | BigNumber, string': (
    m: unknown,
    dim: number | { valueOf(): number },
    norm: string
  ): number | number[] => {
    const { request } = normalizationFromSecondArg(norm);
    return (varianceAlongData(m, dim, request, false) ?? exactVariance(m, dim, norm)) as
      number | number[];
  },
  'Matrix, number | BigNumber, Object': (
    m: unknown,
    dim: number | { valueOf(): number },
    arg: StatReduceOptions
  ): number | number[] => {
    const { request, skipNaN } = normalizationFromSecondArg(arg);
    return (varianceAlongData(m, dim, request, skipNaN) ??
      exactVarianceWith('variance', m, dim, request, skipNaN)) as number | number[];
  },
  // variance(a, b, c, ...): the values as separate arguments, as in mathjs. The array form
  // computes the result, so an exact scalar type stays exact.
  '...number | bigint | Fraction | BigNumber | Complex | Unit': (values: unknown[]): f64 =>
    variance(values) as f64,
  // Separate values that include an Array or a Matrix (mathjs `...`): the collections are
  // flattened into the values (#1860). A rest of collections would conflict with the one-argument
  // collection rows; an `any` rest ranks below every typed row, so it takes only the calls that
  // no other row takes.
  '...': (values: unknown[]): unknown => variance(flatValues(values)),
}) as PublicVariance;

/**
 * Standard deviation. The Float64Array signature is synchronous — sqrt of {@link variance};
 * defaults to **unbiased** and accepts the same normalization argument.
 */
function stdOf(value: number | number[]): number | number[] {
  return Array.isArray(value) ? value.map((v) => Math.sqrt(v)) : Math.sqrt(value);
}

function sqrtNumber(v: f64 | undefined): f64 | undefined {
  return v === undefined ? undefined : Math.sqrt(v);
}

function stdAlongData(
  input: unknown,
  dim: number | { valueOf(): number },
  request: VarianceRequest,
  skipNaN: boolean
): number | number[] | undefined {
  const v = varianceAlongData(input, dim, request, skipNaN);
  return v === undefined ? undefined : stdOf(v);
}

/**
 * The square root of an exact variance. A Fraction gives a number. An array or Matrix maps the
 * same rule over its elements. Anything else (number, BigNumber, Complex) uses the exact sqrt.
 */
function exactSqrt(v: unknown): unknown {
  if (Array.isArray(v)) return v.map((x: unknown) => exactSqrt(x));
  if (v instanceof Fraction) return Math.sqrt(v.valueOf());
  const shaped = v as { map?: unknown; size?: unknown } | null;
  if (shaped && typeof shaped.map === 'function' && typeof shaped.size === 'function') {
    return (v as { map(fn: (x: unknown) => unknown): unknown }).map((x) => exactSqrt(x));
  }
  return exactReductions('std').sqrt(v);
}

const exactStd = (...args: unknown[]): unknown => exactSqrt(exactVariance(...args));

/**
 * A std result that is NaN, infinite or 0 can come from a variance whose sum of squares left the
 * range of the type while the std is in range (#1257). Then std is computed again for the values
 * divided by an exact scale, and multiplied back (see `rescaled`). The second computation is
 * `std` itself, so an exact 0 of equal values stays 0 at every scale. A result that is in range
 * is returned as it is.
 */
function scaledStdResult(result: unknown, args: unknown[]): unknown {
  const isBad = (x: unknown): boolean =>
    Array.isArray(x) ? x.some(isBad) : rootOfSquaresLostDigits(x);
  if (!isBad(result)) return result;
  const xs = statData(args[0]);
  if (xs === undefined) return result;
  let normStr: string | undefined;
  let opts: StatReduceOptions | undefined;
  let dim: number | undefined;
  for (const a of args.slice(1)) {
    if (typeof a === 'string') normStr = a;
    else if (typeof a === 'number' || a instanceof BigNumber) dim = Number(a.valueOf());
    else if (a !== null && typeof a === 'object') opts = a as StatReduceOptions;
  }
  const { skipNaN } =
    normStr !== undefined && opts !== undefined
      ? normalizationFromStringAndOptions(normStr, opts)
      : normalizationFromSecondArg(opts ?? normStr);
  // The arguments of std for one list of values: the normalization and the options, no dimension.
  const rest = [normStr, opts].filter((a) => a !== undefined);
  const leavesOf = (ys: ArrayLike<unknown>): unknown[] => {
    const out: unknown[] = [];
    const collect = (zs: ArrayLike<unknown>): void => {
      for (let i = 0; i < zs.length; i++) {
        const z = zs[i];
        if (Array.isArray(z)) collect(z);
        else if (!(skipNaN && typeof z === 'number' && Number.isNaN(z))) out.push(z);
      }
    };
    collect(ys);
    return out;
  };
  // The largest scaled value is in [1, 2), so the scale of the inner call is 1 and that call
  // does not come back here.
  const one = (ys: ArrayLike<unknown>): unknown =>
    rescaled(leavesOf(ys), (scaled) => (std as (...a: unknown[]) => unknown)(scaled, ...rest));
  if (dim === undefined) return one(xs) ?? result;
  if (!Array.isArray(result) || !Number.isInteger(dim) || dim < 0 || dim >= arrayDepth(xs)) {
    return result;
  }
  const scaled = reduceSlices(Array.from(xs), dim, one);
  const merge = (plain: unknown, fixed: unknown): unknown =>
    Array.isArray(plain) && Array.isArray(fixed) && plain.length === fixed.length
      ? plain.map((p, i) => merge(p, fixed[i]))
      : isBad(plain)
        ? (fixed ?? plain)
        : plain;
  return merge(result, scaled);
}

/** The implementations of `std`, each with the scaled recomputation of a degenerate result. */
function withScaledStd<T extends object>(signatures: T): T {
  type Impl = (...a: unknown[]) => unknown;
  // A result that is a finite nonzero number needs no recomputation: the check is one comparison,
  // so a fixed arity keeps the call free of an argument array.
  const plain = (r: unknown): boolean =>
    typeof r === 'number' && r >= ROOT_SAFE_MIN && r < Infinity;
  const wrapped: Record<string, unknown> = {};
  for (const [key, impl] of Object.entries(signatures)) {
    const f = impl as Impl;
    wrapped[key] =
      f.length === 1
        ? (a: unknown): unknown => {
            const r = f(a);
            return plain(r) ? r : scaledStdResult(r, [a]);
          }
        : f.length === 2
          ? (a: unknown, b: unknown): unknown => {
              const r = f(a, b);
              return plain(r) ? r : scaledStdResult(r, [a, b]);
            }
          : (a: unknown, b: unknown, c: unknown): unknown => {
              const r = f(a, b, c);
              return plain(r) ? r : scaledStdResult(r, [a, b, c]);
            };
  }
  return wrapped as T;
}

/**
 * The standard deviation: the square root of `variance`, with the same arguments. Number data
 * gives a number. BigNumber and Complex data give their own type. Fraction data gives a number,
 * because the square root of a fraction is not a fraction in general.
 */
const stdSignatures = {
  Array: (arr: f64[]): f64 =>
    (sqrtNumber(varianceWith(arr, UNBIASED, false)) ?? exactStd(arr)) as f64,
  'Array, string': (arr: f64[], norm: string): f64 => {
    const { request, skipNaN } = normalizationFromSecondArg(norm);
    return (sqrtNumber(varianceWith(arr, request, skipNaN)) ?? exactStd(arr, norm)) as f64;
  },
  'Array, Object': (arr: f64[], arg: StatReduceOptions): f64 => {
    const { request, skipNaN } = normalizationFromSecondArg(arg);
    return (sqrtNumber(varianceWith(arr, request, skipNaN)) ??
      exactVarianceWith('std', arr, undefined, request, skipNaN)) as f64;
  },
  'Array, string, Object': (arr: f64[], norm: string, arg: StatReduceOptions): f64 => {
    const { request, skipNaN } = normalizationFromStringAndOptions(norm, arg);
    return (sqrtNumber(varianceWith(arr, request, skipNaN)) ??
      exactVarianceWith('std', arr, undefined, request, skipNaN)) as f64;
  },
  'Array, number | BigNumber': (
    arr: f64[],
    dim: number | { valueOf(): number }
  ): number | number[] =>
    (stdAlongData(arr, dim, UNBIASED, false) ?? exactStd(arr, dim)) as number | number[],
  'Array, number | BigNumber, string': (
    arr: f64[],
    dim: number | { valueOf(): number },
    norm: string
  ): number | number[] => {
    const { request } = normalizationFromSecondArg(norm);
    return (stdAlongData(arr, dim, request, false) ?? exactStd(arr, dim, norm)) as
      number | number[];
  },
  'Array, number | BigNumber, Object': (
    arr: f64[],
    dim: number | { valueOf(): number },
    arg: StatReduceOptions
  ): number | number[] => {
    const { request, skipNaN } = normalizationFromSecondArg(arg);
    return (stdAlongData(arr, dim, request, skipNaN) ??
      exactVarianceWith('std', arr, dim, request, skipNaN)) as number | number[];
  },

  Float64Array: (a: Float64Array): f64 => Math.sqrt(varianceOf(a, UNBIASED)),
  Float32Array: (a: Float32Array): f64 => Math.sqrt(varianceOf(a, UNBIASED)),
  'Float64Array, string': (a: Float64Array, norm: string): f64 => {
    const { request } = normalizationFromSecondArg(norm);
    return Math.sqrt(varianceOf(a, request));
  },
  'Float32Array, string': (a: Float32Array, norm: string): f64 => {
    const { request } = normalizationFromSecondArg(norm);
    return Math.sqrt(varianceOf(a, request));
  },
  'Float64Array, Object': (a: Float64Array, arg: StatReduceOptions): f64 => {
    const { request, skipNaN } = normalizationFromSecondArg(arg);
    return Math.sqrt(varianceOf(skipNaN ? finiteNumbers(a, true) : a, request));
  },
  'Float32Array, Object': (a: Float32Array, arg: StatReduceOptions): f64 => {
    const { request, skipNaN } = normalizationFromSecondArg(arg);
    return Math.sqrt(varianceOf(skipNaN ? finiteNumbers(a, true) : a, request));
  },
  'Float64Array, string, Object': (a: Float64Array, norm: string, arg: StatReduceOptions): f64 => {
    const { request, skipNaN } = normalizationFromStringAndOptions(norm, arg);
    return Math.sqrt(varianceOf(skipNaN ? finiteNumbers(a, true) : a, request));
  },
  'Float32Array, string, Object': (a: Float32Array, norm: string, arg: StatReduceOptions): f64 => {
    const { request, skipNaN } = normalizationFromStringAndOptions(norm, arg);
    return Math.sqrt(varianceOf(skipNaN ? finiteNumbers(a, true) : a, request));
  },

  Matrix: (m: unknown): f64 => {
    assertNonemptyMatrixReduction(m, 'variance');
    return (sqrtNumber(varianceWith(m, UNBIASED, false)) ?? exactStd(m)) as f64;
  },
  'Matrix, string': (m: unknown, norm: string): f64 => {
    assertNonemptyMatrixReduction(m, 'variance');
    const { request, skipNaN } = normalizationFromSecondArg(norm);
    return (sqrtNumber(varianceWith(m, request, skipNaN)) ?? exactStd(m, norm)) as f64;
  },
  'Matrix, Object': (m: unknown, arg: StatReduceOptions): f64 => {
    assertNonemptyMatrixReduction(m, 'variance');
    const { request, skipNaN } = normalizationFromSecondArg(arg);
    return (sqrtNumber(varianceWith(m, request, skipNaN)) ??
      exactVarianceWith('std', m, undefined, request, skipNaN)) as f64;
  },
  'Matrix, number | BigNumber': (
    m: unknown,
    dim: number | { valueOf(): number }
  ): number | number[] =>
    (stdAlongData(m, dim, UNBIASED, false) ?? exactStd(m, dim)) as number | number[],
  'Matrix, number | BigNumber, string': (
    m: unknown,
    dim: number | { valueOf(): number },
    norm: string
  ): number | number[] => {
    const { request } = normalizationFromSecondArg(norm);
    return (stdAlongData(m, dim, request, false) ?? exactStd(m, dim, norm)) as number | number[];
  },
  'Matrix, number | BigNumber, Object': (
    m: unknown,
    dim: number | { valueOf(): number },
    arg: StatReduceOptions
  ): number | number[] => {
    const { request, skipNaN } = normalizationFromSecondArg(arg);
    return (stdAlongData(m, dim, request, skipNaN) ??
      exactVarianceWith('std', m, dim, request, skipNaN)) as number | number[];
  },
  // std(a, b, c, ...): the values as separate arguments, as in mathjs. The array form
  // computes the result, so an exact scalar type stays exact.
  '...number | bigint | Fraction | BigNumber | Complex | Unit': (values: unknown[]): f64 =>
    std(values) as f64,
  // Separate values that include an Array or a Matrix (mathjs `...`): the collections are
  // flattened into the values (#1860). A rest of collections would conflict with the one-argument
  // collection rows; an `any` rest ranks below every typed row, so it takes only the calls that
  // no other row takes.
  '...': (values: unknown[]): unknown => std(flatValues(values)),
};

export const std = mathTyped('std', withScaledStd(stdSignatures)) as unknown as PublicStd;

type NanReduce = (
  x: NumericVectorInput | number[][],
  dimOrOpts?: number | StatReduceOptions,
  opts?: StatReduceOptions
) => number | number[];

/** `mean` with NaN omitted (`numpy.nanmean`). A `dim` reduces along that axis. */
export function nanmean(x: NumericVectorInput | number[][], dim?: number): number | number[] {
  const call = mean as NanReduce;
  if (dim === undefined) return call(x, { skipNaN: true }) as number;
  return call(x, dim, { skipNaN: true }) as number | number[];
}

/** `variance` with NaN omitted (`numpy.nanvar`, default sample `ddof=1`). */
export function nanvariance(
  x: NumericVectorInput | number[][],
  ddof: number = 1,
  dim?: number
): number | number[] {
  const call = variance as NanReduce;
  if (dim === undefined) return call(x, { skipNaN: true, ddof }) as number;
  return call(x, dim, { skipNaN: true, ddof }) as number | number[];
}

/** `std` with NaN omitted (`numpy.nanstd`, default sample `ddof=1`). */
export function nanstd(
  x: NumericVectorInput | number[][],
  ddof: number = 1,
  dim?: number
): number | number[] {
  const call = std as NanReduce;
  if (dim === undefined) return call(x, { skipNaN: true, ddof }) as number;
  return call(x, dim, { skipNaN: true, ddof }) as number | number[];
}

/**
 * The pairwise dot product of two arrays whose elements are all numbers, or `undefined` when an
 * element of either is not a number (an exact value, a bigint, a string, a nested array). The
 * caller then uses the exact dot.
 */
function numberDot(a: unknown[], b: unknown[]): f64 | undefined {
  checkDotLengths(a.length, b.length);
  const r = pairwiseDotChecked(a, b);
  return r === 0 ? signedZeroDot(a as number[], b as number[]) : r;
}

/** Throw the mathjs `RangeError` for vectors of different length or empty vectors. */
function checkDotLengths(na: number, nb: number): void {
  if (na !== nb) throw new RangeError(`Vectors must have equal length (${na} != ${nb})`);
  if (na === 0) throw new RangeError('Cannot calculate the dot product of empty vectors');
}

/**
 * The sign of a zero dot product. A sum is -0 only when every term is -0, as in the naive loop of
 * mathjs; the pairwise kernel starts its accumulators at +0. This check runs only for a zero result.
 */
function signedZeroDot(a: ArrayLike<number>, b: ArrayLike<number>): f64 {
  for (let i = 0; i < a.length; i++) if (!Object.is(a[i] * b[i], -0)) return 0;
  return -0;
}

/**
 * Dot product. The Float64Array signature is synchronous. Number vectors take the pairwise kernel;
 * exact data, bigints and nested arrays take the factory dot, which follows mathjs.
 */
export const dot = mathTyped('dot', {
  'Array, Array': (a: unknown[], b: unknown[]): unknown =>
    numberDot(a, b) ?? exactReductions('dot').dot(a, b),

  // A Matrix gives its data when that is a flat array of numbers, else the factory dot.
  'Matrix, Matrix': (a: unknown, b: unknown): unknown => {
    const va = (a as { valueOf(): unknown }).valueOf();
    const vb = (b as { valueOf(): unknown }).valueOf();
    return (
      (Array.isArray(va) && Array.isArray(vb) ? numberDot(va, vb) : undefined) ??
      exactReductions('dot').dot(a, b)
    );
  },
  'Matrix, Array': (a: unknown, b: unknown[]): unknown => {
    const va = (a as { valueOf(): unknown }).valueOf();
    return (Array.isArray(va) ? numberDot(va, b) : undefined) ?? exactReductions('dot').dot(a, b);
  },
  'Array, Matrix': (a: unknown[], b: unknown): unknown => {
    const vb = (b as { valueOf(): unknown }).valueOf();
    return (Array.isArray(vb) ? numberDot(a, vb) : undefined) ?? exactReductions('dot').dot(a, b);
  },

  // Float64Array dot product (synchronous, pairwise summation)
  'Float64Array, Float64Array': (a: Float64Array, b: Float64Array): f64 => {
    checkDotLengths(a.length, b.length);
    const r = pairwiseDot(a, b);
    return r === 0 ? signedZeroDot(a, b) : r;
  },
});

// =============================================================================
// Matrix Operations
// =============================================================================

/**
 * Matrix multiplication of row-major Float64Arrays: A (aRows x aCols) times B (aCols x bCols).
 * Synchronous at every size (`matmulSequential`). For worker threads above the measured
 * break-even, use `computePool.matmul` from `@danielsimonjr/mathts-parallel`.
 * @param a First matrix as flat Float64Array (row-major)
 * @param aRows Number of rows in A
 * @param aCols Number of columns in A (must equal bRows)
 * @param b Second matrix as flat Float64Array (row-major)
 * @param bCols Number of columns in B
 * @throws Error when `a` or `b` does not hold the elements that its shape gives
 */
export function matmul(
  a: Float64Array,
  aRows: i32,
  aCols: i32,
  b: Float64Array,
  bCols: i32
): Float64Array {
  return matmulSequential(a, aRows, aCols, b, bCols);
}

/**
 * Transpose. With `rows` and `cols`, `data` is a row-major `rows x cols` Float64Array and the
 * result is a new `cols x rows` Float64Array. With one argument, `data` is a matrix or a nested
 * array, and the result has the same storage, as in mathjs.
 *
 * The function is a typed-function, as in mathjs. A callback adapter (`map`, `forEach`,
 * `filter`, the Matrix methods and `evaluate`) reads its signatures, so it passes the value alone
 * and not the index as `rows`.
 * @throws TypeError when a typed array has no rows and cols, or when the arguments have no signature
 * @throws Error when a Float64Array does not hold rows*cols elements
 */
export const transpose = mathTyped('transpose', {
  'any, number, number': (data: Float64Array, rows: i32, cols: i32): Float64Array =>
    transposeFlat(data, rows, cols),
  any: (data: unknown): unknown => {
    if (ArrayBuffer.isView(data)) {
      throw new TypeError(
        'transpose: a typed array needs rows and cols: transpose(data, rows, cols)'
      );
    }
    // A matrix of the matrix package has its own transpose, which keeps its class.
    if (isDenseMatrix(data) || isSparseMatrix(data)) return data.transpose();
    return exactReductions('transpose').transpose(data);
  },
}) as {
  (data: Float64Array, rows: i32, cols: i32): Float64Array;
  <T>(data: readonly (readonly T[])[]): T[][];
  <T>(data: readonly T[]): T[];
  (data: unknown): unknown;
};

function transposeFlat(data: Float64Array, rows: i32, cols: i32): Float64Array {
  if (data.length !== rows * cols) {
    throw new Error(`transpose: data length ${data.length} !== rows*cols (${rows * cols})`);
  }
  const out = new Float64Array(rows * cols);
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) out[j * rows + i] = data[i * cols + j];
  }
  return out;
}

/**
 * Matrix-vector product of a row-major `rows x cols` matrix and a vector of length cols.
 * @throws Error when the matrix or the vector length does not match the shape
 */
export function matvec(
  matrix: Float64Array,
  rows: i32,
  cols: i32,
  vector: Float64Array
): Float64Array {
  if (matrix.length !== rows * cols) {
    throw new Error(`matvec: matrix length ${matrix.length} !== rows*cols (${rows * cols})`);
  }
  if (vector.length !== cols) {
    throw new Error(`matvec: vector length ${vector.length} !== cols (${cols})`);
  }
  const out = new Float64Array(rows);
  for (let i = 0; i < rows; i++) {
    let s = 0;
    for (let j = 0; j < cols; j++) s += matrix[i * cols + j] * vector[j];
    out[i] = s;
  }
  return out;
}

/**
 * Outer product of two vectors: a row-major `a.length x b.length` matrix.
 */
export function outer(a: Float64Array, b: Float64Array): Float64Array {
  const out = new Float64Array(a.length * b.length);
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) out[i * b.length + j] = a[i] * b[j];
  }
  return out;
}

// =============================================================================
// Pool Lifecycle Management
// =============================================================================

/**
 * Initialize the compute pool (call before using parallel operations)
 */
export async function initializePool(): Promise<void> {
  await computePool.initialize();
}

/**
 * Terminate the compute pool (call when done)
 */
export async function terminatePool(): Promise<void> {
  await computePool.terminate();
}

/**
 * Check if parallelization should be used for given element count
 */
export function shouldParallelize(elementCount: i32): boolean {
  return computePool.shouldParallelize(elementCount);
}

/**
 * Get the underlying ComputePool instance
 */
export function getComputePool(): ComputePool {
  return computePool;
}

// =============================================================================
// Export all functions
// =============================================================================

export const typedArithmetic = {
  // Basic operations
  add,
  subtract,
  multiply,
  divide,

  // Unary
  unaryMinus,
  unaryPlus,
  abs,
  sign,

  // Power/root
  pow,
  sqrt,
  square,
  cube,
  cbrt,
  nthRoot,

  // Exponential/logarithmic
  exp,
  log,
  log10,
  log2,
  log1p,
  expm1,

  // Rounding
  round,
  floor,
  ceil,
  fix,

  // Modular
  mod,
  gcd,
  lcm,
  xgcd,

  // Norm
  norm,

  // Hyperbolic
  sinh,
  cosh,
  tanh,

  // Comparison
  equal,
  smaller,
  larger,
  smallerEq,
  largerEq,
  compare,

  // Min/max
  min,
  max,

  // Statistics
  sum,
  mean,
  variance,
  std,
  dot,

  // Matrix operations
  matmul,
  transpose,
  matvec,
  outer,

  // Lifecycle
  initializePool,
  terminatePool,
  shouldParallelize,
  getComputePool,
};
