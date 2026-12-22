/**
 * MATLAB & SciPy special matrix constructors (#1705):
 * `magic`, `rosser`, `wilkinson`, `invpascal`, `fiedler_companion` /
 * `fiedlerCompanion`, `convolution_matrix` / `convolutionMatrix`, and
 * complex/Hermitian-aware `toeplitz`.
 *
 * @packageDocumentation
 */

import { Complex, mathTyped } from '@danielsimonjr/mathts-core';
import { DenseMatrix, isDenseMatrix } from '../../types/DenseMatrix.js';
import { SparseMatrix, isSparseMatrix } from '../../types/SparseMatrix.js';
import {
  assertMatrixElements,
  requireNonNegInt,
  assertPosInt,
  isBoxedMatrixLike,
  parseComplexVector,
  type BoxedMatrixLike,
  type ComplexVectorInput,
  typeNameOf,
  zeros2D,
} from './matrix-input.js';

/** Kind selector for {@link invpascal}. */
export type InvPascalKind = 'symmetric' | 'lower' | 'upper';

/** Convolution output mode for {@link convolution_matrix}. */
export type ConvolutionMode = 'full' | 'same' | 'valid';

/** Return type for {@link toeplitz} when invoked with matrix containers or complex vectors. */
export type ToeplitzResult =
  number[][] | Complex[][] | DenseMatrix | SparseMatrix | BoxedMatrixLike;

/** Exact 8×8 Rosser symmetric integer test matrix (MATLAB `rosser`). */
const ROSSER_DATA: readonly (readonly number[])[] = [
  [611, 196, -192, 407, -8, -52, -49, 29],
  [196, 899, 113, -192, -71, -43, -8, -44],
  [-192, 113, 899, 196, 61, 49, 8, 52],
  [407, -192, 196, 611, 8, 44, 59, -23],
  [-8, -71, 61, 8, 411, -599, 208, 208],
  [-52, -43, 49, 44, -599, 411, 208, 208],
  [-49, -8, 8, 59, 208, 208, 99, -911],
  [29, -44, 52, -23, 208, 208, -911, 99],
];

/**
 * Construct an `n × n` magic square whose entries are `1 .. n²` with equal row,
 * column, and main-diagonal sums (for `n >= 3`), matching MATLAB/Octave `magic(n)`.
 *
 * Uses Moler's exact placement for all three order classes: odd (Siamese),
 * doubly even (`n % 4 === 0`), and singly even (`n % 4 === 2`, Strachey quadrant
 * exchange). Returns `[]` for `n = 0`, `[[1]]` for `n = 1`, and `[[1, 3], [4, 2]]`
 * for `n = 2`.
 *
 * @param n - Non-negative integer order of the magic square.
 * @returns An `n × n` magic matrix.
 */
export function magic(n: number): number[][] {
  const order = requireNonNegInt('magic', 'n', n);
  assertMatrixElements('magic', order, order);

  if (order === 0) return [];
  if (order === 1) return [[1]];
  if (order === 2) {
    return [
      [1, 3],
      [4, 2],
    ];
  }

  if (order % 2 === 1) {
    const out = zeros2D(order, order);
    const half = (order + 3) / 2;
    for (let r = 0; r < order; r++) {
      const i = r + 1;
      for (let c = 0; c < order; c++) {
        const j = c + 1;
        const a = (((i + j - half) % order) + order) % order;
        const b = (((i + 2 * j - 2) % order) + order) % order;
        out[r][c] = order * a + b + 1;
      }
    }
    return out;
  }

  if (order % 4 === 0) {
    const out = zeros2D(order, order);
    const maxPlusOne = order * order + 1;
    for (let r = 0; r < order; r++) {
      const r4 = r & 3;
      for (let c = 0; c < order; c++) {
        const c4 = c & 3;
        const val = r * order + c + 1;
        out[r][c] = r4 === c4 || r4 + c4 === 3 ? maxPlusOne - val : val;
      }
    }
    return out;
  }

  // Singly even: order = 4k + 2 (order >= 6), p = order / 2 is odd.
  const p = order / 2;
  const p2 = p * p;
  const q = magic(p);
  const out = zeros2D(order, order);
  for (let r = 0; r < p; r++) {
    for (let c = 0; c < p; c++) {
      const base = q[r][c];
      out[r][c] = base;
      out[r][c + p] = base + 2 * p2;
      out[r + p][c] = base + 3 * p2;
      out[r + p][c + p] = base + p2;
    }
  }

  const k = (order - 2) / 4;
  for (let r = 0; r < p; r++) {
    for (let c = 0; c < k; c++) {
      const tmp = out[r][c];
      out[r][c] = out[r + p][c];
      out[r + p][c] = tmp;
    }
    for (let c = order - k + 1; c < order; c++) {
      const tmp = out[r][c];
      out[r][c] = out[r + p][c];
      out[r + p][c] = tmp;
    }
  }

  // Final Strachey exchange in row k of the top/bottom halves, columns 0 and k.
  const tmp0 = out[k][0];
  out[k][0] = out[k + p][0];
  out[k + p][0] = tmp0;

  const tmpK = out[k][k];
  out[k][k] = out[k + p][k];
  out[k + p][k] = tmpK;

  return out;
}

