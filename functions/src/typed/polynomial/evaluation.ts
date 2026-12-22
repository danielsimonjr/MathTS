/**
 * Multivariate polynomial evaluation (`polyval2d`, `polyval3d`, `polyvalnd`),
 * Cartesian-grid evaluation (`polygrid2d`, `polygrid3d`), root-form evaluation
 * (`polyvalfromroots`), matrix polynomial evaluation (`polyvalm`), and
 * power-basis Vandermonde matrices (`polyvander`, `polyvander2d`, `polyvander3d`).
 *
 * Coefficient-order conventions:
 * - `polyval2d`, `polyval3d`, `polyvalnd`, `polygrid2d`, `polygrid3d`,
 *   `polyvander`, `polyvander2d`, `polyvander3d` all use **ascending** power order
 *   (`0 .. deg`), matching `numpy.polynomial.polynomial`.
 * - `polyvalm` uses **descending** power order by default (`p[0]*A^n + ... + p[n]*I`),
 *   matching MATLAB `polyvalm`, and accepts `{ order: 'ascending' }` to reverse.
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { matMul } from '@danielsimonjr/mathts-matrix';
import type { VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { matrixResult, matrixVector, type OutputMatrix } from '../../shared/vector-transform.js';
import { assertAllocSize } from '../../shared/limits.js';
import {
  assertAllowedOptions,
  assertNonNegativeInt,
  cleanZero,
  isPlainOptionsObject,
  makeComplex,
  parseOrder,
  readRealVector,
  readScalarVector,
  toComplexPair,
  type ComplexPair,
  type PolynomialOrder,
  type PolynomialScalar,
  type RealVectorInput,
  type ScalarVectorInput,
} from './helpers.js';

/** Options for {@link polyvalm}. */
export interface PolyValmOptions {
  /** Coefficient ordering: `'descending'` (default, MATLAB `polyvalm`) or `'ascending'`. */
  order?: PolynomialOrder;
}

/** Nested real numeric array of arbitrary rank (including scalar `number`). */
export type NestedNumberArray = number | readonly NestedNumberArray[];

/** Coordinate input accepted by multivariate evaluation & Vandermonde functions. */
export type CoordInput = number | Float64Array | readonly NestedNumberArray[] | VectorMatrix;

const POLYVALM_ALLOWED_OPTIONS = new Set(['order']);

// =============================================================================
// Recursive N-D Array Helpers
// =============================================================================

/** Convert a coordinate input (scalar, TypedArray, Matrix, or nested array) to plain number or nested arrays. */
function normalizeNumericTree(fn: string, input: unknown): NestedNumberArray {
  if (typeof input === 'number') return input;
  if (matrixVector(input)) {
    return readRealVector(fn, input);
  }
  if (
    typeof input === 'object' &&
    input !== null &&
    'toArray' in input &&
    typeof input.toArray === 'function'
  ) {
    return normalizeNumericTree(fn, input.toArray());
  }
  if (ArrayBuffer.isView(input) && !(input instanceof DataView)) {
    return readRealVector(fn, input);
  }
  if (Array.isArray(input)) {
    return input.map((el) => normalizeNumericTree(fn, el));
  }
  throw new TypeError(`${fn}: expected a number, numeric array, or Matrix`);
}

/** Inspect and validate the rectangular shape of a nested numeric array (`[]` for scalar). */
function getNestedShape(fn: string, value: NestedNumberArray): number[] {
  if (typeof value === 'number') return [];
  const len = value.length;
  if (len === 0) return [0];
  const firstShape = getNestedShape(fn, value[0]);
  for (let i = 1; i < len; i++) {
    const s = getNestedShape(fn, value[i]);
    if (s.length !== firstShape.length || s.some((d, idx) => d !== firstShape[idx])) {
      throw new TypeError(`${fn}: ragged array input is not supported`);
    }
  }
  return [len, ...firstShape];
}

