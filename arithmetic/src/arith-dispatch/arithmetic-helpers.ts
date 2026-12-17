import {
  arraySize,
  broadcastTo,
  isEmpty2DSize,
  notSquareError,
} from '@danielsimonjr/mathts-core/internal';
import { factoryIsUnit as isUnit } from '@danielsimonjr/mathts-core/factory-substrate';
import {
  assertRectangular,
  collectionSize,
  isNumberMatrix,
  BridgeDenseMatrix,
  BridgeSparseMatrix,
  denseOfSize,
  sparseOfSize,
  assertAllocSize,
  assertInnerDimensions,
  unitSiValue,
  unitValuesCompare,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  factoryScope,
  multiplyMatrixEntries,
  createSelectedAdd,
  createCompatSubtract,
  createSelectedMultiply,
  divideInverse,
} from './dependencies.js';
import {
  mathTyped,
  Complex,
  DimensionMismatchError,
  isComplex,
  type UnitInstance as Unit,
} from '@danielsimonjr/mathts-core';
import {
  DenseMatrix,
  SparseMatrix,
  backendManager,
  isDenseMatrix,
  isSparseMatrix,
} from '@danielsimonjr/mathts-matrix';
// The leaf closures below read these live bindings only after all operators initialize.
import { add, subtract, multiply, divide, mod } from './arithmetic.js';

// =============================================================================
// AssemblyScript-Compatible Type Aliases
// =============================================================================

/** 64-bit float (default for decimals) */
export type f64 = number;

/** 32-bit signed integer */
export type i32 = number;

/** 64-bit signed integer */
export type i64 = bigint;

// =============================================================================
// Element-wise Array / Matrix helpers
// =============================================================================

/** A scalar binary operation applied at the leaves of an element-wise walk. */
export type ScalarOp = (x: unknown, y: unknown) => unknown;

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
export function f64Binary(a: Float64Array, b: Float64Array, f: NumberBin): Float64Array {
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
export function elementwiseNumber(tf: object, fallback: ScalarOp, a: unknown, b: unknown): unknown {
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
export function denseBinaryArithmetic(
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
export function elementwiseMatrixNumber(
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
export function publicSparseOrDense(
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
export function flatValues(values: unknown[]): unknown[] {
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
export function isFactoryCsc(m: unknown): boolean {
  return isSparseStorage(m) && !isSparseMatrix(m);
}

/** Whether CSC `_values` holds a Unit (implicit `toArray()` zeros are numbers). */
export function cscStoresUnits(m: unknown): boolean {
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

/** Return the cached multiplication function for factory CSC matrices. */
export function getFactoryCscMultiply(): (a: unknown, b: unknown) => unknown {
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

/** Check whether both operands use factory CSC storage and at least one stores units. */
export function factoryCscHasUnitPair(a: unknown, b: unknown): boolean {
  return isFactoryCsc(a) && isFactoryCsc(b) && (cscStoresUnits(a) || cscStoresUnits(b));
}

/** The product of two matrix operands of any storage, as nested numbers. */
export function matrixProduct(a: unknown, b: unknown): unknown[][] {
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
export function vectorProduct(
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
export function matrixVectorProduct(a: unknown, b: unknown): unknown {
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
export function denseVectorProduct(a: unknown, b: unknown): unknown {
  const out = matrixVectorProduct(a, b);
  return Array.isArray(out) ? denseOfSize(out, [out.length]) : out;
}

/** The product of two matrix operands with two axes each, as a dense matrix of the product size. */
export function denseMatrixProduct(a: unknown, b: unknown): BridgeDenseMatrix {
  return denseOfSize(matrixProduct(a, b), productSize(a, b));
}

/** A mixed-storage matrix product keeps the sparse operand's storage family. */
export function mixedSparseMatrixProduct(a: unknown, b: unknown): unknown {
  const size = productSize(a, b);
  const data = matrixProduct(a, b);
  return isSparseMatrix(a) || isSparseMatrix(b)
    ? publicSparseOrDense(data, size)
    : sparseOfSize(data, size);
}

/** True when a matrix operand has other than two axes (a factory matrix of size `[n]`). */
export function isNotTwoDimensional(m: unknown): boolean {
  return collectionSize(m).length !== 2;
}

/** A matrix operand → its dense nested array; a scalar passes through unchanged. */
function toNested(m: unknown): unknown {
  const t = (m as { toArray?: () => unknown }).toArray;
  return typeof t === 'function' ? t.call(m) : m;
}

// Leaf operations for the element-wise walks above — deferred closures so they
// resolve the binary `add` / `subtract` / `multiply` at call time (after all are defined).
export const addOp: ScalarOp = (x, y) => (add as unknown as ScalarOp)(x, y);
export const subOp: ScalarOp = (x, y) => (subtract as unknown as ScalarOp)(x, y);
export const mulOp: ScalarOp = (x, y) => (multiply as unknown as ScalarOp)(x, y);

export const addForNumberPath: { fn?: object } = {};
export const subtractForNumberPath: { fn?: object } = {};
export const multiplyForNumberPath: { fn?: object } = {};
export const divideForNumberPath: { fn?: object } = {};
const divOp: ScalarOp = (x, y) => (divide as unknown as ScalarOp)(x, y);
export const modForNumberPath: { fn?: object } = {};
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
export const ALL_SCALAR_TYPES = ['number', ...OTHER_SCALAR_TYPES] as const;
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
export function scalarCollectionSignatures(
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

export const addKernels = elementwiseKernels(addForNumberPath, addOp);
export const subtractKernels = elementwiseKernels(subtractForNumberPath, subOp);
export const multiplyKernels = elementwiseKernels(multiplyForNumberPath, mulOp, true);
export const divideKernels = elementwiseKernels(divideForNumberPath, divOp, true);
export const modKernels = elementwiseKernels(modForNumberPath, modOp, 'left');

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

export const scalarOverCollection: CollectionKernels = {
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
  clearExactSI(): void;
  toSI(): UnitLike;
  multiply(other: unknown): unknown;
  divide(other: unknown): unknown;
  divideInto(numerator: unknown): unknown;
  abs(): unknown;
}

export const asUnit = (u: unknown): UnitLike => u as UnitLike;

/** Same-dimension test. */
function unitSameDimension(a: unknown, b: unknown): boolean {
  return asUnit(a).equalBase(b);
}

/** Comparison sign of two dimensionally-compatible units (throws if incompatible). */
export function unitCmp(a: Unit, b: Unit): i32 {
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
  res.clearExactSI();
  return res;
}

export const unitAdd = (a: unknown, b: unknown): unknown => unitAddSub(a, b, addOp);
export const unitSub = (a: unknown, b: unknown): unknown =>
  unitAddSub(a, b, (x, y) => subtract(x, y));
export const unitMul = (a: unknown, b: unknown): unknown => asUnit(a).multiply(b);
export const unitDiv = (a: unknown, b: unknown): unknown => asUnit(a).divide(b);