/**
 * Return the classic 8×8 Rosser symmetric eigenvalue test matrix (MATLAB `rosser`).
 *
 * The matrix has integer entries, a double eigenvalue at `1000`, three nearly equal
 * eigenvalues near `1020`, a zero eigenvalue, and two small eigenvalues of opposite sign.
 *
 * @returns A fresh 8×8 copy of the Rosser matrix.
 */
export function rosser(): number[][] {
  return ROSSER_DATA.map((row) => row.slice());
}

/**
 * Construct Wilkinson's `n × n` symmetric tridiagonal eigenvalue test matrix
 * (MATLAB `wilkinson(n)`).
 *
 * The superdiagonal and subdiagonal are all `1`s, and the main diagonal is
 * `|(n - 1)/2 - i|` for `i = 0 .. n - 1` (e.g. `[10, 9, ..., 0, ..., 9, 10]` for `n = 21`).
 *
 * @param n - Non-negative integer matrix order.
 * @returns An `n × n` symmetric tridiagonal matrix.
 */
export function wilkinson(n: number): number[][] {
  const order = requireNonNegInt('wilkinson', 'n', n);
  assertMatrixElements('wilkinson', order, order);
  if (order === 0) return [];
  if (order === 1) return [[0]];

  const out = zeros2D(order, order);
  const mid = (order - 1) / 2;
  for (let i = 0; i < order; i++) {
    out[i][i] = Math.abs(mid - i);
    if (i + 1 < order) {
      out[i][i + 1] = 1;
      out[i + 1][i] = 1;
    }
  }
  return out;
}

/**
 * Construct the exact inverse of the `n × n` Pascal matrix, matching
 * `scipy.linalg.invpascal(n, kind)`.
 *
 * - `'lower'`: lower-triangular alternating binomial inverse `L⁻¹[i][j] = (-1)^(i-j) C(i, j)`
 * - `'upper'`: upper-triangular transpose `U⁻¹ = (L⁻¹)ᵀ`
 * - `'symmetric'` (default): `P⁻¹ = U⁻¹ L⁻¹`, i.e.
 *   `P⁻¹[i][j] = (-1)^(i+j) Σ_{k=max(i,j)}^{n-1} C(k, i) C(k, j)`
 *
 * Uses exact `BigInt` binomial arithmetic internally before converting to IEEE 754
 * numbers to avoid intermediate cancellation drift.
 *
 * @param n - Non-negative integer matrix order.
 * @param kind - Structure of the Pascal matrix: `'symmetric'` (default), `'lower'`, or `'upper'`.
 * @returns The `n × n` inverse Pascal matrix.
 */
