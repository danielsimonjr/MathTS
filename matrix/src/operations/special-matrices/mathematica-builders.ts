/**
 * Mathematica special & structured matrix builders (#1705):
 * `CauchyMatrix`, `JordanMatrix`, `PermutationMatrix`, `ReflectionMatrix`,
 * `ScalingMatrix`, `ShearingMatrix`, `SymmetricMatrix`, `HermitianMatrix`,
 * `LowerTriangularMatrix`, `UpperTriangularMatrix`, `OrthogonalMatrix`,
 * `BlockLowerTriangularMatrix`, and `BlockUpperTriangularMatrix`.
 *
 * @packageDocumentation
 */

import { Complex, mulberry32 } from '@danielsimonjr/mathts-core';
import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { DenseMatrix } from '../../types/DenseMatrix.js';
import { qr } from '../qr/qr.js';
import { svd } from '../svd/svd.js';
import {
  assertFiniteInt,
  requireFiniteNumber,
  assertMatrixElements,
  requireNonNegInt,
  eye2D,
  isAllFiniteMatrix,
  normalSamples,
  parseComplexVector,
  parseMatrix,
  parseRealVector,
  readScalarEntry,
  type ComplexOrRealMatrixInput,
  type ComplexVectorInput,
  type SpecialMatrixVectorInput,
  type ParsedMatrix,
  type ScalarEntry,
  typeNameOf,
  zeros2D,
} from './matrix-input.js';

/** Triangle source mode for {@link SymmetricMatrix} and {@link HermitianMatrix}. */
export type SymmetryMode = 'upper' | 'lower' | 'average';

/** Single Jordan block specification `[eigenvalue, size]` for {@link JordanMatrix}. */
export type JordanBlockSpec = readonly [ScalarEntry, number];

/**
 * Construct a Cauchy matrix `C[i][j] = 1 / (x[i] + y[j])`, matching Wolfram `CauchyMatrix[x, y]`.
 *
 * Defaults `y = x` when omitted. Supports rectangular (`m × n`) as well as complex vectors.
 *
 * @param x - Row generator vector (real or complex).
 * @param y - Optional column generator vector (defaults to `x`).
 * @returns An `x.length × y.length` Cauchy matrix (`number[][]` or `Complex[][]`).
 */
export function CauchyMatrix(
  x: ComplexVectorInput,
  y?: ComplexVectorInput
): number[][] | Complex[][] {
  const xp = parseComplexVector('CauchyMatrix', x, { requireFinite: true });
  const yp = y === undefined ? xp : parseComplexVector('CauchyMatrix', y, { requireFinite: true });
  const m = xp.values.length;
  const n = yp.values.length;
  assertMatrixElements('CauchyMatrix', m, n);

  if (!xp.isComplex && !yp.isComplex) {
    const out = zeros2D(m, n);
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        const denom = xp.values[i].re + yp.values[j].re;
        if (denom === 0) {
          throw new RangeError(`CauchyMatrix: zero denominator x[${i}] + y[${j}] = 0`);
        }
        out[i][j] = 1 / denom;
      }
    }
    return out;
  }

  const out: Complex[][] = Array.from({ length: m }, () => new Array<Complex>(n));
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      const re = xp.values[i].re + yp.values[j].re;
      const im = xp.values[i].im + yp.values[j].im;
      const normSq = re * re + im * im;
      if (normSq === 0) {
        throw new RangeError(`CauchyMatrix: zero denominator x[${i}] + y[${j}] = 0`);
      }
      const invRe = re / normSq;
      const invIm = -im / normSq;
      out[i][j] = new Complex(invRe === 0 ? 0 : invRe, invIm === 0 ? 0 : invIm);
    }
  }
  return out;
}

/**
 * Construct a Jordan block or block-diagonal Jordan normal-form matrix.
 *
 * Supports two call forms:
 * - `JordanMatrix(lambda, size)`: single `size × size` Jordan block with `lambda` on
 *   the main diagonal and `1` on the superdiagonal.
 * - `JordanMatrix([[lambda1, size1], [lambda2, size2], ...])`: block-diagonal matrix
 *   composed of the specified Jordan blocks.
 *
 * @param blocksOrLambda - Array of `[eigenvalue, size]` pairs, or a single scalar eigenvalue.
 * @param size - Block order when the first argument is a scalar eigenvalue.
 * @returns The Jordan matrix (`number[][]` or `Complex[][]`).
 */
