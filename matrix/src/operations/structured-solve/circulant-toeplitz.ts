/**
 * Structured products and solvers (#1704): SciPy `solve_circulant`, `matmul_toeplitz` and
 * `solveh_banded`.
 *
 * @packageDocumentation
 */

import { Complex, NumericError } from '@danielsimonjr/mathts-core';
import {
  pageRowMajorStrides,
  pageShapeSize,
  readNdComplex,
  type PageNdComplexBuffer,
} from '../batched-page/tensor-bridge.js';
import { choleskyBanded, choSolveBanded } from '../decompositions-1703/cholesky-ext.js';
import {
  parseMatrix,
  requireFiniteNumber,
  type ComplexOrRealMatrixInput,
  type ScalarEntry,
} from '../special-matrices/matrix-input.js';

/** A nested array of real or complex numbers, of any depth. */
export type NestedScalars = ScalarEntry | readonly NestedScalars[];

/** A vector or nested array of numbers, or of `Complex` values for a complex problem. */
export type NestedRealOrComplex = number | Complex | NestedRealOrComplex[];

/** Options of {@link solveCirculant}. */
export interface SolveCirculantOptions {
  /** `'raise'` (the default) throws for a near-singular matrix; `'lstsq'` gives the least-squares solution. */
  singular?: 'raise' | 'lstsq';
  /**
   * An eigenvalue of size at most `tol` makes the matrix near singular. The default is
   * `n * 2^-52` times the size of the largest eigenvalue.
   */
  tol?: number;
  /** The axis of `c` that holds the coefficients. Default -1. */
  caxis?: number;
  /** The axis of `b` that holds the right-hand sides. Default 0. */
  baxis?: number;
  /** The axis of the result that holds the solutions. Default 0. */
  outaxis?: number;
}

/** Discrete Fourier transform of any length, by a recursion over the prime factors of `n`. */
export function mixedRadixDft(
  re: Float64Array,
  im: Float64Array,
  inverse: boolean
): { re: Float64Array; im: Float64Array } {
  const n = re.length;
  const cos = new Float64Array(n);
  const sin = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    const angle = ((inverse ? 2 : -2) * Math.PI * k) / n;
    cos[k] = Math.cos(angle);
    sin[k] = Math.sin(angle);
  }
  const visit = (
    size: number,
    offset: number,
    stride: number
  ): { re: Float64Array; im: Float64Array } => {
    const outRe = new Float64Array(size);
    const outIm = new Float64Array(size);
    if (size === 1) {
      outRe[0] = re[offset];
      outIm[0] = im[offset];
      return { re: outRe, im: outIm };
    }
    let p = 2;
    while (p * p <= size && size % p !== 0) p++;
    if (size % p !== 0) p = size;
    const m = size / p;
    const parts = Array.from({ length: p }, (_, r) => visit(m, offset + r * stride, stride * p));
    const step = n / size;
    for (let k = 0; k < size; k++) {
      let sr = 0;
      let si = 0;
      for (let r = 0; r < p; r++) {
        const w = ((r * k) % size) * step;
        const x = parts[r].re[k % m];
        const y = parts[r].im[k % m];
        sr += x * cos[w] - y * sin[w];
        si += x * sin[w] + y * cos[w];
      }
      outRe[k] = sr;
      outIm[k] = si;
    }
    return { re: outRe, im: outIm };
  };
  if (n === 0) return { re: new Float64Array(0), im: new Float64Array(0) };
  const out = visit(n, 0, 1);
  if (inverse) {
    out.re.forEach((x, i) => (out.re[i] = x / n));
    out.im.forEach((x, i) => (out.im[i] = x / n));
  }
  return out;
}

function axisIndex(fn: string, name: string, axis: number, rank: number): number {
  if (!Number.isInteger(axis) || axis < -rank || axis >= rank) {
    throw new RangeError(`${fn}: ${name} ${axis} is out of bounds for rank ${rank}`);
  }
  return axis < 0 ? axis + rank : axis;
}

/** Copy a buffer so that `axis` is the last one. */
function moveAxisLast(x: PageNdComplexBuffer, axis: number): PageNdComplexBuffer {
  const order = x.shape.map((_, i) => i).filter((i) => i !== axis);
  order.push(axis);
  return permuteAxes(x, order);
}