export function invpascal(n: number, kind: InvPascalKind = 'symmetric'): number[][] {
  const order = requireNonNegInt('invpascal', 'n', n);
  if (typeof kind !== 'string') {
    throw new TypeError(`invpascal: kind must be a string, got ${typeNameOf(kind)}`);
  }
  if (kind !== 'symmetric' && kind !== 'lower' && kind !== 'upper') {
    throw new RangeError(`invpascal: kind must be 'symmetric', 'lower', or 'upper', got '${kind}'`);
  }
  assertMatrixElements('invpascal', order, order);
  if (order === 0) return [];

  // Build exact BigInt Pascal triangle table C(k, j) for 0 <= j <= k < order.
  const binom: bigint[][] = new Array<bigint[]>(order);
  for (let k = 0; k < order; k++) {
    const row = new Array<bigint>(k + 1);
    row[0] = 1n;
    row[k] = 1n;
    for (let j = 1; j < k; j++) {
      row[j] = binom[k - 1][j - 1] + binom[k - 1][j];
    }
    binom[k] = row;
  }

  const out = zeros2D(order, order);

  if (kind === 'lower') {
    for (let i = 0; i < order; i++) {
      for (let j = 0; j <= i; j++) {
        const sign = (i - j) % 2 === 0 ? 1 : -1;
        out[i][j] = sign * Number(binom[i][j]);
      }
    }
    return out;
  }

  if (kind === 'upper') {
    for (let i = 0; i < order; i++) {
      for (let j = i; j < order; j++) {
        const sign = (j - i) % 2 === 0 ? 1 : -1;
        out[i][j] = sign * Number(binom[j][i]);
      }
    }
    return out;
  }

  // Symmetric: S_inv[i][j] = (-1)^(i+j) * sum_{k=max(i,j)}^{order-1} C(k, i) * C(k, j)
  for (let i = 0; i < order; i++) {
    for (let j = i; j < order; j++) {
      let sum = 0n;
      for (let k = j; k < order; k++) {
        sum += binom[k][i] * binom[k][j];
      }
      const signed = (i + j) % 2 === 0 ? sum : -sum;
      const val = Number(signed);
      out[i][j] = val;
      out[j][i] = val;
    }
  }
  return out;
}

/**
 * Construct a Fiedler companion matrix for a polynomial given by coefficients
 * `a = [a₀, a₁, …, aₙ]` (highest degree first), matching `scipy.linalg.fiedler_companion`.
 *
 * The eigenvalues of the resulting `n × n` pentadiagonal matrix match the roots of
 * `a₀ xⁿ + a₁ xⁿ⁻¹ + … + aₙ = 0`. Accepts real or complex coefficients.
 *
 * @param a - 1-D vector of polynomial coefficients (highest degree first, `a[0] !== 0`).
 * @returns The `(a.length - 1) × (a.length - 1)` Fiedler companion matrix (`[]` if `a.length === 1`).
 */
export function fiedler_companion(a: ComplexVectorInput): number[][] | Complex[][] {
  const { values, isComplex } = parseComplexVector('fiedler_companion', a, { requireFinite: true });
  if (values.length < 1) {
    throw new RangeError('fiedler_companion: input vector must contain at least 1 coefficient');
  }
  const a0 = values[0];
  const a0NormSq = a0.re * a0.re + a0.im * a0.im;
  if (a0NormSq === 0) {
    throw new RangeError('fiedler_companion: leading coefficient a[0] must be nonzero');
  }

  const n = values.length - 1;
  assertMatrixElements('fiedler_companion', n, n);
  if (n === 0) return [];

  if (!isComplex) {
    const b = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      const v = -values[i + 1].re / a0.re;
      b[i] = v === 0 ? 0 : v;
    }
    const out = zeros2D(n, n);
    out[0][0] = b[0];
    if (n === 1) return out;
    out[1][0] = 1;
    for (let r = 0; r + 1 < n; r += 2) {
      out[r][r + 1] = b[r + 1];
    }
    for (let r = 2; r < n; r += 2) {
      out[r][r - 1] = b[r];
    }
    for (let r = 0; r + 2 < n; r += 2) {
      out[r][r + 2] = 1;
    }
    for (let r = 3; r < n; r += 2) {
      out[r][r - 2] = 1;
    }
    return out;
  }

  // Complex coefficients: b[i] = -values[i + 1] / a0
  const b: Complex[] = new Array<Complex>(n);
  for (let i = 0; i < n; i++) {
    const num = values[i + 1];
    const re = -(num.re * a0.re + num.im * a0.im) / a0NormSq;
    const im = -(num.im * a0.re - num.re * a0.im) / a0NormSq;
    b[i] = new Complex(re === 0 ? 0 : re, im === 0 ? 0 : im);
  }
  const out: Complex[][] = Array.from({ length: n }, () =>
    Array.from({ length: n }, () => new Complex(0, 0))
  );
  out[0][0] = b[0];
  if (n === 1) return out;
  out[1][0] = new Complex(1, 0);
  for (let r = 0; r + 1 < n; r += 2) {
    out[r][r + 1] = b[r + 1];
  }
  for (let r = 2; r < n; r += 2) {
    out[r][r - 1] = b[r];
  }
  for (let r = 0; r + 2 < n; r += 2) {
    out[r][r + 2] = new Complex(1, 0);
  }
  for (let r = 3; r < n; r += 2) {
    out[r][r - 2] = new Complex(1, 0);
  }
  return out;
}

