/**
 * Unitary matrix predicate (`UnitaryMatrixQ`) and constructor/polar factor
 * (`UnitaryMatrix`), supporting real orthogonal and complex unitary matrices.
 *
 * @module @danielsimonjr/mathts-core/types/unit/unitary
 */

import { Complex, isComplex } from '../complex/complex.js';
import { isMatrix } from '../../type-guards/is.js';
import { createSeededRng } from '../../numeric/rng.js';

/** Scalar element accepted in unitary matrix inputs. */
export type ComplexOrReal = number | Complex;

/** Matrix input accepted by {@link UnitaryMatrixQ} and {@link UnitaryMatrix}. */
export type UnitaryMatrixInput =
  readonly (readonly ComplexOrReal[])[] | { readonly isMatrix: true; toArray(): unknown[] };

/** Options accepted by {@link UnitaryMatrix}. */
export interface UnitaryMatrixOptions {
  /** Deterministic PRNG seed when generating an $n \times n$ Haar-random unitary matrix. */
  readonly seed?: number;
  /** When `true` with an integer dimension `n`, generate a real orthogonal matrix (`number[][]`). */
  readonly real?: boolean;
  /** Convergence tolerance for polar-factor unitary projection (default `1e-13`). */
  readonly tol?: number;
  /** Maximum iterations for polar-factor iteration (default `100`). */
  readonly maxIterations?: number;
}

interface CVal {
  re: number;
  im: number;
}

function cAdd(a: CVal, b: CVal): CVal {
  return { re: a.re + b.re, im: a.im + b.im };
}
function cSub(a: CVal, b: CVal): CVal {
  return { re: a.re - b.re, im: a.im - b.im };
}
function cMul(a: CVal, b: CVal): CVal {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}
function cConj(a: CVal): CVal {
  return { re: a.re, im: -a.im };
}
function cAbs2(a: CVal): number {
  return a.re * a.re + a.im * a.im;
}
function cAbs(a: CVal): number {
  return Math.hypot(a.re, a.im);
}
function cDiv(a: CVal, b: CVal): CVal {
  const denom = b.re * b.re + b.im * b.im;
  if (denom === 0) {
    throw new RangeError('UnitaryMatrix: singular matrix encountered');
  }
  return {
    re: (a.re * b.re + a.im * b.im) / denom,
    im: (a.im * b.re - a.re * b.im) / denom,
  };
}

function isMatrixLike(x: unknown): x is { toArray(): unknown[] } {
  return (
    isMatrix(x) ||
    (typeof x === 'object' &&
      x !== null &&
      'isMatrix' in x &&
      x.isMatrix === true &&
      'toArray' in x &&
      typeof x.toArray === 'function')
  );
}

function extractMatrix(
  input: unknown,
  caller: string
): { rows: number; cols: number; data: CVal[][]; isReal: boolean; hasNonFinite: boolean } {
  const raw = isMatrixLike(input) ? input.toArray() : input;
  if (!Array.isArray(raw)) {
    throw new TypeError(`${caller}: expected a 2-D array or Matrix`);
  }
  if (raw.length === 0) {
    return { rows: 0, cols: 0, data: [], isReal: true, hasNonFinite: false };
  }
  if (!Array.isArray(raw[0])) {
    throw new TypeError(`${caller}: expected a 2-D matrix (array of rows)`);
  }
  const rows = raw.length;
  const cols = raw[0].length;
  const data: CVal[][] = [];
  let isReal = true;
  let hasNonFinite = false;

  for (let i = 0; i < rows; i++) {
    const row = raw[i];
    if (!Array.isArray(row) || row.length !== cols) {
      throw new TypeError(`${caller}: matrix rows must all have equal length`);
    }
    const cRow: CVal[] = [];
    for (let j = 0; j < cols; j++) {
      const entry = row[j];
      if (typeof entry === 'number') {
        if (!Number.isFinite(entry)) hasNonFinite = true;
        cRow.push({ re: entry, im: 0 });
      } else if (isComplex(entry)) {
        const re = entry.re;
        const im = entry.im;
        if (!Number.isFinite(re) || !Number.isFinite(im)) hasNonFinite = true;
        if (im !== 0) isReal = false;
        cRow.push({ re, im });
      } else {
        throw new TypeError(`${caller}: matrix entries must be numbers or Complex values`);
      }
    }
    data.push(cRow);
  }
  return { rows, cols, data, isReal, hasNonFinite };
}