function permuteAxes(x: PageNdComplexBuffer, order: number[]): PageNdComplexBuffer {
  const strides = pageRowMajorStrides(x.shape);
  const shape = order.map((i) => x.shape[i]);
  const steps = order.map((i) => strides[i]);
  const total = pageShapeSize(shape);
  const re = new Float64Array(total);
  const im = new Float64Array(total);
  const index = new Array<number>(shape.length).fill(0);
  for (let k = 0, at = 0; k < total; k++) {
    re[k] = x.re[at];
    im[k] = x.im[at];
    for (let d = shape.length - 1; d >= 0; d--) {
      at += steps[d];
      if (++index[d] < shape[d]) break;
      at -= steps[d] * shape[d];
      index[d] = 0;
    }
  }
  return { ...x, shape, re, im };
}

/** Build the nested result: numbers for a real problem, else `Complex`. */
export function nestedResult(
  shape: readonly number[],
  re: Float64Array,
  im: Float64Array,
  complex: boolean
): NestedRealOrComplex {
  let at = 0;
  const build = (depth: number): NestedRealOrComplex => {
    if (depth === shape.length) {
      const k = at++;
      return complex ? new Complex(re[k], im[k]) : re[k];
    }
    return Array.from({ length: shape[depth] }, () => build(depth + 1));
  };
  return build(0);
}

function assertFiniteBuffer(fn: string, name: string, x: PageNdComplexBuffer): void {
  for (let i = 0; i < x.re.length; i++) {
    if (!Number.isFinite(x.re[i]) || !Number.isFinite(x.im[i])) {
      throw new RangeError(`${fn}: ${name} must hold finite numbers`);
    }
  }
}

/**
 * Solve `C x = b` for the circulant matrix `C` whose first column is `c` (SciPy `solve_circulant`),
 * by division in Fourier space. `c` and `b` can hold collections of vectors: `caxis`, `baxis` and
 * `outaxis` name the axis of the vectors, and the other axes broadcast.
 *
 * @param c - Coefficients of the circulant matrix, real or complex.
 * @param b - Right-hand side: a vector, or an array whose axis `baxis` holds the vectors.
 * @param options - `{ singular, tol, caxis, baxis, outaxis }`.
 * @returns The solution, with the shape of `b` for one circulant matrix.
 * @throws NumericError when the matrix is near singular and `singular` is `'raise'`.
 * @example
 * solveCirculant([2, 2, 4], [1, 2, 3]) // [0.75, -0.25, 0.25]
 */