/**
 * CamelCase alias for {@link fiedler_companion}.
 */
export const fiedlerCompanion = fiedler_companion;

/**
 * Construct the banded Toeplitz convolution matrix `A` such that `A · v` equals
 * the 1-D linear convolution of `a` with an `n`-element vector `v`, matching
 * `scipy.linalg.convolution_matrix(a, n, mode)`.
 *
 * - `'full'` (default): shape `(a.length + n - 1) × n`
 * - `'same'`: shape `n × n`, centered on `a`
 * - `'valid'`: shape `(|a.length - n| + 1) × n`
 *
 * @param a - Non-empty 1-D convolution kernel (real or complex).
 * @param n - Positive integer length of the vector to be convolved.
 * @param mode - Convolution mode: `'full'` (default), `'same'`, or `'valid'`.
 * @returns The convolution matrix.
 */
export function convolution_matrix(
  a: ComplexVectorInput,
  n: number,
  mode: ConvolutionMode = 'full'
): number[][] | Complex[][] {
  const { values, isComplex } = parseComplexVector('convolution_matrix', a, {
    requireFinite: true,
  });
  const cols = assertPosInt('convolution_matrix', 'n', n);
  if (values.length < 1) {
    throw new RangeError('convolution_matrix: input vector a must be non-empty');
  }
  if (typeof mode !== 'string') {
    throw new TypeError(`convolution_matrix: mode must be a string, got ${typeNameOf(mode)}`);
  }
  if (mode !== 'full' && mode !== 'same' && mode !== 'valid') {
    throw new RangeError(
      `convolution_matrix: mode must be 'full', 'same', or 'valid', got '${mode}'`
    );
  }

  const m = values.length;
  let rowOffset = 0;
  let rows = m + cols - 1;
  if (mode === 'same') {
    rowOffset = Math.floor((Math.min(m, cols) - 1) / 2);
    rows = Math.max(m, cols);
  } else if (mode === 'valid') {
    rowOffset = Math.min(m, cols) - 1;
    rows = Math.abs(m - cols) + 1;
  }

  assertMatrixElements('convolution_matrix', rows, cols);

  if (!isComplex) {
    const out = zeros2D(rows, cols);
    for (let i = 0; i < rows; i++) {
      const fullRow = i + rowOffset;
      for (let j = 0; j < cols; j++) {
        const idx = fullRow - j;
        if (idx >= 0 && idx < m) {
          out[i][j] = values[idx].re;
        }
      }
    }
    return out;
  }

  const out: Complex[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => new Complex(0, 0))
  );
  for (let i = 0; i < rows; i++) {
    const fullRow = i + rowOffset;
    for (let j = 0; j < cols; j++) {
      const idx = fullRow - j;
      if (idx >= 0 && idx < m) {
        out[i][j] = new Complex(values[idx].re, values[idx].im);
      }
    }
  }
  return out;
}

/**
 * CamelCase alias for {@link convolution_matrix}.
 */
export const convolutionMatrix = convolution_matrix;

/** Wrap a real or complex 2-D matrix into the caller's matrix container class if applicable. */
function wrapToeplitzContainer(
  template: unknown,
  data: number[][] | Complex[][],
  rows: number,
  cols: number,
  isComplex: boolean
): ToeplitzResult {
  if (isDenseMatrix(template)) {
    if (isComplex) return data;
    const realData = data as number[][];
    return rows > 0 && cols > 0 ? DenseMatrix.fromArray(realData) : DenseMatrix.zeros(rows, cols);
  }
  if (isSparseMatrix(template)) {
    if (isComplex) return data;
    const realData = data as number[][];
    const dense =
      rows > 0 && cols > 0 ? DenseMatrix.fromArray(realData) : DenseMatrix.zeros(rows, cols);
    return SparseMatrix.fromDense(dense);
  }
  if (isBoxedMatrixLike(template)) {
    if (rows === 0 || cols === 0) {
      if (template.storage?.() === 'sparse' && template.createSparseMatrix) {
        return template.createSparseMatrix({
          values: [],
          index: [],
          ptr: new Array<number>(cols + 1).fill(0),
          size: [rows, cols],
        });
      }
      if (template.createDenseMatrix) {
        return template.createDenseMatrix({ data: [], size: [rows, cols] });
      }
    }
    if (template.create) {
      return template.create(data);
    }
  }
  return data;
}

