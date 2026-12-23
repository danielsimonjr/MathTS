/**
 * The Fréchet derivative and the condition number of the matrix exponential (#1704): SciPy
 * `expm_frechet` and `expm_cond`.
 *
 * @packageDocumentation
 */

import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { decompositionInputToNestedArray } from '../as-packed.js';
import {
  gaussJordanSolve,
  matAdd,
  matMul,
  matScale,
  matSub,
  normInf,
  transpose,
} from '../common.js';
import type { LinalgMatrixInput } from '../decompositions-1703/cholesky-ext.js';
import { accurateSvd } from '../svd/svd-accurate.js';
import { matrixExpm } from './expm.js';

/** Result of {@link expmFrechet}. */
export interface ExpmFrechetResult {
  /** The matrix exponential of `A`. */
  expm: number[][];
  /** The Fréchet derivative of the exponential at `A` in the direction `E`. */
  frechet: number[][];
}

/** Options of {@link expmFrechet}. */
export interface ExpmFrechetOptions {
  /**
   * `'SPS'` (the default) for scaling, Padé approximation and squaring; `'blockEnlarge'` for the
   * exponential of `[[A, E], [0, A]]`, which is slower.
   */
  method?: 'SPS' | 'blockEnlarge';
}

/** Coefficients of the diagonal Padé approximants of the exponential, by degree. */
const PADE: Readonly<Record<number, readonly number[]>> = {
  3: [120, 60, 12, 1],
  5: [30240, 15120, 3360, 420, 30, 1],
  7: [17297280, 8648640, 1995840, 277200, 25200, 1512, 56, 1],
  9: [17643225600, 8821612800, 2075673600, 302702400, 30270240, 2162160, 110880, 3960, 90, 1],
  13: [
    64764752532480000, 32382376266240000, 7771770303897600, 1187353796428800, 129060195264000,
    10559470521600, 670442572800, 33522128640, 1323241920, 40840800, 960960, 16380, 182, 1,
  ],
};

/**
 * Largest 1-norm for which the approximant of each degree has a backward error below `2^-53`, for
 * the function and its derivative (Al-Mohy and Higham, 2009, table 6.1).
 */
const NORM_LIMITS: readonly (readonly [number, number])[] = [
  [3, 1.08e-2],
  [5, 2e-1],
  [7, 7.83e-1],
  [9, 1.78],
];
const NORM_LIMIT_13 = 4.74;

function squareFinite(fn: string, A: LinalgMatrixInput): number[][] {
  const rows = decompositionInputToNestedArray(A);
  for (const row of rows) {
    if (row.length !== rows.length) {
      throw notSquareError(`${fn}: matrix must be square (got ${rows.length}×${row.length})`);
    }
    for (const x of row) {
      if (!Number.isFinite(x)) throw new RangeError(`${fn}: matrix entries must be finite`);
    }
  }
  return rows;
}

/** `s = sum of c_k M_k`, plus `c0` on the diagonal. */
function combine(terms: readonly (readonly [number, number[][]])[], c0: number): number[][] {
  const n = terms[0][1].length;
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) =>
      terms.reduce((s, [c, M]) => s + c * M[i][j], i === j ? c0 : 0)
    )
  );
}