export function solveCirculant(
  c: readonly number[],
  b: readonly number[],
  options?: SolveCirculantOptions
): number[];
export function solveCirculant(
  c: readonly number[],
  b: readonly (readonly number[])[],
  options?: SolveCirculantOptions
): number[][];
export function solveCirculant(
  c: NestedScalars,
  b: NestedScalars,
  options?: SolveCirculantOptions
): NestedRealOrComplex;
export function solveCirculant(
  c: NestedScalars,
  b: NestedScalars,
  options: SolveCirculantOptions = {}
): NestedRealOrComplex {
  const fn = 'solveCirculant';
  const { singular = 'raise', tol } = options;
  if (singular !== 'raise' && singular !== 'lstsq') {
    throw new RangeError(`${fn}: singular must be 'raise' or 'lstsq', got ${String(singular)}`);
  }
  if (tol !== undefined && requireFiniteNumber(fn, 'tol', tol) < 0) {
    throw new RangeError(`${fn}: tol must not be negative`);
  }
  const cIn = readNdComplex(fn, Array.isArray(c) ? c : [c]);
  const bIn = readNdComplex(fn, Array.isArray(b) ? b : [b]);
  assertFiniteBuffer(fn, 'c', cIn);
  assertFiniteBuffer(fn, 'b', bIn);
  const cLast = moveAxisLast(cIn, axisIndex(fn, 'caxis', options.caxis ?? -1, cIn.shape.length));
  const bLast = moveAxisLast(bIn, axisIndex(fn, 'baxis', options.baxis ?? 0, bIn.shape.length));
  const n = cLast.shape[cLast.shape.length - 1];
  if (n !== bLast.shape[bLast.shape.length - 1]) {
    throw new RangeError(
      `${fn}: the shapes [${cIn.shape.join(', ')}] of c and [${bIn.shape.join(', ')}] of b do not fit`
    );
  }
  const complex = cIn.isComplex || bIn.isComplex;
  const cBatch = cLast.shape.slice(0, -1);
  const bBatch = bLast.shape.slice(0, -1);
  const batch = broadcastShapes(fn, cBatch, bBatch);
  const cIndex = broadcastIndex(cBatch, batch);
  const bIndex = broadcastIndex(bBatch, batch);
  const count = pageShapeSize(batch);
  const outRe = new Float64Array(count * n);
  const outIm = new Float64Array(count * n);
  if (count * n > 0) {
    const slice = (x: PageNdComplexBuffer, k: number): { re: Float64Array; im: Float64Array } =>
      mixedRadixDft(x.re.slice(k * n, k * n + n), x.im.slice(k * n, k * n + n), false);
    const spectra = Array.from({ length: pageShapeSize(cBatch) }, (_, k) => {
      const spectrum = slice(cLast, k);
      const size = spectrum.re.map((x, i) => Math.hypot(x, spectrum.im[i]));
      const limit = tol ?? Math.max(...size) * n * Number.EPSILON;
      const zero = Array.from(size, (x) => x <= limit);
      if (singular === 'raise' && zero.includes(true)) {
        throw new NumericError({
          reason: 'singular',
          fn,
          message: `${fn}: the circulant matrix is near singular`,
        });
      }
      return { ...spectrum, zero };
    });
    const sides = Array.from({ length: pageShapeSize(bBatch) }, (_, k) => slice(bLast, k));
    for (let k = 0; k < count; k++) {
      const s = spectra[cIndex(k)];
      const r = sides[bIndex(k)];
      const qr = new Float64Array(n);
      const qi = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        if (s.zero[i]) continue;
        const d = s.re[i] * s.re[i] + s.im[i] * s.im[i];
        qr[i] = (r.re[i] * s.re[i] + r.im[i] * s.im[i]) / d;
        qi[i] = (r.im[i] * s.re[i] - r.re[i] * s.im[i]) / d;
      }
      const x = mixedRadixDft(qr, qi, true);
      outRe.set(x.re, k * n);
      outIm.set(x.im, k * n);
    }
  }
  const shape = [...batch, n];
  const outaxis = axisIndex(fn, 'outaxis', options.outaxis ?? 0, shape.length);
  // Move the last axis to position outaxis.
  const order = batch.map((_, i) => i);
  order.splice(outaxis, 0, shape.length - 1);
  const moved = permuteAxes(
    { shape, re: outRe, im: outIm, isComplex: complex, kind: 'array' },
    order
  );
  return nestedResult(moved.shape, moved.re, moved.im, complex);
}

function broadcastShapes(fn: string, a: readonly number[], b: readonly number[]): number[] {
  const rank = Math.max(a.length, b.length);
  return Array.from({ length: rank }, (_, i) => {
    const x = a[i - rank + a.length] ?? 1;
    const y = b[i - rank + b.length] ?? 1;
    if (x !== y && x !== 1 && y !== 1) {
      throw new RangeError(
        `${fn}: the batch shapes [${a.join(', ')}] and [${b.join(', ')}] do not broadcast`
      );
    }
    return x === 1 ? y : x;
  });
}

/** Map a flat index of the broadcast shape to a flat index of `shape`. */
function broadcastIndex(
  shape: readonly number[],
  target: readonly number[]
): (k: number) => number {
  const strides = pageRowMajorStrides(shape);
  const shift = target.length - shape.length;
  return (k) => {
    let at = 0;
    for (let d = target.length - 1; d >= 0; d--) {
      const i = k % target[d];
      k = Math.floor(k / target[d]);
      if (d >= shift && shape[d - shift] !== 1) at += i * strides[d - shift];
    }
    return at;
  };
}

/** Above this number of products the Toeplitz multiplication goes through the Fourier transform. */
const TOEPLITZ_DIRECT_LIMIT = 2 ** 20;

/**
 * The product `T x` of a Toeplitz matrix with a vector or a matrix (SciPy `matmul_toeplitz`),
 * without forming `T`. A large product goes through a circulant matrix and the Fourier transform; a
 * smaller one is a direct sum, which is exact for integers.
 *
 * @param c - The first column of `T`, or a pair `[c, r]` of the first column and the first row
 *   (`r[0]` is ignored). Without `r` the first row is the conjugate of `c`.
 * @param x - A vector of the length of `r`, or a matrix with that number of rows.
 * @returns `T x`, with the shape that matches `x`.
 * @throws RangeError when the sizes do not fit.
 * @example
 * matmulToeplitz([[1, 3], [1, -1]], [2, 5]) // [-3, 11]
 */