export function JordanMatrix(
  blocksOrLambda: readonly JordanBlockSpec[] | ScalarEntry,
  size?: number
): number[][] | Complex[][] {
  const blocks: Array<{ re: number; im: number; isComplex: boolean; size: number }> = [];
  let hasComplex = false;

  if (Array.isArray(blocksOrLambda)) {
    if (size !== undefined) {
      throw new TypeError(
        'JordanMatrix: unexpected second argument when passing a list of Jordan blocks'
      );
    }
    for (let idx = 0; idx < blocksOrLambda.length; idx++) {
      const spec = blocksOrLambda[idx];
      if (!Array.isArray(spec) || spec.length !== 2) {
        throw new TypeError(
          `JordanMatrix: block ${idx} must be a [lambda, size] pair, got ${typeNameOf(spec)}`
        );
      }
      const entry = readScalarEntry('JordanMatrix', spec[0], `in block ${idx}`);
      if (!Number.isFinite(entry.re) || !Number.isFinite(entry.im)) {
        throw new RangeError(`JordanMatrix: eigenvalue in block ${idx} must be finite`);
      }
      const k = requireNonNegInt('JordanMatrix', `block[${idx}].size`, spec[1]);
      if (entry.isComplex) hasComplex = true;
      blocks.push({ re: entry.re, im: entry.im, isComplex: entry.isComplex, size: k });
    }
  } else {
    const entry = readScalarEntry('JordanMatrix', blocksOrLambda, 'as lambda');
    if (!Number.isFinite(entry.re) || !Number.isFinite(entry.im)) {
      throw new RangeError('JordanMatrix: lambda must be finite');
    }
    const k = requireNonNegInt('JordanMatrix', 'size', size);
    if (entry.isComplex) hasComplex = true;
    blocks.push({ re: entry.re, im: entry.im, isComplex: entry.isComplex, size: k });
  }

  let total = 0;
  for (const b of blocks) total += b.size;
  assertMatrixElements('JordanMatrix', total, total);
  if (total === 0) return [];

  if (!hasComplex) {
    const out = zeros2D(total, total);
    let offset = 0;
    for (const b of blocks) {
      for (let i = 0; i < b.size; i++) {
        out[offset + i][offset + i] = b.re;
        if (i + 1 < b.size) out[offset + i][offset + i + 1] = 1;
      }
      offset += b.size;
    }
    return out;
  }

  const out: Complex[][] = Array.from({ length: total }, () =>
    Array.from({ length: total }, () => new Complex(0, 0))
  );
  let offset = 0;
  for (const b of blocks) {
    for (let i = 0; i < b.size; i++) {
      out[offset + i][offset + i] = new Complex(b.re, b.im);
      if (i + 1 < b.size) out[offset + i][offset + i + 1] = new Complex(1, 0);
    }
    offset += b.size;
  }
  return out;
}

/**
 * Construct a permutation matrix from a permutation list `perm`, matching Wolfram
 * `PermutationMatrix[perm]`.
 *
 * Accepts either 1-based permutations of `{1, …, n}` (Wolfram convention, where
 * `P[i][perm[i] - 1] = 1` so `(P · v)[i] = v[perm[i] - 1]`) or 0-based permutations
 * of `{0, …, n - 1}` (where `P[i][perm[i]] = 1`).
 *
 * @param perm - Permutation vector of integers (`1..n` or `0..n-1`).
 * @returns An `n × n` 0-1 orthogonal permutation matrix.
 */
export function PermutationMatrix(perm: SpecialMatrixVectorInput): number[][] {
  const vec = parseRealVector('PermutationMatrix', perm, { requireFinite: true });
  const n = vec.length;
  assertMatrixElements('PermutationMatrix', n, n);
  if (n === 0) return [];

  let minVal = Infinity;
  let maxVal = -Infinity;
  for (let i = 0; i < n; i++) {
    const v = vec[i];
    if (!Number.isSafeInteger(v)) {
      throw new RangeError(`PermutationMatrix: entry at index ${i} must be an integer, got ${v}`);
    }
    if (v < minVal) minVal = v;
    if (v > maxVal) maxVal = v;
  }

  let base: number;
  if (minVal === 1 && maxVal === n) {
    base = 1;
  } else if (minVal === 0 && maxVal === n - 1) {
    base = 0;
  } else {
    throw new RangeError(
      `PermutationMatrix: expected a permutation of 1..${n} or 0..${n - 1}, got range [${minVal}, ${maxVal}]`
    );
  }

  const seen = new Uint8Array(n);
  const out = zeros2D(n, n);
  for (let i = 0; i < n; i++) {
    const idx = vec[i] - base;
    if (seen[idx]) {
      throw new RangeError(`PermutationMatrix: duplicate entry ${vec[i]} in permutation`);
    }
    seen[idx] = 1;
    out[i][idx] = 1;
  }
  return out;
}