/** Al-Mohy and Higham's algorithm 6.4: scaling, Padé approximation and squaring for both. */
function scalingPadeSquaring(
  AInput: number[][],
  EInput: number[][]
): { R: number[][]; L: number[][] } {
  let A = AInput;
  let E = EInput;
  const norm1 = normInf(transpose(A));
  const degree = NORM_LIMITS.find(([, limit]) => norm1 <= limit)?.[0] ?? 13;
  const squarings = degree === 13 ? Math.max(0, Math.ceil(Math.log2(norm1 / NORM_LIMIT_13))) : 0;
  if (squarings > 0) {
    A = matScale(A, 2 ** -squarings);
    E = matScale(E, 2 ** -squarings);
  }
  const b = PADE[degree];
  // Even powers of A, and their derivatives in the direction E.
  const powers = [matMul(A, A)];
  const slopes = [matAdd(matMul(A, E), matMul(E, A))];
  const count = degree === 13 ? 3 : (degree - 1) / 2;
  for (let k = 1; k < count; k++) {
    slopes.push(matAdd(matMul(powers[0], slopes[k - 1]), matMul(slopes[0], powers[k - 1])));
    powers.push(matMul(powers[0], powers[k - 1]));
  }
  let W: number[][];
  let V: number[][];
  let Lw: number[][];
  let Lv: number[][];
  const pick = (from: number, M: number[][][]): [number, number[][]][] =>
    M.map((m, k) => [b[from + 2 * k], m]);
  if (degree === 13) {
    const W1 = combine(pick(9, powers), 0);
    const Z1 = combine(pick(8, powers), 0);
    W = matAdd(matMul(powers[2], W1), combine(pick(3, powers), b[1]));
    V = matAdd(matMul(powers[2], Z1), combine(pick(2, powers), b[0]));
    Lw = matAdd(
      matAdd(matMul(powers[2], combine(pick(9, slopes), 0)), matMul(slopes[2], W1)),
      combine(pick(3, slopes), 0)
    );
    Lv = matAdd(
      matAdd(matMul(powers[2], combine(pick(8, slopes), 0)), matMul(slopes[2], Z1)),
      combine(pick(2, slopes), 0)
    );
  } else {
    W = combine(pick(3, powers), b[1]);
    V = combine(pick(2, powers), b[0]);
    Lw = combine(pick(3, slopes), 0);
    Lv = combine(pick(2, slopes), 0);
  }
  const U = matMul(A, W);
  const Lu = matAdd(matMul(A, Lw), matMul(E, W));
  // The denominator V - U is well conditioned below the norm limits.
  const denominator = matSub(V, U);
  let R = gaussJordanSolve(denominator, matAdd(U, V)) as number[][];
  let L = gaussJordanSolve(
    denominator,
    matAdd(matAdd(Lu, Lv), matMul(matSub(Lu, Lv), R))
  ) as number[][];
  for (let k = 0; k < squarings; k++) {
    L = matAdd(matMul(R, L), matMul(L, R));
    R = matMul(R, R);
  }
  return { R, L };
}

/**
 * The Fréchet derivative of the matrix exponential (SciPy `expm_frechet`): the matrix `L` that is
 * linear in `E`, with `expm(A + E) = expm(A) + L + o(‖E‖)`.
 *
 * @param A - A real `n × n` matrix.
 * @param E - The direction, a real `n × n` matrix.
 * @param options - `{ method }`.
 * @returns `{ expm, frechet }`.
 * @throws RangeError when a matrix is not square, the orders differ, or an entry is not finite.
 * @example
 * expmFrechet([[0]], [[1]]) // { expm: [[1]], frechet: [[1]] }
 */
export function expmFrechet(
  A: LinalgMatrixInput,
  E: LinalgMatrixInput,
  options: ExpmFrechetOptions = {}
): ExpmFrechetResult {
  const fn = 'expmFrechet';
  const { method = 'SPS' } = options;
  if (method !== 'SPS' && method !== 'blockEnlarge') {
    throw new RangeError(`${fn}: method must be 'SPS' or 'blockEnlarge', got ${String(method)}`);
  }
  const a = squareFinite(fn, A);
  const e = squareFinite(fn, E);
  const n = a.length;
  if (e.length !== n) {
    throw new RangeError(`${fn}: A (order ${n}) and E (order ${e.length}) must have one shape`);
  }
  if (n === 0) return { expm: [], frechet: [] };
  if (method === 'SPS') {
    const { R, L } = scalingPadeSquaring(a, e);
    return { expm: R, frechet: L };
  }
  const zeros = new Array<number>(n).fill(0);
  const wide = [...a.map((row, i) => [...row, ...e[i]]), ...a.map((row) => [...zeros, ...row])];
  const X = matrixExpm(wide).toArray();
  return {
    expm: X.slice(0, n).map((row) => row.slice(0, n)),
    frechet: X.slice(0, n).map((row) => row.slice(n)),
  };
}

/**
 * The relative condition number of the matrix exponential in the Frobenius norm (SciPy
 * `expm_cond`): `‖K‖₂ ‖A‖_F / ‖expm(A)‖_F`, where `K` is the `n² × n²` matrix of the Fréchet
 * derivative. The cost grows as `n⁵` and more, so the function is for small matrices.
 *
 * @param A - A real `n × n` matrix.
 * @returns The condition number.
 * @throws RangeError when the matrix is not square or an entry is not finite.
 * @example
 * expmCond([[-0.3, 0.2, 0.6], [0.6, 0.3, -0.1], [-0.7, 1.2, 0.9]]) // 1.7787805864469866
 */
export function expmCond(A: LinalgMatrixInput): number {
  const a = squareFinite('expmCond', A);
  const n = a.length;
  if (n === 0) return 0;
  const columns: number[][] = [];
  let R: number[][] = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const E = a.map((row, r) => row.map((_, c) => (r === i && c === j ? 1 : 0)));
      const result = scalingPadeSquaring(a, E);
      R = result.R;
      columns.push(result.L.flat());
    }
  }
  const { S } = accurateSvd(columns);
  return (S[0] * Math.hypot(...a.flat())) / Math.hypot(...R.flat());
}