export function matmulToeplitz(
  c: readonly number[] | readonly [readonly number[], readonly number[]],
  x: readonly number[]
): number[];
export function matmulToeplitz(
  c: readonly number[] | readonly [readonly number[], readonly number[]],
  x: readonly (readonly number[])[]
): number[][];
export function matmulToeplitz(
  c: readonly ScalarEntry[] | readonly [readonly ScalarEntry[], readonly ScalarEntry[]],
  x: NestedScalars
): NestedRealOrComplex;
export function matmulToeplitz(
  c: readonly ScalarEntry[] | readonly [readonly ScalarEntry[], readonly ScalarEntry[]],
  x: NestedScalars
): NestedRealOrComplex {
  const fn = 'matmulToeplitz';
  const pair = Array.isArray(c) && c.length === 2 && Array.isArray(c[0]) && Array.isArray(c[1]);
  const column = readNdComplex(fn, pair ? c[0] : c);
  const row = pair ? readNdComplex(fn, c[1]) : { ...column, im: column.im.map((y) => -y) };
  const X = readNdComplex(fn, x);
  if (column.shape.length !== 1 || row.shape.length !== 1) {
    throw new RangeError(`${fn}: c and r must be vectors`);
  }
  if (X.shape.length < 1 || X.shape.length > 2 || X.shape[0] !== row.shape[0]) {
    throw new RangeError(
      `${fn}: x must have ${row.shape[0]} rows, got the shape [${X.shape.join(', ')}]`
    );
  }
  const m = column.shape[0];
  const n = row.shape[0];
  const k = X.shape.length === 1 ? 1 : X.shape[1];
  const complex = column.isComplex || row.isComplex || X.isComplex;
  const re = new Float64Array(m * k);
  const im = new Float64Array(m * k);
  if (m * n <= TOEPLITZ_DIRECT_LIMIT) {
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        const tr = i >= j ? column.re[i - j] : row.re[j - i];
        const ti = i >= j ? column.im[i - j] : row.im[j - i];
        for (let l = 0; l < k; l++) {
          const xr = X.re[j * k + l];
          const xi = X.im[j * k + l];
          re[i * k + l] += tr * xr - ti * xi;
          im[i * k + l] += tr * xi + ti * xr;
        }
      }
    }
  } else {
    // Embed T in a circulant matrix whose order is a power of two.
    const size = 2 ** Math.ceil(Math.log2(m + n - 1));
    const cr = new Float64Array(size);
    const ci = new Float64Array(size);
    cr.set(column.re);
    ci.set(column.im);
    for (let j = 1; j < n; j++) {
      cr[size - j] = row.re[j];
      ci[size - j] = row.im[j];
    }
    const symbol = mixedRadixDft(cr, ci, false);
    for (let l = 0; l < k; l++) {
      const xr = new Float64Array(size);
      const xi = new Float64Array(size);
      for (let j = 0; j < n; j++) {
        xr[j] = X.re[j * k + l];
        xi[j] = X.im[j * k + l];
      }
      const s = mixedRadixDft(xr, xi, false);
      for (let i = 0; i < size; i++) {
        xr[i] = s.re[i] * symbol.re[i] - s.im[i] * symbol.im[i];
        xi[i] = s.re[i] * symbol.im[i] + s.im[i] * symbol.re[i];
      }
      const y = mixedRadixDft(xr, xi, true);
      for (let i = 0; i < m; i++) {
        re[i * k + l] = y.re[i];
        im[i * k + l] = y.im[i];
      }
    }
  }
  return nestedResult(X.shape.length === 1 ? [m] : [m, k], re, im, complex);
}

/** Options of {@link solvehBanded}. */
export interface SolvehBandedOptions {
  /** Whether `ab` holds the lower diagonals. Default `false`: the upper ones. */
  lower?: boolean;
}