/** Validate that two shapes are equal. */
function shapesEqual(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/** Validate that a coefficient array has exact rank `expectedRank` (with strict numeric leaves). */
function readCoeffTensor(fn: string, input: unknown, expectedRank: number): NestedNumberArray {
  const tree = normalizeNumericTree(fn, input);
  const shape = getNestedShape(fn, tree);
  if (shape.length !== expectedRank) {
    throw new RangeError(
      `${fn}: coefficient array must have ${expectedRank} dimensions (got ${shape.length})`
    );
  }
  return tree;
}

/** Evaluate an N-D ascending coefficient tensor at a single coordinate tuple via nested Horner. */
function evalNDHorner(coords: readonly number[], dim: number, tensor: NestedNumberArray): number {
  if (typeof tensor === 'number') return tensor;
  const n = tensor.length;
  if (n === 0) return 0;
  const x = coords[dim];
  let acc = evalNDHorner(coords, dim + 1, tensor[n - 1]);
  for (let i = n - 2; i >= 0; i--) {
    acc = acc * x + evalNDHorner(coords, dim + 1, tensor[i]);
  }
  return acc;
}

/** Traverse a tuple of identically-shaped nested numeric arrays and invoke `leaf` on each tuple. */
function mapZipTrees<T>(
  trees: readonly NestedNumberArray[],
  leaf: (tuple: number[]) => T
): T | unknown[] {
  if (typeof trees[0] === 'number') {
    const tuple = new Array<number>(trees.length);
    for (let d = 0; d < trees.length; d++) {
      tuple[d] = trees[d] as number;
    }
    return leaf(tuple);
  }
  const len = trees[0].length;
  const out = new Array<unknown>(len);
  for (let i = 0; i < len; i++) {
    const subTrees = new Array<NestedNumberArray>(trees.length);
    for (let d = 0; d < trees.length; d++) {
      subTrees[d] = (trees[d] as readonly NestedNumberArray[])[i];
    }
    out[i] = mapZipTrees(subTrees, leaf);
  }
  return out;
}

/** Recursively map a single nested numeric tree. */
function mapTree<T>(tree: NestedNumberArray, leaf: (v: number) => T): T | unknown[] {
  if (typeof tree === 'number') return leaf(tree);
  return tree.map((sub) => mapTree(sub, leaf));
}

// =============================================================================
// polyvalm — Matrix Polynomial Evaluation (MATLAB)
// =============================================================================

/**
 * Evaluate a polynomial in the **matrix sense** at a square matrix `A`:
 *
 * ```
 * p(A) = p[0] * A^n + p[1] * A^(n-1) + ... + p[n-1] * A + p[n] * I
 * ```
 *
 * Uses **descending** power order by default, matching MATLAB `polyvalm(p, A)`.
 * Pass `{ order: 'ascending' }` to evaluate `p[0]*I + p[1]*A + ... + p[n]*A^n`.
 * Evaluated via matrix Horner's method (`deg` matrix multiplications).
 *
 * @param p - Polynomial coefficient vector (descending by default)
 * @param A - Square matrix (`number[][]`, `DenseMatrix`, or `SparseMatrix`)
 * @param options - Optional `{ order?: 'descending' | 'ascending' }`
 * @returns Matrix `p(A)` (preserves `Matrix` storage when `A` is a Matrix)
 *
 * @example
 * ```typescript
 * // Evaluate A^2 - 3A + 2I
 * polyvalm([1, -3, 2], [[2, 1], [0, 1]]);
 * ```
 */
export function polyvalm(
  p: RealVectorInput,
  A: readonly number[][],
  options?: PolyValmOptions
): number[][];
export function polyvalm(
  p: RealVectorInput,
  A: NativeMatrixInput<readonly number[][]>,
  options?: PolyValmOptions
): number[][] | OutputMatrix;
export function polyvalm(
  p: RealVectorInput,
  A: NativeMatrixInput<readonly number[][]>,
  options?: PolyValmOptions
): number[][] | OutputMatrix {
  let order: PolynomialOrder = 'descending';
  if (options !== undefined) {
    if (!isPlainOptionsObject(options)) {
      throw new TypeError('polyvalm: options must be an object');
    }
    assertAllowedOptions('polyvalm', options, POLYVALM_ALLOWED_OPTIONS);
    order = parseOrder('polyvalm', options.order, 'descending');
  }

  const rawCoeffs = readRealVector('polyvalm', p);
  const desc = order === 'ascending' ? rawCoeffs.slice().reverse() : rawCoeffs;
  const rows = nativeMatrixRows(A);
  const n = rows.length;
  for (let i = 0; i < n; i++) {
    if (rows[i].length !== n) {
      throw notSquareError('polyvalm: matrix A must be square');
    }
  }

  const isMatrixInput = typeof A === 'object' && A !== null && !Array.isArray(A) && 'toArray' in A;

  if (n === 0) {
    return isMatrixInput ? matrixResult(A as VectorMatrix, [], [0, 0]) : [];
  }

  const Amat = rows.map((r) => r.slice());
  let R: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  if (desc.length > 0) {
    for (let i = 0; i < n; i++) {
      R[i][i] = desc[0];
    }
    for (let k = 1; k < desc.length; k++) {
      R = matMul(R, Amat);
      const ck = desc[k];
      for (let i = 0; i < n; i++) {
        R[i][i] += ck;
      }
    }
  }

  return isMatrixInput ? matrixResult(A as VectorMatrix, R, [n, n]) : R;
}

// =============================================================================
// polyvalnd, polyval2d, polyval3d
// =============================================================================

/**
 * Evaluate an N-dimensional power-basis polynomial at paired points `pts = [x_0, ..., x_{N-1}]`,
 * matching `numpy.polynomial.polynomial.polyvalnd(pts, c)`.
 *
 * Computes `sum_{i_0, ..., i_{N-1}} c[i_0]...[i_{N-1}] * x_0^{i_0} * ... * x_{N-1}^{i_{N-1}}`
 * in **ascending** power order along every axis. All coordinate entries in `pts` must have
 * identical shape (all scalars, or all arrays of the same shape).
 *
 * @param pts - Array of `N` coordinate scalars or same-shaped arrays `[x_0, ..., x_{N-1}]`
 * @param c - `N`-dimensional coefficient array (ascending power order per axis)
 * @returns Scalar or array matching the common shape of each coordinate in `pts`
 *
 * @example
 * ```typescript
 * polyvalnd([2, 3], [[1, 2], [3, 4]]); // 37
 * polyvalnd([[2, 4], [3, 5]], [[1, 2], [3, 4]]); // [37, 103]
 * ```
 */
export function polyvalnd(pts: readonly number[], c: NestedNumberArray): number;
export function polyvalnd(pts: readonly CoordInput[], c: NestedNumberArray): NestedNumberArray;
export function polyvalnd(pts: readonly CoordInput[], c: NestedNumberArray): NestedNumberArray {
  if (!Array.isArray(pts) || pts.length === 0) {
    throw new TypeError('polyvalnd: pts must be a non-empty array of coordinates');
  }
  const ndim = pts.length;
  const tensor = readCoeffTensor('polyvalnd', c, ndim);
  const trees = pts.map((p) => normalizeNumericTree('polyvalnd', p));
  const refShape = getNestedShape('polyvalnd', trees[0]);
  for (let d = 1; d < ndim; d++) {
    const s = getNestedShape('polyvalnd', trees[d]);
    if (!shapesEqual(s, refShape)) {
      throw new RangeError('polyvalnd: all coordinate arrays in pts must have the same shape');
    }
  }
  return mapZipTrees(trees, (tuple) => evalNDHorner(tuple, 0, tensor)) as NestedNumberArray;
}

/**
 * Evaluate a 2-D power-basis polynomial at paired points `(x, y)`, matching
 * `numpy.polynomial.polynomial.polyval2d(x, y, c)`.
 *
 * Computes `p(x, y) = sum_{i, j} c[i][j] * x^i * y^j` (**ascending** power order).
 * `x` and `y` must have the same shape.
 *
 * @param x - First coordinate(s) (scalar or array)
 * @param y - Second coordinate(s) (same shape as `x`)
 * @param c - 2-D coefficient array `c[i][j]` (ascending power order)
 * @returns Evaluated values matching the shape of `x` and `y`
 *
 * @example
 * ```typescript
 * polyval2d(2, 3, [[1, 2, 3], [4, 5, 6]]); // 180
 * polyval2d([1, 2], [3, 4], [[1, 2, 3], [4, 5, 6]]); // [107, 297]
 * ```
 */
export function polyval2d(x: number, y: number, c: readonly (readonly number[])[]): number;
export function polyval2d(
  x: CoordInput,
  y: CoordInput,
  c: readonly (readonly number[])[]
): NestedNumberArray;
export function polyval2d(
  x: CoordInput,
  y: CoordInput,
  c: readonly (readonly number[])[]
): NestedNumberArray {
  const tensor = readCoeffTensor('polyval2d', c, 2);
  const tx = normalizeNumericTree('polyval2d', x);
  const ty = normalizeNumericTree('polyval2d', y);
  if (!shapesEqual(getNestedShape('polyval2d', tx), getNestedShape('polyval2d', ty))) {
    throw new RangeError('polyval2d: x and y must have the same shape');
  }
  return mapZipTrees([tx, ty], (tuple) => evalNDHorner(tuple, 0, tensor)) as NestedNumberArray;
}

/**
 * Evaluate a 3-D power-basis polynomial at paired points `(x, y, z)`, matching
 * `numpy.polynomial.polynomial.polyval3d(x, y, z, c)`.
 *
 * Computes `p(x, y, z) = sum_{i, j, k} c[i][j][k] * x^i * y^j * z^k` (**ascending**
 * power order). `x`, `y`, and `z` must have the same shape.
 *
 * @param x - First coordinate(s)
 * @param y - Second coordinate(s) (same shape as `x`)
 * @param z - Third coordinate(s) (same shape as `x`)
 * @param c - 3-D coefficient array `c[i][j][k]` (ascending power order)
 * @returns Evaluated values matching the shape of `x`, `y`, and `z`
 *
 * @example
 * ```typescript
 * polyval3d(2, 3, 4, [[[1, 2], [3, 4]], [[5, 6], [7, 8]]]); // 358
 * ```
 */
export function polyval3d(
  x: number,
  y: number,
  z: number,
  c: readonly (readonly (readonly number[])[])[]
): number;
export function polyval3d(
  x: CoordInput,
  y: CoordInput,
  z: CoordInput,
  c: readonly (readonly (readonly number[])[])[]
): NestedNumberArray;
export function polyval3d(
  x: CoordInput,
  y: CoordInput,
  z: CoordInput,
  c: readonly (readonly (readonly number[])[])[]
): NestedNumberArray {
  const tensor = readCoeffTensor('polyval3d', c, 3);
  const tx = normalizeNumericTree('polyval3d', x);
  const ty = normalizeNumericTree('polyval3d', y);
  const tz = normalizeNumericTree('polyval3d', z);
  const sx = getNestedShape('polyval3d', tx);
  if (
    !shapesEqual(sx, getNestedShape('polyval3d', ty)) ||
    !shapesEqual(sx, getNestedShape('polyval3d', tz))
  ) {
    throw new RangeError('polyval3d: x, y, and z must have the same shape');
  }
  return mapZipTrees([tx, ty, tz], (tuple) => evalNDHorner(tuple, 0, tensor)) as NestedNumberArray;
}

// =============================================================================
// polygrid2d, polygrid3d
// =============================================================================

/**
 * Evaluate a 2-D power-basis polynomial on the Cartesian product of `x` and `y`,
 * matching `numpy.polynomial.polynomial.polygrid2d(x, y, c)`.
 *
 * Output shape is `shape(x).concat(shape(y))` (so 1-D `x` of length `nx` and 1-D `y`
 * of length `ny` produce an `nx × ny` array with `out[i][j] = p(x[i], y[j])`).
 *
 * @param x - First grid coordinate(s)
 * @param y - Second grid coordinate(s)
 * @param c - 2-D coefficient array `c[i][j]` (ascending power order)
 * @returns Grid of evaluated polynomial values
 *
 * @example
 * ```typescript
 * polygrid2d([1, 2], [3, 4], [[1, 2], [3, 4]]); // [[22, 28], [37, 47]]
 * ```
 */
export function polygrid2d(x: number, y: number, c: readonly (readonly number[])[]): number;
export function polygrid2d(
  x: readonly number[] | Float64Array,
  y: readonly number[] | Float64Array,
  c: readonly (readonly number[])[]
): number[][];
export function polygrid2d(
  x: CoordInput,
  y: CoordInput,
  c: readonly (readonly number[])[]
): NestedNumberArray;
export function polygrid2d(
  x: CoordInput,
  y: CoordInput,
  c: readonly (readonly number[])[]
): NestedNumberArray {
  const tensor = readCoeffTensor('polygrid2d', c, 2);
  const tx = normalizeNumericTree('polygrid2d', x);
  const ty = normalizeNumericTree('polygrid2d', y);
  const sx = getNestedShape('polygrid2d', tx);
  const sy = getNestedShape('polygrid2d', ty);
  assertAllocSize('polygrid2d', [...sx, ...sy]);
  return mapTree(tx, (xv) =>
    mapTree(ty, (yv) => evalNDHorner([xv, yv], 0, tensor))
  ) as NestedNumberArray;
}

/**
 * Evaluate a 3-D power-basis polynomial on the Cartesian product of `x`, `y`, and `z`,
 * matching `numpy.polynomial.polynomial.polygrid3d(x, y, z, c)`.
 *
 * Output shape is `shape(x).concat(shape(y), shape(z))`.
 *
 * @param x - First grid coordinate(s)
 * @param y - Second grid coordinate(s)
 * @param z - Third grid coordinate(s)
 * @param c - 3-D coefficient array `c[i][j][k]` (ascending power order)
 * @returns Grid of evaluated polynomial values
 *
 * @example
 * ```typescript
 * polygrid3d([1, 2], [3, 4], [5, 6], [[[1, 2], [3, 4]], [[5, 6], [7, 8]]]);
 * ```
 */
export function polygrid3d(
  x: number,
  y: number,
  z: number,
  c: readonly (readonly (readonly number[])[])[]
): number;
export function polygrid3d(
  x: readonly number[] | Float64Array,
  y: readonly number[] | Float64Array,
  z: readonly number[] | Float64Array,
  c: readonly (readonly (readonly number[])[])[]
): number[][][];
export function polygrid3d(
  x: CoordInput,
  y: CoordInput,
  z: CoordInput,
  c: readonly (readonly (readonly number[])[])[]
): NestedNumberArray;
export function polygrid3d(
  x: CoordInput,
  y: CoordInput,
  z: CoordInput,
  c: readonly (readonly (readonly number[])[])[]
): NestedNumberArray {
  const tensor = readCoeffTensor('polygrid3d', c, 3);
  const tx = normalizeNumericTree('polygrid3d', x);
  const ty = normalizeNumericTree('polygrid3d', y);
  const tz = normalizeNumericTree('polygrid3d', z);
  const sx = getNestedShape('polygrid3d', tx);
  const sy = getNestedShape('polygrid3d', ty);
  const sz = getNestedShape('polygrid3d', tz);
  assertAllocSize('polygrid3d', [...sx, ...sy, ...sz]);
  return mapTree(tx, (xv) =>
    mapTree(ty, (yv) => mapTree(tz, (zv) => evalNDHorner([xv, yv, zv], 0, tensor)))
  ) as NestedNumberArray;
}

// =============================================================================
// polyvalfromroots
// =============================================================================

/** Evaluate `prod_k (x - r_k)` at a single real or complex point. */
function prodFromRootsScalar(
  x: ComplexPair,
  roots: readonly ComplexPair[],
  outputComplex: boolean
): number | Complex {
  if (!outputComplex) {
    let prod = 1;
    for (let k = 0; k < roots.length; k++) {
      prod *= x.re - roots[k].re;
    }
    return cleanZero(prod);
  }
  let pRe = 1;
  let pIm = 0;
  for (let k = 0; k < roots.length; k++) {
    const dr = x.re - roots[k].re;
    const di = x.im - roots[k].im;
    const nr = pRe * dr - pIm * di;
    const ni = pRe * di + pIm * dr;
    pRe = nr;
    pIm = ni;
  }
  return makeComplex(pRe, pIm);
}

type ScalarTree = ComplexPair | readonly ScalarTree[];

function normalizeScalarTree(fn: string, input: unknown): { tree: ScalarTree; allReal: boolean } {
  const pair = toComplexPair(input);
  if (pair !== null) {
    return { tree: pair, allReal: pair.im === 0 };
  }
  if (matrixVector(input)) {
    const { values, allReal } = readScalarVector(fn, input);
    return { tree: values, allReal };
  }
  if (
    typeof input === 'object' &&
    input !== null &&
    'toArray' in input &&
    typeof input.toArray === 'function'
  ) {
    return normalizeScalarTree(fn, input.toArray());
  }
  if (ArrayBuffer.isView(input) && !(input instanceof DataView)) {
    const { values } = readScalarVector(fn, input);
    return { tree: values, allReal: true };
  }
  if (Array.isArray(input)) {
    let allReal = true;
    const out: ScalarTree[] = new Array(input.length);
    for (let i = 0; i < input.length; i++) {
      const sub = normalizeScalarTree(fn, input[i]);
      if (!sub.allReal) allReal = false;
      out[i] = sub.tree;
    }
    return { tree: out, allReal };
  }
  throw new TypeError(`${fn}: expected a real/Complex scalar, array, or Matrix`);
}

function mapScalarTree<T>(tree: ScalarTree, leaf: (v: ComplexPair) => T): T | unknown[] {
  if (!Array.isArray(tree)) {
    return leaf(tree as ComplexPair);
  }
  return tree.map((sub) => mapScalarTree(sub, leaf));
}

/**
 * Evaluate a monic polynomial specified directly by its roots at points `x`:
 * `p(x) = prod_k (x - r_k)`, matching `numpy.polynomial.polynomial.polyvalfromroots`.
 *
 * Avoids expanding roots into power-basis coefficients, preserving accuracy near
 * clustered roots. Supports real and `Complex` roots/points, scalar or nested array `x`,
 * and 2-D root arrays `r` (columns are independent root sets) with `tensor` control.
 *
 * @param x - Evaluation point(s) (real/Complex scalar, array, nested array, or Matrix)
 * @param r - 1-D root vector or 2-D array of root columns `r[rootIdx][seriesIdx]`
 * @param tensor - For 2-D `r`: if `true` (default), evaluate every column at every `x`
 *   (shape `[nSeries, ...shape(x)]`); if `false`, pair column `j` with `x[j]`
 * @returns Evaluated value(s) (`1` for empty root vector `[]`)
 *
 * @example
 * ```typescript
 * polyvalfromroots(5, [1, 2, 3]); // (5-1)(5-2)(5-3) = 24
 * polyvalfromroots([0, 1, 2, 4], [1, 2, 3]); // [-6, 0, 0, 6]
 * ```
 */
export function polyvalfromroots(x: number, r: readonly number[] | Float64Array): number;
export function polyvalfromroots(
  x: readonly number[] | Float64Array,
  r: readonly number[] | Float64Array
): number[];
export function polyvalfromroots(
  x: PolynomialScalar | CoordInput | readonly PolynomialScalar[],
  r: ScalarVectorInput | readonly (readonly PolynomialScalar[])[],
  tensor?: boolean
): number | Complex | unknown[];
export function polyvalfromroots(
  x: PolynomialScalar | CoordInput | readonly PolynomialScalar[],
  r: ScalarVectorInput | readonly (readonly PolynomialScalar[])[],
  tensor = true
): number | Complex | unknown[] {
  if (typeof tensor !== 'boolean') {
    throw new TypeError('polyvalfromroots: tensor must be a boolean');
  }
  const xNorm = normalizeScalarTree('polyvalfromroots', x);

  // Detect 2D r (list of rows where each column is a separate root series, NumPy convention).
  if (!matrixVector(r) && Array.isArray(r) && r.length > 0 && Array.isArray(r[0])) {
    const nRoots = r.length;
    const nSeries = (r[0] as readonly unknown[]).length;
    const cols: ComplexPair[][] = Array.from({ length: nSeries }, () => new Array(nRoots));
    let rAllReal = true;
    for (let i = 0; i < nRoots; i++) {
      const row: unknown = r[i];
      if (!Array.isArray(row) || row.length !== nSeries) {
        throw new TypeError('polyvalfromroots: 2D root array must be rectangular');
      }
      for (let j = 0; j < nSeries; j++) {
        const pair = toComplexPair(row[j]);
        if (!pair) {
          throw new TypeError(`polyvalfromroots: invalid root entry at [${i}][${j}]`);
        }
        if (pair.im !== 0) rAllReal = false;
        cols[j][i] = pair;
      }
    }
    const outputComplex = !(xNorm.allReal && rAllReal);
    if (tensor) {
      return cols.map((col) =>
        mapScalarTree(xNorm.tree, (xv) => prodFromRootsScalar(xv, col, outputComplex))
      );
    }
    if (!Array.isArray(xNorm.tree) || xNorm.tree.length !== nSeries) {
      throw new RangeError(
        `polyvalfromroots: with tensor=false, x length must match number of root columns (${nSeries})`
      );
    }
    return cols.map((col, j) =>
      mapScalarTree((xNorm.tree as readonly ScalarTree[])[j], (xv) =>
        prodFromRootsScalar(xv, col, outputComplex)
      )
    );
  }

  const rNorm = readScalarVector('polyvalfromroots', r);
  const outputComplex = !(xNorm.allReal && rNorm.allReal);
  return mapScalarTree(xNorm.tree, (xv) => prodFromRootsScalar(xv, rNorm.values, outputComplex));
}

// =============================================================================
// polyvander, polyvander2d, polyvander3d
// =============================================================================

/** Compute `[1, x, x^2, ..., x^deg]` iteratively (exact `0^0 = 1`). */
function powerRow(x: number, deg: number): number[] {
  const row = new Array<number>(deg + 1);
  row[0] = 1;
  for (let i = 1; i <= deg; i++) {
    row[i] = row[i - 1] * x;
  }
  return row;
}

/**
 * Pseudo-Vandermonde matrix of ascending powers `[1, x, x^2, ..., x^deg]`,
 * matching `numpy.polynomial.polynomial.polyvander(x, deg)`.
 *
 * - Scalar `x` produces shape `[1, deg + 1]`.
 * - 1-D `x` of length `m` produces shape `[m, deg + 1]`.
 * - N-D `x` produces shape `[...shape(x), deg + 1]`.
 * - 1-D `VectorMatrix` `x` returns an `OutputMatrix` of size `[m, deg + 1]`.
 *
 * @param x - Sample point(s)
 * @param deg - Non-negative integer polynomial degree (produces `deg + 1` columns)
 * @returns Ascending power-basis Vandermonde matrix
 *
 * @example
 * ```typescript
 * polyvander([1, 2, 3], 2); // [[1, 1, 1], [1, 2, 4], [1, 3, 9]]
 * ```
 */
export function polyvander(x: number | readonly number[] | Float64Array, deg: number): number[][];
export function polyvander(x: VectorMatrix, deg: number): OutputMatrix;
export function polyvander(x: CoordInput, deg: number): unknown[];
export function polyvander(x: CoordInput, deg: number): unknown[] | OutputMatrix {
  const d = assertNonNegativeInt('polyvander', 'deg', deg);
  if (typeof x === 'number') {
    assertAllocSize('polyvander', [1, d + 1]);
    return [powerRow(x, d)];
  }
  const tree = normalizeNumericTree('polyvander', x);
  const shape = getNestedShape('polyvander', tree);
  assertAllocSize('polyvander', [...shape, d + 1]);
  const res = mapTree(tree, (xv) => powerRow(xv, d)) as unknown[];
  if (matrixVector(x)) {
    return matrixResult(x, res as number[][], [shape[0], d + 1]);
  }
  return res;
}

/**
 * 2-D pseudo-Vandermonde matrix of ascending powers `x^i * y^j`, matching
 * `numpy.polynomial.polynomial.polyvander2d(x, y, deg)`.
 *
 * Column `(deg[1] + 1) * i + j` equals `x^i * y^j` for `0 <= i <= deg[0]` and
 * `0 <= j <= deg[1]`. Scalar inputs produce shape `[1, (deg[0]+1)*(deg[1]+1)]`.
 *
 * @param x - First sample coordinate(s)
 * @param y - Second sample coordinate(s) (same shape as `x`)
 * @param deg - Tuple `[degX, degY]` of non-negative integer degrees
 * @returns 2-D pseudo-Vandermonde matrix
 *
 * @example
 * ```typescript
 * polyvander2d([1, 2], [3, 4], [1, 2]);
 * // [[1, 3, 9, 1, 3, 9], [1, 4, 16, 2, 8, 32]]
 * ```
 */
export function polyvander2d(
  x: number | readonly number[] | Float64Array,
  y: number | readonly number[] | Float64Array,
  deg: readonly [number, number]
): number[][];
export function polyvander2d(
  x: CoordInput,
  y: CoordInput,
  deg: readonly [number, number]
): unknown[];
export function polyvander2d(
  x: CoordInput,
  y: CoordInput,
  deg: readonly [number, number]
): unknown[] {
  if (!Array.isArray(deg) || deg.length !== 2) {
    throw new TypeError('polyvander2d: deg must be a 2-element array [degX, degY]');
  }
  const dx = assertNonNegativeInt('polyvander2d', 'deg[0]', deg[0]);
  const dy = assertNonNegativeInt('polyvander2d', 'deg[1]', deg[1]);
  const cols = (dx + 1) * (dy + 1);

  const tx = typeof x === 'number' ? [x] : normalizeNumericTree('polyvander2d', x);
  const ty = typeof y === 'number' ? [y] : normalizeNumericTree('polyvander2d', y);
  const sx = getNestedShape('polyvander2d', tx);
  const sy = getNestedShape('polyvander2d', ty);
  if (!shapesEqual(sx, sy)) {
    throw new RangeError('polyvander2d: x and y must have the same shape');
  }
  assertAllocSize('polyvander2d', [...sx, cols]);

  return mapZipTrees([tx, ty], ([xv, yv]) => {
    const px = powerRow(xv, dx);
    const py = powerRow(yv, dy);
    const row = new Array<number>(cols);
    let idx = 0;
    for (let i = 0; i <= dx; i++) {
      for (let j = 0; j <= dy; j++) {
        row[idx++] = px[i] * py[j];
      }
    }
    return row;
  }) as unknown[];
}

/**
 * 3-D pseudo-Vandermonde matrix of ascending powers `x^i * y^j * z^k`, matching
 * `numpy.polynomial.polynomial.polyvander3d(x, y, z, deg)`.
 *
 * Column `(deg[1]+1)*(deg[2]+1)*i + (deg[2]+1)*j + k` equals `x^i * y^j * z^k`
 * for `0 <= i <= deg[0]`, `0 <= j <= deg[1]`, `0 <= k <= deg[2]`.
 *
 * @param x - First sample coordinate(s)
 * @param y - Second sample coordinate(s) (same shape as `x`)
 * @param z - Third sample coordinate(s) (same shape as `x`)
 * @param deg - Tuple `[degX, degY, degZ]` of non-negative integer degrees
 * @returns 3-D pseudo-Vandermonde matrix
 *
 * @example
 * ```typescript
 * polyvander3d([1, 2], [3, 4], [5, 6], [1, 1, 1]);
 * ```
 */
export function polyvander3d(
  x: number | readonly number[] | Float64Array,
  y: number | readonly number[] | Float64Array,
  z: number | readonly number[] | Float64Array,
  deg: readonly [number, number, number]
): number[][];
export function polyvander3d(
  x: CoordInput,
  y: CoordInput,
  z: CoordInput,
  deg: readonly [number, number, number]
): unknown[];
export function polyvander3d(
  x: CoordInput,
  y: CoordInput,
  z: CoordInput,
  deg: readonly [number, number, number]
): unknown[] {
  if (!Array.isArray(deg) || deg.length !== 3) {
    throw new TypeError('polyvander3d: deg must be a 3-element array [degX, degY, degZ]');
  }
  const dx = assertNonNegativeInt('polyvander3d', 'deg[0]', deg[0]);
  const dy = assertNonNegativeInt('polyvander3d', 'deg[1]', deg[1]);
  const dz = assertNonNegativeInt('polyvander3d', 'deg[2]', deg[2]);
  const cols = (dx + 1) * (dy + 1) * (dz + 1);

  const tx = typeof x === 'number' ? [x] : normalizeNumericTree('polyvander3d', x);
  const ty = typeof y === 'number' ? [y] : normalizeNumericTree('polyvander3d', y);
  const tz = typeof z === 'number' ? [z] : normalizeNumericTree('polyvander3d', z);
  const sx = getNestedShape('polyvander3d', tx);
  if (
    !shapesEqual(sx, getNestedShape('polyvander3d', ty)) ||
    !shapesEqual(sx, getNestedShape('polyvander3d', tz))
  ) {
    throw new RangeError('polyvander3d: x, y, and z must have the same shape');
  }
  assertAllocSize('polyvander3d', [...sx, cols]);

  return mapZipTrees([tx, ty, tz], ([xv, yv, zv]) => {
    const px = powerRow(xv, dx);
    const py = powerRow(yv, dy);
    const pz = powerRow(zv, dz);
    const row = new Array<number>(cols);
    let idx = 0;
    for (let i = 0; i <= dx; i++) {
      for (let j = 0; j <= dy; j++) {
        const pxy = px[i] * py[j];
        for (let k = 0; k <= dz; k++) {
          row[idx++] = pxy * pz[k];
        }
      }
    }
    return row;
  }) as unknown[];
}