/**
 * Construct the Householder reflection matrix across the hyperplane orthogonal to `v`,
 * matching Wolfram `ReflectionMatrix[v]`.
 *
 * Computes `R = I - 2 (v vᴴ) / (vᴴ v)` (`I - 2 (v vᵀ) / (vᵀ v)` for real vectors),
 * satisfying `R · v = -v` and `R² = I`.
 *
 * @param v - Nonzero real or complex normal vector.
 * @returns An `n × n` orthogonal (or unitary) reflection matrix.
 */
export function ReflectionMatrix(v: ComplexVectorInput): number[][] | Complex[][] {
  const { values, isComplex } = parseComplexVector('ReflectionMatrix', v, { requireFinite: true });
  const n = values.length;
  if (n === 0) {
    throw new RangeError('ReflectionMatrix: normal vector v must be non-empty');
  }
  assertMatrixElements('ReflectionMatrix', n, n);

  let normSq = 0;
  for (let i = 0; i < n; i++) {
    normSq += values[i].re * values[i].re + values[i].im * values[i].im;
  }
  if (normSq === 0) {
    throw new RangeError('ReflectionMatrix: normal vector v must be nonzero');
  }

  const factor = 2 / normSq;
  if (!isComplex) {
    const out = eye2D(n);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        out[i][j] -= factor * values[i].re * values[j].re;
      }
    }
    return out;
  }

  const out: Complex[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => {
      // v_i * conj(v_j)
      const vi = values[i];
      const vj = values[j];
      const prodRe = vi.re * vj.re + vi.im * vj.im;
      const prodIm = vi.im * vj.re - vi.re * vj.im;
      const re = (i === j ? 1 : 0) - factor * prodRe;
      const im = -factor * prodIm;
      return new Complex(re === 0 ? 0 : re, im === 0 ? 0 : im);
    })
  );
  return out;
}

/**
 * Construct a scaling transformation matrix, matching Wolfram `ScalingMatrix[s]` and
 * `ScalingMatrix[s, v]`.
 *
 * - `ScalingMatrix([s₁, …, sₙ])`: diagonal matrix `diag(s₁, …, sₙ)`.
 * - `ScalingMatrix(s, v)`: scales by factor `s` along nonzero direction vector `v` and
 *   fixes vectors orthogonal to `v`, i.e. `I + (s - 1) (v vᵀ) / (vᵀ v)`.
 *
 * @param s - Vector of diagonal scale factors, or scalar scale factor when `v` is provided.
 * @param v - Optional nonzero direction vector for directional scaling.
 * @returns An `n × n` scaling matrix.
 */
export function ScalingMatrix(
  s: SpecialMatrixVectorInput | number,
  v?: SpecialMatrixVectorInput
): number[][] {
  if (v === undefined) {
    if (typeof s === 'number') {
      throw new TypeError(
        'ScalingMatrix: single-argument form requires a vector of scale factors; pass a direction vector v for scalar scaling'
      );
    }
    const factors = parseRealVector('ScalingMatrix', s, { requireFinite: true });
    const n = factors.length;
    assertMatrixElements('ScalingMatrix', n, n);
    const out = zeros2D(n, n);
    for (let i = 0; i < n; i++) out[i][i] = factors[i];
    return out;
  }

  const scale = requireFiniteNumber('ScalingMatrix', 's', s);
  const dir = parseRealVector('ScalingMatrix', v, { requireFinite: true });
  const n = dir.length;
  if (n === 0) {
    throw new RangeError('ScalingMatrix: direction vector v must be non-empty');
  }
  assertMatrixElements('ScalingMatrix', n, n);

  let normSq = 0;
  for (let i = 0; i < n; i++) normSq += dir[i] * dir[i];
  if (normSq === 0) {
    throw new RangeError('ScalingMatrix: direction vector v must be nonzero');
  }

  const coeff = (scale - 1) / normSq;
  const out = eye2D(n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      out[i][j] += coeff * dir[i] * dir[j];
    }
  }
  return out;
}