/**
 * Solve `A x = b` for a symmetric or Hermitian positive definite band matrix (SciPy
 * `solveh_banded`), by a banded Cholesky factorization in `O(n u²)` operations.
 *
 * @param ab - Band storage, `(u + 1) × n`: `ab[u + i - j][j] = A[i][j]` for `i <= j` in upper form,
 *   `ab[i - j][j] = A[i][j]` for `i >= j` in lower form.
 * @param b - Right-hand side: a vector of length `n`, or an `n × k` matrix.
 * @param options - `{ lower }`.
 * @returns The solution, with the shape of `b`.
 * @throws NumericError when the matrix is not positive definite.
 * @example
 * solvehBanded([[0, 1], [2, 2]], [3, 3]) // [1, 1]
 */
export function solvehBanded(
  ab: readonly (readonly number[])[],
  b: readonly number[],
  options?: SolvehBandedOptions
): number[];
export function solvehBanded(
  ab: readonly (readonly number[])[],
  b: readonly (readonly number[])[],
  options?: SolvehBandedOptions
): number[][];
export function solvehBanded(
  ab: ComplexOrRealMatrixInput,
  b: NestedScalars,
  options?: SolvehBandedOptions
): NestedRealOrComplex;
export function solvehBanded(
  ab: ComplexOrRealMatrixInput,
  b: NestedScalars,
  options: SolvehBandedOptions = {}
): NestedRealOrComplex {
  const fn = 'solvehBanded';
  const M = parseMatrix(fn, ab);
  const B = readNdComplex(fn, b);
  assertFiniteBuffer(fn, 'b', B);
  const lower = options.lower ?? false;
  const n = M.cols;
  const u = M.rows - 1;
  if (B.shape.length < 1 || B.shape.length > 2 || B.shape[0] !== n) {
    throw new RangeError(`${fn}: b must have ${n} rows, got the shape [${B.shape.join(', ')}]`);
  }
  const complex = M.isComplex || B.isComplex;
  if (B.re.length === 0) return nestedResult(B.shape, B.re, B.im, complex);
  const k = B.shape.length === 1 ? 1 : B.shape[1];
  // Lower band storage: entry (j + d, j) of diagonal d.
  const entry = (part: number[][], d: number, j: number): number =>
    j + d >= n ? 0 : lower ? part[d][j] : part[u - d][j + d];
  const sign = lower ? 1 : -1;
  // A Hermitian band of width u is a real symmetric band of width 2u + 1, with the 2 × 2 blocks
  // [[a, -b], [b, a]].
  const imaginary = M.im;
  let band: number[][];
  let rhs: number[][];
  if (imaginary === null) {
    band = Array.from({ length: u + 1 }, (_, d) =>
      Array.from({ length: n }, (_, j) => entry(M.re, d, j))
    );
    rhs = Array.from({ length: n }, (_, i) => [
      ...B.re.slice(i * k, i * k + k),
      ...(B.isComplex ? B.im.slice(i * k, i * k + k) : []),
    ]);
  } else {
    band = Array.from({ length: 2 * u + 2 }, () => new Array<number>(2 * n).fill(0));
    for (let d = 0; d <= u; d++) {
      for (let j = 0; j + d < n; j++) {
        const a = entry(M.re, d, j);
        const y = d === 0 ? 0 : sign * entry(imaginary, d, j);
        band[2 * d][2 * j] = a;
        band[2 * d][2 * j + 1] = a;
        band[2 * d + 1][2 * j] = y;
        if (d > 0) band[2 * d - 1][2 * j + 1] = -y;
      }
    }
    rhs = Array.from({ length: 2 * n }, (_, i) => {
      const at = (i >> 1) * k;
      return Array.from((i % 2 === 0 ? B.re : B.im).slice(at, at + k));
    });
  }
  let x: number[][];
  try {
    x = choSolveBanded({ cb: choleskyBanded(band, { lower: true }), lower: true }, rhs);
  } catch (error) {
    if (!(error instanceof NumericError)) throw error;
    throw new NumericError(
      { reason: 'singular', fn, message: `${fn}: the matrix is not positive definite` },
      { cause: error }
    );
  }
  const re = new Float64Array(n * k);
  const im = new Float64Array(n * k);
  for (let i = 0; i < n; i++) {
    for (let l = 0; l < k; l++) {
      re[i * k + l] = imaginary === null ? x[i][l] : x[2 * i][l];
      if (imaginary !== null) im[i * k + l] = x[2 * i + 1][l];
      else if (B.isComplex) im[i * k + l] = x[i][k + l];
    }
  }
  return nestedResult(B.shape, re, im, complex);
}