function toeplitzImpl(c: ComplexVectorInput, r?: ComplexVectorInput): ToeplitzResult {
  const colParsed = parseComplexVector('toeplitz', c);
  const rowParsed = r === undefined ? null : parseComplexVector('toeplitz', r);
  const isComplex = colParsed.isComplex || (rowParsed !== null && rowParsed.isComplex);

  const col = colParsed.values;
  const row = rowParsed !== null ? rowParsed.values : col;
  const m = col.length;
  const n = row.length;
  assertMatrixElements('toeplitz', m, n);

  const containerTemplate =
    isDenseMatrix(c) || isSparseMatrix(c) || isBoxedMatrixLike(c)
      ? c
      : r !== undefined && (isDenseMatrix(r) || isSparseMatrix(r) || isBoxedMatrixLike(r))
        ? r
        : null;

  if (!isComplex) {
    const result = Array.from({ length: m }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i >= j ? col[i - j].re : row[j - i].re))
    );
    return containerTemplate
      ? wrapToeplitzContainer(containerTemplate, result, m, n, false)
      : result;
  }

  // Complex Toeplitz:
  // - 1-arg form (r === undefined): Hermitian-like MATLAB/SciPy convention where
  //   T[i][j] = c[i - j] for i >= j (including c[0] on diagonal) and
  //   T[i][j] = conj(c[j - i]) for i < j.
  // - 2-arg form: T[i][j] = c[i - j] for i >= j, r[j - i] for i < j.
  const conjugateUpper = rowParsed === null;
  const result: Complex[][] = Array.from({ length: m }, (_, i) =>
    Array.from({ length: n }, (_, j) => {
      if (i >= j) {
        const v = col[i - j];
        return new Complex(v.re, v.im);
      }
      const v = row[j - i];
      const im = conjugateUpper ? -v.im : v.im;
      return new Complex(v.re, im === 0 ? 0 : im);
    })
  );
  return containerTemplate ? wrapToeplitzContainer(containerTemplate, result, m, n, true) : result;
}

/**
 * Construct a Toeplitz matrix from first column `c` and optional first row `r`.
 *
 * - For real inputs, `T[i][j] = c[i - j]` when `i >= j`, and `r[j - i]` when `i < j`
 *   (defaulting `r = c`, yielding a symmetric Toeplitz matrix).
 * - For complex 1-argument `toeplitz(c)`, the upper triangle uses the complex conjugate
 *   `conj(c[j - i])` while the main diagonal keeps `c[0]`, matching MATLAB `toeplitz(c)`
 *   and `scipy.linalg.toeplitz(c)`.
 * - Preserves `DenseMatrix`, `SparseMatrix`, and boxed `Matrix` container types when
 *   passed as `c` or `r`.
 */
export const toeplitz = /* @__PURE__ */ mathTyped('toeplitz', {
  any: toeplitzImpl,
  'any, any': toeplitzImpl,
}) as {
  (c: readonly number[] | Float64Array, r?: readonly number[] | Float64Array): number[][];
  (c: readonly Complex[], r?: readonly Complex[]): Complex[][];
  (
    c: DenseMatrix | SparseMatrix | BoxedMatrixLike,
    r?: ComplexVectorInput
  ): DenseMatrix | SparseMatrix | BoxedMatrixLike | Complex[][];
  (
    c: ComplexVectorInput,
    r: DenseMatrix | SparseMatrix | BoxedMatrixLike
  ): DenseMatrix | SparseMatrix | BoxedMatrixLike | Complex[][];
  (c: ComplexVectorInput, r?: ComplexVectorInput): ToeplitzResult;
};