/**
 * Construct a shear transformation matrix by angle `theta` along direction `v` normal
 * to `n`, matching Wolfram `ShearingMatrix[theta, v, n]`.
 *
 * Computes `S = I + tan(theta) (v̂ n̂ᵀ)` where `v̂ = v / ‖v‖` and `n̂ = n / ‖n‖` are
 * orthogonal unit vectors (`v̂ · n̂ = 0`).
 *
 * @param theta - Shear angle in radians (`cos(theta) !== 0`).
 * @param v - Nonzero shear direction vector.
 * @param n - Nonzero normal vector orthogonal to `v`.
 * @returns A unit-determinant shear matrix of size `v.length × v.length`.
 */
export function ShearingMatrix(
  theta: number,
  v: SpecialMatrixVectorInput,
  n: SpecialMatrixVectorInput
): number[][] {
  const angle = requireFiniteNumber('ShearingMatrix', 'theta', theta);
  const cosTheta = Math.cos(angle);
  if (Math.abs(cosTheta) < 1e-15) {
    throw new RangeError(`ShearingMatrix: tan(theta) is singular for theta = ${angle}`);
  }
  const tanTheta = Math.tan(angle);

  const vv = parseRealVector('ShearingMatrix', v, { requireFinite: true });
  const nn = parseRealVector('ShearingMatrix', n, { requireFinite: true });
  const dim = vv.length;
  if (dim === 0) {
    throw new RangeError('ShearingMatrix: vectors v and n must be non-empty');
  }
  if (nn.length !== dim) {
    throw new RangeError(
      `ShearingMatrix: v and n must have equal length (got ${dim} and ${nn.length})`
    );
  }
  assertMatrixElements('ShearingMatrix', dim, dim);

  let normV = 0;
  let normN = 0;
  let dot = 0;
  for (let i = 0; i < dim; i++) {
    normV += vv[i] * vv[i];
    normN += nn[i] * nn[i];
    dot += vv[i] * nn[i];
  }
  normV = Math.sqrt(normV);
  normN = Math.sqrt(normN);
  if (normV === 0 || normN === 0) {
    throw new RangeError('ShearingMatrix: vectors v and n must both be nonzero');
  }
  if (Math.abs(dot) > 1e-10 * normV * normN) {
    throw new RangeError(
      'ShearingMatrix: direction vector v and normal vector n must be orthogonal'
    );
  }

  const factor = tanTheta / (normV * normN);
  const out = eye2D(dim);
  for (let i = 0; i < dim; i++) {
    for (let j = 0; j < dim; j++) {
      const val = out[i][j] + factor * vv[i] * nn[j];
      out[i][j] = val === 0 ? 0 : val;
    }
  }
  return out;
}

/** Validate `mode` argument for `SymmetricMatrix` / `HermitianMatrix`. */
function assertSymmetryMode(fn: string, mode: unknown): SymmetryMode {
  if (mode === undefined) return 'upper';
  if (typeof mode !== 'string') {
    throw new TypeError(`${fn}: mode must be a string, got ${typeNameOf(mode)}`);
  }
  if (mode !== 'upper' && mode !== 'lower' && mode !== 'average') {
    throw new RangeError(`${fn}: mode must be 'upper', 'lower', or 'average', got '${mode}'`);
  }
  return mode;
}

/**
 * Construct a symmetric matrix (`S = Sᵀ`) from a square matrix `A`, matching Wolfram
 * `SymmetricMatrix[A]`.
 *
 * - `mode = 'upper'` (default): mirrors the upper triangle (`i <= j`) onto the lower triangle.
 * - `mode = 'lower'`: mirrors the lower triangle (`i >= j`) onto the upper triangle.
 * - `mode = 'average'`: returns the symmetric part `(A + Aᵀ) / 2`.
 *
 * @param A - Square real or complex matrix input.
 * @param mode - Construction mode: `'upper'` (default), `'lower'`, or `'average'`.
 * @returns A symmetric matrix (`number[][]` or `Complex[][]`).
 */