/**
 * Test whether a matrix $A$ is unitary ($A^\dagger A = I$ within tolerance,
 * Wolfram `UnitaryMatrixQ`). Works on real matrices (testing orthogonality
 * $A^T A = I$) and complex matrices ($A^\dagger A = I$).
 *
 * @param matrix - 2-D array of numbers/Complex values or `IMatrix`
 * @param tolOrOptions - Maximum elementwise deviation from the identity matrix (default `1e-10`),
 *   or `{ tolerance, normalized }`. With `normalized: false` (Wolfram `Normalized -> False`) the
 *   columns must be orthogonal, but can have any length (#1704)
 * @returns `true` if `matrix` is non-empty, square, finite, and unitary within `tol`
 * @throws TypeError if `matrix` is not a valid 2-D matrix or `tol` is not a number
 * @throws RangeError if `tol < 0` or `tol` is NaN
 */
export function UnitaryMatrixQ(
  matrix: UnitaryMatrixInput,
  tolOrOptions: number | { readonly tolerance?: number; readonly normalized?: boolean } = 1e-10
): boolean {
  const { tolerance: tol = 1e-10, normalized = true } =
    typeof tolOrOptions === 'object' && tolOrOptions !== null
      ? tolOrOptions
      : { tolerance: tolOrOptions };
  if (typeof normalized !== 'boolean') {
    throw new TypeError('UnitaryMatrixQ: normalized must be a boolean');
  }
  if (typeof tol !== 'number') {
    throw new TypeError('UnitaryMatrixQ: tol must be a number');
  }
  if (Number.isNaN(tol) || tol < 0) {
    throw new RangeError('UnitaryMatrixQ: tol must be non-negative');
  }
  const { rows, cols, data, hasNonFinite } = extractMatrix(matrix, 'UnitaryMatrixQ');
  if (rows === 0 || cols === 0 || rows !== cols || hasNonFinite) {
    return false;
  }
  const n = rows;
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      let sumRe = 0;
      let sumIm = 0;
      for (let k = 0; k < n; k++) {
        // (A^H A)_{ij} = sum_k conj(A_{ki}) * A_{kj}
        const a = data[k]![i]!;
        const b = data[k]![j]!;
        sumRe += a.re * b.re + a.im * b.im;
        sumIm += a.re * b.im - a.im * b.re;
      }
      if (i === j && !normalized) continue;
      const targetRe = i === j ? 1 : 0;
      if (Math.hypot(sumRe - targetRe, sumIm) > tol) {
        return false;
      }
    }
  }
  return true;
}

/** Invert an $n \times n$ complex matrix via Gauss-Jordan with partial pivoting. */
function invertComplexMatrix(a: readonly (readonly CVal[])[]): CVal[][] {
  const n = a.length;
  const aug: CVal[][] = Array.from({ length: n }, (_, i) => [
    ...a[i]!.map((z) => ({ re: z.re, im: z.im })),
    ...Array.from({ length: n }, (_, j) => ({ re: i === j ? 1 : 0, im: 0 })),
  ]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let pivotMag = cAbs(aug[col]![col]!);
    for (let r = col + 1; r < n; r++) {
      const mag = cAbs(aug[r]![col]!);
      if (mag > pivotMag) {
        pivotMag = mag;
        pivotRow = r;
      }
    }
    if (pivotMag < 1e-15) {
      throw new RangeError('UnitaryMatrix: input matrix is singular or nearly singular');
    }
    if (pivotRow !== col) {
      const tmp = aug[col]!;
      aug[col] = aug[pivotRow]!;
      aug[pivotRow] = tmp;
    }
    const pv = aug[col]![col]!;
    for (let c = col; c < 2 * n; c++) {
      aug[col]![c] = cDiv(aug[col]![c]!, pv);
    }
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = aug[r]![col]!;
      if (factor.re === 0 && factor.im === 0) continue;
      for (let c = col; c < 2 * n; c++) {
        aug[r]![c] = cSub(aug[r]![c]!, cMul(factor, aug[col]![c]!));
      }
    }
  }

  return aug.map((row) => row.slice(n));
}

