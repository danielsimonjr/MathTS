/**
 * Hyperbolic functions and the tangent of a matrix (#1704): SciPy `coshm`, `sinhm`, `tanhm` and
 * `tanm`.
 *
 * Each function has real Taylor coefficients, so the real form `[[X, -Y], [Y, X]]` of a complex
 * matrix `X + iY` maps to the real form of the result. One real algorithm serves both cases.
 *
 * @packageDocumentation
 */

import { Complex, NumericError } from '@danielsimonjr/mathts-core';
import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { gaussJordanSolve, matScale } from '../common.js';
import { parseMatrix, type ComplexOrRealMatrixInput } from '../special-matrices/matrix-input.js';
import { matrixExpm } from './expm.js';

/** A matrix function applied through the real form of a complex matrix. */
function throughRealForm(
  fn: string,
  input: ComplexOrRealMatrixInput,
  f: (A: number[][]) => number[][]
): number[][] | Complex[][] {
  const { rows: n, cols, re, im } = parseMatrix(fn, input);
  if (n !== cols) throw notSquareError(`${fn}: matrix must be square (got ${n}×${cols})`);
  for (const part of im === null ? [re] : [re, im]) {
    for (const row of part) {
      for (const x of row) {
        if (!Number.isFinite(x)) throw new RangeError(`${fn}: matrix entries must be finite`);
      }
    }
  }
  if (n === 0) return [];
  if (im === null) return f(re);
  const F = f([
    ...re.map((row, i) => [...row, ...im[i].map((y) => -y)]),
    ...im.map((row, i) => [...row, ...re[i]]),
  ]);
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => new Complex(F[i][j], F[n + i][j]))
  );
}

/** `(e^A + sign · e^-A) / 2` */
function exponentialMean(A: number[][], sign: 1 | -1): number[][] {
  const up = matrixExpm(A).toArray();
  const down = matrixExpm(matScale(A, -1)).toArray();
  return up.map((row, i) => row.map((x, j) => (x + sign * down[i][j]) / 2));
}

function solveOrThrow(fn: string, A: number[][], B: number[][]): number[][] {
  const X = gaussJordanSolve(A, B);
  if (X === null || X.some((row) => row.some((x) => !Number.isFinite(x)))) {
    throw new NumericError({
      reason: 'singular',
      fn,
      message: `${fn}: the denominator matrix is singular, or its entries overflow`,
    });
  }
  return X;
}

/**
 * Hyperbolic cosine of a square matrix (SciPy `coshm`): `(e^A + e^-A) / 2`.
 *
 * @param A - A square matrix, real or complex.
 * @returns The matrix `cosh(A)`, with `Complex` entries for a complex matrix.
 * @throws RangeError when the matrix is not square or an entry is not finite.
 * @example
 * coshm([[0, 0], [0, 0]]) // [[1, 0], [0, 1]]
 */
export function coshm(A: readonly (readonly number[])[]): number[][];
export function coshm(A: ComplexOrRealMatrixInput): number[][] | Complex[][];
export function coshm(A: ComplexOrRealMatrixInput): number[][] | Complex[][] {
  return throughRealForm('coshm', A, (M) => exponentialMean(M, 1));
}

/**
 * Hyperbolic sine of a square matrix (SciPy `sinhm`): `(e^A - e^-A) / 2`.
 *
 * @param A - A square matrix, real or complex.
 * @returns The matrix `sinh(A)`, with `Complex` entries for a complex matrix.
 * @throws RangeError when the matrix is not square or an entry is not finite.
 */
export function sinhm(A: readonly (readonly number[])[]): number[][];
export function sinhm(A: ComplexOrRealMatrixInput): number[][] | Complex[][];
export function sinhm(A: ComplexOrRealMatrixInput): number[][] | Complex[][] {
  return throughRealForm('sinhm', A, (M) => exponentialMean(M, -1));
}

/**
 * Hyperbolic tangent of a square matrix (SciPy `tanhm`): `cosh(A)⁻¹ sinh(A)`.
 *
 * @param A - A square matrix, real or complex.
 * @returns The matrix `tanh(A)`, with `Complex` entries for a complex matrix.
 * @throws RangeError when the matrix is not square or an entry is not finite.
 * @throws NumericError when `cosh(A)` is singular or overflows.
 */
export function tanhm(A: readonly (readonly number[])[]): number[][];
export function tanhm(A: ComplexOrRealMatrixInput): number[][] | Complex[][];
export function tanhm(A: ComplexOrRealMatrixInput): number[][] | Complex[][] {
  return throughRealForm('tanhm', A, (M) =>
    solveOrThrow('tanhm', exponentialMean(M, 1), exponentialMean(M, -1))
  );
}

/**
 * Tangent of a square matrix (SciPy `tanm`): `cos(A)⁻¹ sin(A)`, where `e^(iA) = cos(A) + i sin(A)`.
 *
 * @param A - A square matrix, real or complex.
 * @returns The matrix `tan(A)`, with `Complex` entries for a complex matrix.
 * @throws RangeError when the matrix is not square or an entry is not finite.
 * @throws NumericError when `cos(A)` is singular.
 */
export function tanm(A: readonly (readonly number[])[]): number[][];
export function tanm(A: ComplexOrRealMatrixInput): number[][] | Complex[][];
export function tanm(A: ComplexOrRealMatrixInput): number[][] | Complex[][] {
  return throughRealForm('tanm', A, (M) => {
    const n = M.length;
    const zeros = new Array<number>(n).fill(0);
    // The real form of iA is [[0, -A], [A, 0]]; its exponential is [[cos, -sin], [sin, cos]].
    const X = matrixExpm([
      ...M.map((row) => [...zeros, ...row.map((x) => -x)]),
      ...M.map((row) => [...row, ...zeros]),
    ]).toArray();
    return solveOrThrow(
      'tanm',
      X.slice(0, n).map((row) => row.slice(0, n)),
      X.slice(n).map((row) => row.slice(0, n))
    );
  });
}