export function SymmetricMatrix(
  A: ComplexOrRealMatrixInput,
  mode: SymmetryMode = 'upper'
): number[][] | Complex[][] {
  const m = assertSymmetryMode('SymmetricMatrix', mode);
  const parsed = parseMatrix('SymmetricMatrix', A);
  if (parsed.rows !== parsed.cols) {
    throw notSquareError(
      `SymmetricMatrix: input must be square, got ${parsed.rows}×${parsed.cols}`
    );
  }
  if (!isAllFiniteMatrix(parsed)) {
    throw new RangeError('SymmetricMatrix: matrix must contain only finite entries');
  }
  const n = parsed.rows;
  if (n === 0) return [];

  if (!parsed.isComplex) {
    const out = zeros2D(n, n);
    for (let i = 0; i < n; i++) {
      out[i][i] = parsed.re[i][i];
      for (let j = i + 1; j < n; j++) {
        const val =
          m === 'upper'
            ? parsed.re[i][j]
            : m === 'lower'
              ? parsed.re[j][i]
              : 0.5 * (parsed.re[i][j] + parsed.re[j][i]);
        out[i][j] = val;
        out[j][i] = val;
      }
    }
    return out;
  }

  const im = parsed.im as number[][];
  const out: Complex[][] = Array.from({ length: n }, () => new Array<Complex>(n));
  for (let i = 0; i < n; i++) {
    out[i][i] = new Complex(parsed.re[i][i], im[i][i]);
    for (let j = i + 1; j < n; j++) {
      const re =
        m === 'upper'
          ? parsed.re[i][j]
          : m === 'lower'
            ? parsed.re[j][i]
            : 0.5 * (parsed.re[i][j] + parsed.re[j][i]);
      const iv = m === 'upper' ? im[i][j] : m === 'lower' ? im[j][i] : 0.5 * (im[i][j] + im[j][i]);
      out[i][j] = new Complex(re, iv);
      out[j][i] = new Complex(re, iv);
    }
  }
  return out;
}

/**
 * Construct a Hermitian matrix (`H = Hᴴ`) from a square matrix `A`, matching Wolfram
 * `HermitianMatrix[A]`.
 *
 * - `mode = 'upper'` (default): conjugates the upper triangle onto the lower triangle and
 *   sets diagonal imaginary parts to `0`.
 * - `mode = 'lower'`: conjugates the lower triangle onto the upper triangle and sets
 *   diagonal imaginary parts to `0`.
 * - `mode = 'average'`: returns the Hermitian part `(A + Aᴴ) / 2`.
 *
 * @param A - Square real or complex matrix input.
 * @param mode - Construction mode: `'upper'` (default), `'lower'`, or `'average'`.
 * @returns A Hermitian matrix (`number[][]` for real input, `Complex[][]` for complex input).
 */
export function HermitianMatrix(
  A: ComplexOrRealMatrixInput,
  mode: SymmetryMode = 'upper'
): number[][] | Complex[][] {
  const m = assertSymmetryMode('HermitianMatrix', mode);
  const parsed = parseMatrix('HermitianMatrix', A);
  if (parsed.rows !== parsed.cols) {
    throw notSquareError(
      `HermitianMatrix: input must be square, got ${parsed.rows}×${parsed.cols}`
    );
  }
  if (!isAllFiniteMatrix(parsed)) {
    throw new RangeError('HermitianMatrix: matrix must contain only finite entries');
  }
  const n = parsed.rows;
  if (n === 0) return [];

  if (!parsed.isComplex) {
    return SymmetricMatrix(A, m);
  }

  const im = parsed.im as number[][];
  const out: Complex[][] = Array.from({ length: n }, () => new Array<Complex>(n));
  for (let i = 0; i < n; i++) {
    out[i][i] = new Complex(parsed.re[i][i], 0);
    for (let j = i + 1; j < n; j++) {
      let re: number;
      let iv: number;
      if (m === 'upper') {
        re = parsed.re[i][j];
        iv = im[i][j];
      } else if (m === 'lower') {
        re = parsed.re[j][i];
        iv = -im[j][i];
      } else {
        re = 0.5 * (parsed.re[i][j] + parsed.re[j][i]);
        iv = 0.5 * (im[i][j] - im[j][i]);
      }
      const negIm = -iv === 0 ? 0 : -iv;
      out[i][j] = new Complex(re, iv === 0 ? 0 : iv);
      out[j][i] = new Complex(re, negIm);
    }
  }
  return out;
}