function matrixNorm1AndInf(a: readonly (readonly CVal[])[]): { norm1: number; normInf: number } {
  const n = a.length;
  let normInf = 0;
  const colSums = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let rowSum = 0;
    for (let j = 0; j < n; j++) {
      const m = cAbs(a[i]![j]!);
      rowSum += m;
      colSums[j]! += m;
    }
    if (rowSum > normInf) normInf = rowSum;
  }
  let norm1 = 0;
  for (let j = 0; j < n; j++) {
    if (colSums[j]! > norm1) norm1 = colSums[j]!;
  }
  return { norm1, normInf };
}

/** Generate an $n \times n$ Haar-distributed unitary (or orthogonal) matrix via Mezzadri QR. */
function generateHaarUnitary(n: number, seed: number, realOnly: boolean): CVal[][] {
  const rng = createSeededRng(seed);
  const invSqrt2 = Math.SQRT1_2;
  const z: CVal[][] = Array.from({ length: n }, () =>
    Array.from({ length: n }, () => {
      if (realOnly) {
        return { re: rng.normal(), im: 0 };
      }
      return { re: rng.normal() * invSqrt2, im: rng.normal() * invSqrt2 };
    })
  );

  // Two-pass Modified Gram-Schmidt QR (accurate to machine epsilon)
  const q: CVal[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => ({ re: z[i]![j]!.re, im: z[i]![j]!.im }))
  );
  const diagR: CVal[] = Array.from({ length: n }, () => ({ re: 1, im: 0 }));

  for (let j = 0; j < n; j++) {
    // Re-orthogonalize twice against previous columns
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < j; i++) {
        let dotRe = 0;
        let dotIm = 0;
        for (let r = 0; r < n; r++) {
          const qi = q[r]![i]!;
          const qj = q[r]![j]!;
          dotRe += qi.re * qj.re + qi.im * qj.im;
          dotIm += qi.re * qj.im - qi.im * qj.re;
        }
        const dot: CVal = { re: dotRe, im: dotIm };
        for (let r = 0; r < n; r++) {
          q[r]![j] = cSub(q[r]![j]!, cMul(dot, q[r]![i]!));
        }
      }
    }
    let normSq = 0;
    for (let r = 0; r < n; r++) {
      normSq += cAbs2(q[r]![j]!);
    }
    const norm = Math.sqrt(normSq);
    if (norm === 0) {
      throw new RangeError('UnitaryMatrix: degenerate random sample');
    }
    for (let r = 0; r < n; r++) {
      q[r]![j] = { re: q[r]![j]!.re / norm, im: q[r]![j]!.im / norm };
    }
    // Compute R_{jj} = q_j^H * z_j for Mezzadri phase normalization
    let rjjRe = 0;
    let rjjIm = 0;
    for (let r = 0; r < n; r++) {
      const qj = q[r]![j]!;
      const zj = z[r]![j]!;
      rjjRe += qj.re * zj.re + qj.im * zj.im;
      rjjIm += qj.re * zj.im - qj.im * zj.re;
    }
    const rAbs = Math.hypot(rjjRe, rjjIm);
    diagR[j] = rAbs > 0 ? { re: rjjRe / rAbs, im: rjjIm / rAbs } : { re: 1, im: 0 };
  }

  // Apply Mezzadri diagonal phase Lambda = diag(R_jj / |R_jj|)
  for (let j = 0; j < n; j++) {
    const phase = diagR[j]!;
    for (let r = 0; r < n; r++) {
      q[r]![j] = cMul(q[r]![j]!, phase);
    }
  }
  return q;
}