/**
 * Construct the lower-triangular matrix extracted from `A` at diagonal offset `k`,
 * matching Wolfram `LowerTriangularMatrix[A]` / `LowerTriangularize[A, k]`.
 *
 * Sets all entries with `j > i + k` to `0`.
 *
 * @param A - Rectangular real or complex matrix input.
 * @param k - Diagonal offset (`0` = main diagonal, `> 0` includes superdiagonals, `< 0` excludes main diagonal).
 * @returns The lower-triangular matrix (`number[][]` or `Complex[][]`).
 */
export function LowerTriangularMatrix(
  A: ComplexOrRealMatrixInput,
  k: number = 0
): number[][] | Complex[][] {
  const offset = assertFiniteInt('LowerTriangularMatrix', 'k', k);
  const parsed = parseMatrix('LowerTriangularMatrix', A);
  if (!isAllFiniteMatrix(parsed)) {
    throw new RangeError('LowerTriangularMatrix: matrix must contain only finite entries');
  }
  const { rows, cols, re, im, isComplex } = parsed;
  if (rows === 0 || cols === 0) return zeros2D(rows, cols);

  if (!isComplex) {
    const out = zeros2D(rows, cols);
    for (let i = 0; i < rows; i++) {
      const jLim = Math.min(cols - 1, i + offset);
      for (let j = 0; j <= jLim; j++) {
        out[i][j] = re[i][j];
      }
    }
    return out;
  }

  const imArr = im as number[][];
  const out: Complex[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => new Complex(0, 0))
  );
  for (let i = 0; i < rows; i++) {
    const jLim = Math.min(cols - 1, i + offset);
    for (let j = 0; j <= jLim; j++) {
      out[i][j] = new Complex(re[i][j], imArr[i][j]);
    }
  }
  return out;
}

/**
 * Construct the upper-triangular matrix extracted from `A` at diagonal offset `k`,
 * matching Wolfram `UpperTriangularMatrix[A]` / `UpperTriangularize[A, k]`.
 *
 * Sets all entries with `j < i + k` to `0`.
 *
 * @param A - Rectangular real or complex matrix input.
 * @param k - Diagonal offset (`0` = main diagonal, `> 0` excludes main diagonal, `< 0` includes subdiagonals).
 * @returns The upper-triangular matrix (`number[][]` or `Complex[][]`).
 */
export function UpperTriangularMatrix(
  A: ComplexOrRealMatrixInput,
  k: number = 0
): number[][] | Complex[][] {
  const offset = assertFiniteInt('UpperTriangularMatrix', 'k', k);
  const parsed = parseMatrix('UpperTriangularMatrix', A);
  if (!isAllFiniteMatrix(parsed)) {
    throw new RangeError('UpperTriangularMatrix: matrix must contain only finite entries');
  }
  const { rows, cols, re, im, isComplex } = parsed;
  if (rows === 0 || cols === 0) return zeros2D(rows, cols);

  if (!isComplex) {
    const out = zeros2D(rows, cols);
    for (let i = 0; i < rows; i++) {
      const jStart = Math.max(0, i + offset);
      for (let j = jStart; j < cols; j++) {
        out[i][j] = re[i][j];
      }
    }
    return out;
  }

  const imArr = im as number[][];
  const out: Complex[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => new Complex(0, 0))
  );
  for (let i = 0; i < rows; i++) {
    const jStart = Math.max(0, i + offset);
    for (let j = jStart; j < cols; j++) {
      out[i][j] = new Complex(re[i][j], imArr[i][j]);
    }
  }
  return out;
}

/**
 * Construct an orthogonal matrix (`Qᵀ Q = I`), matching Wolfram `OrthogonalMatrix`.
 *
 * Supports two call forms:
 * - `OrthogonalMatrix(n, seed?)`: deterministic Haar-distributed `n × n` orthogonal matrix
 *   via sign-normalized QR factorization of a Gaussian random matrix (Mezzadri 2007).
 * - `OrthogonalMatrix(A)`: nearest orthogonal matrix (polar factor `U · Vᵀ` via SVD) for a
 *   real square matrix `A`, or orthonormal column basis `Q` (via reduced QR) for a tall
 *   matrix `m × n` (`m >= n`). Returns a copy if `A` is already orthogonal.
 *
 * @param input - Non-negative integer order `n`, or a real matrix `A` (`rows >= cols`).
 * @param seed - Optional integer seed when generating an `n × n` Haar orthogonal matrix.
 * @returns An orthogonal matrix with orthonormal columns (`Qᵀ Q = I`).
 */
export function OrthogonalMatrix(
  input: number | ComplexOrRealMatrixInput,
  seed?: number
): number[][] {
  if (typeof input === 'number') {
    const n = requireNonNegInt('OrthogonalMatrix', 'n', input);
    const seedVal =
      seed === undefined
        ? 0x17050a74 ^ (n * 193)
        : assertFiniteInt('OrthogonalMatrix', 'seed', seed);
    assertMatrixElements('OrthogonalMatrix', n, n);
    if (n === 0) return [];
    if (n === 1) return [[1]];

    const rng = mulberry32(seedVal);
    const samples = normalSamples(rng, n * n);
    const G = zeros2D(n, n);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) G[i][j] = samples[i * n + j];
    }
    const { Q, R } = qr(DenseMatrix.fromArray(G));
    const Qa = Q.toArray();
    const Ra = R.toArray();
    for (let j = 0; j < n; j++) {
      const sign = Ra[j][j] < 0 ? -1 : 1;
      for (let i = 0; i < n; i++) Qa[i][j] *= sign;
    }
    return Qa;
  }

  const parsed = parseMatrix('OrthogonalMatrix', input);
  if (parsed.isComplex) {
    throw new TypeError('OrthogonalMatrix: expected a real matrix');
  }
  if (!isAllFiniteMatrix(parsed)) {
    throw new RangeError('OrthogonalMatrix: matrix must contain only finite entries');
  }
  const { rows, cols, re } = parsed;
  if (rows === 0 && cols === 0) return [];
  if (rows < cols || cols === 0) {
    throw new RangeError(
      `OrthogonalMatrix: matrix must have rows >= cols > 0, got ${rows}×${cols}`
    );
  }

  if (rows === cols) {
    // Polar orthogonal factor Q = U * V^T via full SVD (nearest orthogonal matrix in Frobenius norm).
    const { U, V } = svd(re, { fullMatrices: true });
    const out = zeros2D(rows, cols);
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        let sum = 0;
        for (let k = 0; k < cols; k++) {
          sum += U[i][k] * V[j][k];
        }
        out[i][j] = sum;
      }
    }
    return out;
  }

  // Tall rectangular matrix (rows > cols): reduced QR gives orthonormal columns.
  const { Q } = qr(DenseMatrix.fromArray(re));
  return Q.toArray().map((row) => row.slice(0, cols));
}