/** Compute the polar unitary factor $U$ of an invertible square matrix $A = U P$. */
function polarUnitaryFactor(
  data: readonly (readonly CVal[])[],
  tol: number,
  maxIterations: number
): CVal[][] {
  const n = data.length;
  let u: CVal[][] = data.map((row) => row.map((z) => ({ re: z.re, im: z.im })));

  for (let iter = 0; iter < maxIterations; iter++) {
    const uInv = invertComplexMatrix(u);
    const { norm1: n1, normInf: nInf } = matrixNorm1AndInf(u);
    const { norm1: inv1, normInf: invInf } = matrixNorm1AndInf(uInv);
    const gamma = Math.pow((inv1 * invInf) / (n1 * nInf), 0.25);

    const next: CVal[][] = Array.from({ length: n }, () =>
      Array.from({ length: n }, () => ({ re: 0, im: 0 }))
    );
    let maxDiff = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        // (U^H)^{-1} = (U^{-1})^H -> entry (i,j) is conj(uInv[j][i])
        const invH = cConj(uInv[j]![i]!);
        const val = cAdd(
          { re: 0.5 * gamma * u[i]![j]!.re, im: 0.5 * gamma * u[i]![j]!.im },
          { re: (0.5 / gamma) * invH.re, im: (0.5 / gamma) * invH.im }
        );
        const diff = cAbs(cSub(val, u[i]![j]!));
        if (diff > maxDiff) maxDiff = diff;
        next[i]![j] = val;
      }
    }
    u = next;
    if (maxDiff <= tol) break;
  }
  return u;
}

/**
 * Construct or project a unitary matrix (Wolfram `UnitaryMatrix`):
 * - `UnitaryMatrix(n, { seed?, real? })` generates an $n \times n$ Haar-distributed
 *   unitary matrix (`Complex[][]`, or real orthogonal `number[][]` when `real: true`)
 *   via Mezzadri's QR algorithm.
 * - `UnitaryMatrix(matrix, { tol?, maxIterations? })` computes the unique closest
 *   unitary matrix in Frobenius norm (the unitary polar factor $U$ of $A = U P$).
 *
 * @param nOrMatrix - Matrix size $n \ge 1$ or invertible square matrix
 * @param options - Generation or convergence options
 * @returns Unitary matrix (`Complex[][]` or `number[][]`)
 * @throws TypeError on invalid input type
 * @throws RangeError if `n < 1`, non-integer, non-square, singular, or non-finite
 */
export function UnitaryMatrix(
  n: number,
  options: UnitaryMatrixOptions & { readonly real: true }
): number[][];
export function UnitaryMatrix(n: number, options?: UnitaryMatrixOptions): Complex[][];
export function UnitaryMatrix(
  matrix: UnitaryMatrixInput,
  options?: UnitaryMatrixOptions
): Complex[][] | number[][];
export function UnitaryMatrix(
  nOrMatrix: number | UnitaryMatrixInput,
  options?: UnitaryMatrixOptions
): Complex[][] | number[][] {
  if (typeof nOrMatrix === 'number') {
    if (!Number.isInteger(nOrMatrix) || nOrMatrix < 1) {
      throw new RangeError('UnitaryMatrix: dimension n must be a positive integer');
    }
    const seed = options?.seed ?? 0x9e3779b9;
    const realOnly = options?.real === true;
    const u = generateHaarUnitary(nOrMatrix, seed, realOnly);
    if (realOnly) {
      return u.map((row) => row.map((z) => z.re));
    }
    return u.map((row) => row.map((z) => new Complex(z.re, z.im)));
  }

  const { rows, cols, data, isReal, hasNonFinite } = extractMatrix(nOrMatrix, 'UnitaryMatrix');
  if (rows === 0 || cols === 0 || rows !== cols) {
    throw new RangeError('UnitaryMatrix: input matrix must be non-empty and square');
  }
  if (hasNonFinite) {
    throw new RangeError('UnitaryMatrix: input matrix must contain only finite entries');
  }
  const tol = options?.tol ?? 1e-13;
  const maxIterations = options?.maxIterations ?? 100;
  const u = polarUnitaryFactor(data, tol, maxIterations);
  if (isReal) {
    return u.map((row) => row.map((z) => z.re));
  }
  return u.map((row) => row.map((z) => new Complex(z.re, z.im)));
}