/** Shared assembler for block lower- and block upper-triangular matrices. */
function buildBlockTriangular(
  fn: string,
  blocks: unknown,
  mode: 'lower' | 'upper'
): number[][] | Complex[][] {
  if (!Array.isArray(blocks)) {
    throw new TypeError(
      `${fn}: blocks must be a 2-D array of block matrices, got ${typeNameOf(blocks)}`
    );
  }
  const k = blocks.length;
  if (k === 0) return [];

  // Parse each block row (supporting both ragged Wolfram layout and full k × k block grid).
  const parsedGrid: Array<Array<ParsedMatrix | null>> = Array.from({ length: k }, () =>
    new Array<ParsedMatrix | null>(k).fill(null)
  );
  let hasComplex = false;

  for (let i = 0; i < k; i++) {
    const blockRow = blocks[i];
    if (!Array.isArray(blockRow)) {
      throw new TypeError(`${fn}: block row ${i} must be an Array, got ${typeNameOf(blockRow)}`);
    }
    const expectedRagged = mode === 'lower' ? i + 1 : k - i;
    if (blockRow.length !== expectedRagged && blockRow.length !== k) {
      throw new RangeError(
        `${fn}: block row ${i} must have length ${expectedRagged} (ragged) or ${k} (full grid), got ${blockRow.length}`
      );
    }
    const isFullGrid = blockRow.length === k && expectedRagged !== k;
    for (let pos = 0; pos < blockRow.length; pos++) {
      const colBlock = isFullGrid ? pos : mode === 'lower' ? pos : i + pos;
      const inTriangle = mode === 'lower' ? colBlock <= i : colBlock >= i;
      if (!inTriangle) continue;
      const parsed = parseMatrix(fn, blockRow[pos]);
      if (!isAllFiniteMatrix(parsed)) {
        throw new RangeError(`${fn}: block (${i}, ${colBlock}) must contain only finite entries`);
      }
      if (parsed.isComplex) hasComplex = true;
      parsedGrid[i][colBlock] = parsed;
    }
  }

  // Determine block row heights and column widths from diagonal blocks and verify consistency.
  const rowHeights = new Array<number>(k);
  const colWidths = new Array<number>(k);
  for (let i = 0; i < k; i++) {
    const diag = parsedGrid[i][i];
    if (!diag) {
      throw new RangeError(`${fn}: missing diagonal block (${i}, ${i})`);
    }
    rowHeights[i] = diag.rows;
    colWidths[i] = diag.cols;
  }

  for (let i = 0; i < k; i++) {
    for (let j = 0; j < k; j++) {
      const blk = parsedGrid[i][j];
      if (!blk) continue;
      if (blk.rows !== rowHeights[i] || blk.cols !== colWidths[j]) {
        throw new RangeError(
          `${fn}: block (${i}, ${j}) has shape ${blk.rows}×${blk.cols}, expected ${rowHeights[i]}×${colWidths[j]}`
        );
      }
    }
  }

  let totalRows = 0;
  let totalCols = 0;
  const rowOffsets = new Array<number>(k);
  const colOffsets = new Array<number>(k);
  for (let i = 0; i < k; i++) {
    rowOffsets[i] = totalRows;
    colOffsets[i] = totalCols;
    totalRows += rowHeights[i];
    totalCols += colWidths[i];
  }

  assertMatrixElements(fn, totalRows, totalCols);
  if (totalRows === 0 || totalCols === 0) return zeros2D(totalRows, totalCols);

  if (!hasComplex) {
    const out = zeros2D(totalRows, totalCols);
    for (let i = 0; i < k; i++) {
      for (let j = 0; j < k; j++) {
        const blk = parsedGrid[i][j];
        if (!blk) continue;
        const r0 = rowOffsets[i];
        const c0 = colOffsets[j];
        for (let r = 0; r < blk.rows; r++) {
          for (let c = 0; c < blk.cols; c++) {
            out[r0 + r][c0 + c] = blk.re[r][c];
          }
        }
      }
    }
    return out;
  }

  const out: Complex[][] = Array.from({ length: totalRows }, () =>
    Array.from({ length: totalCols }, () => new Complex(0, 0))
  );
  for (let i = 0; i < k; i++) {
    for (let j = 0; j < k; j++) {
      const blk = parsedGrid[i][j];
      if (!blk) continue;
      const r0 = rowOffsets[i];
      const c0 = colOffsets[j];
      for (let r = 0; r < blk.rows; r++) {
        for (let c = 0; c < blk.cols; c++) {
          const iv = blk.im ? blk.im[r][c] : 0;
          out[r0 + r][c0 + c] = new Complex(blk.re[r][c], iv);
        }
      }
    }
  }
  return out;
}

/**
 * Assemble a block lower-triangular matrix from block rows, matching Wolfram
 * `BlockLowerTriangularMatrix[blocks]`.
 *
 * Accepts either Wolfram's ragged lower-triangular layout `[[A₁₁], [A₂₁, A₂₂], …]`
 * or a full `k × k` block grid (ignoring blocks strictly above the block diagonal).
 *
 * @param blocks - Block rows defining the lower-triangular block structure.
 * @returns The assembled block lower-triangular matrix (`number[][]` or `Complex[][]`).
 */
export function BlockLowerTriangularMatrix(
  blocks: ReadonlyArray<ReadonlyArray<ComplexOrRealMatrixInput>>
): number[][] | Complex[][] {
  return buildBlockTriangular('BlockLowerTriangularMatrix', blocks, 'lower');
}

/**
 * Assemble a block upper-triangular matrix from block rows, matching Wolfram
 * `BlockUpperTriangularMatrix[blocks]`.
 *
 * Accepts either Wolfram's ragged upper-triangular layout `[[A₁₁, A₁₂, …], [A₂₂, …], …]`
 * or a full `k × k` block grid (ignoring blocks strictly below the block diagonal).
 *
 * @param blocks - Block rows defining the upper-triangular block structure.
 * @returns The assembled block upper-triangular matrix (`number[][]` or `Complex[][]`).
 */
export function BlockUpperTriangularMatrix(
  blocks: ReadonlyArray<ReadonlyArray<ComplexOrRealMatrixInput>>
): number[][] | Complex[][] {
  return buildBlockTriangular('BlockUpperTriangularMatrix', blocks, 'upper');
}
