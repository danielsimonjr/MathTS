/**
 * Linear least squares by column-pivoted Householder QR and a complete
 * orthogonal decomposition.
 *
 * Solves `min ||A x - b||_2` for any shape of `A`. When `A` has full column rank
 * the answer is the unique minimiser. When `A` is rank-deficient (or has fewer
 * rows than columns) the answer is the minimum-norm minimiser, as in NumPy's
 * `lstsq`. The factor Q is never formed.
 */

import { matrixSize } from '@danielsimonjr/mathts-core/internal';
import type { DenseMatrix } from '../../types/DenseMatrix.js';
import type { SparseMatrix } from '../../types/SparseMatrix.js';
import { readRightHandSide } from '../right-hand-side.js';
import { decompositionInputToNestedArray, type DecompositionMatrixInput } from '../as-packed.js';
import { applyReflector, columnPivotedQr, columnReflector } from '../qr/householder-kernels.js';
import { SQUARED } from '../common.js';
import {
  attachUnitScale,
  combineUnitScales,
  holdsUnits,
  reduceUnitSystem,
  unitMatrixRows,
  unitRhsColumns,
  type NumericOrUnitMatrix,
} from '../unit-linear-system.js';
import type { NumericOrUnit } from '../unit-scales.js';
import { svd } from './svd.js';

/** Machine epsilon for double precision (2^-52). */
const LSTSQ_EPS = 2.220446049250313e-16;

/**
 * Options for {@link lstsq}.
 */
export interface LstsqOptions {
  /**
   * Relative singular-value cutoff (NumPy `rcond`): singular values `<= rcond * max(S)`
   * are treated as zero. `null` or `undefined` uses `max(m, n) * eps`; `-1` uses `eps`.
   */
  rcond?: number | null;
  /** SciPy alias for {@link rcond}. */
  cond?: number | null;
  /**
   * When `true`, return a structured {@link LstsqResult} containing `{ x, residuals, rank, singularValues }`.
   * Default `false` returns only the solution `x` (backward-compatible default).
   */
  fullOutput?: boolean;
}

/**
 * Structured result returned by {@link lstsq} when `{ fullOutput: true }` is set
 * (and by `lstsqFull`).
 */
export interface LstsqResult<T extends number[] | number[][] = number[] | number[][]> {
  /** Least-squares minimum-norm solution `x`. */
  x: T;
  /**
   * Sum of squared residuals `‖A x_j - b_j‖₂²` per RHS column when `m > n` and
   * `rank === n`; empty array `[]` otherwise (matching NumPy `numpy.linalg.lstsq`).
   */
  residuals: number[];
  /** Effective numerical rank of `A` under the cutoff. */
  rank: number;
  /** Singular values of `A` in descending order. */
  singularValues: number[];
}

/** Result of {@link lstsq} with `{ fullOutput: true }` for a system with Unit entries. */
export interface UnitLstsqResult {
  /** Least-squares solution, each entry with its derived unit. */
  x: NumericOrUnit[] | NumericOrUnit[][];
  /** Sum of squared residuals per column, with the square of the unit of that column of `b`. */
  residuals: NumericOrUnit[];
  /** Effective numerical rank of `A`. */
  rank: number;
  /**
   * Singular values of `A`, with the unit of its entries. When the entries of `A` have different
   * dimensions, the numbers are the singular values of the reduced matrix.
   */
  singularValues: NumericOrUnit[];
}

/** {@link lstsq} with Unit entries: one reduced numeric solve per right-hand side column. */
function lstsqWithUnits(
  A: unknown,
  b: unknown,
  options: LstsqOptions | undefined
): NumericOrUnit[] | NumericOrUnit[][] | UnitLstsqResult {
  const rows = unitMatrixRows('lstsq', A);
  const { columns, isVector } = unitRhsColumns('lstsq', b);
  const solved = columns.map((col) => {
    const system = reduceUnitSystem('lstsq', rows, col, true);
    const res = lstsq(system.A, system.b, { ...options, fullOutput: true });
    // Plain QR (the default of lstsq) and the SVD of `fullOutput` agree only in full rank.
    const values =
      options?.fullOutput === true ? res.x : (lstsq(system.A, system.b, options) as number[]);
    return { system, res, x: values.map((v, j) => attachUnitScale(v, system.xScales[j]!)) };
  });
  const n = rows.length === 0 ? 0 : rows[0]!.length;
  const x = isVector
    ? solved[0]!.x
    : Array.from({ length: n }, (_, j) => solved.map((s) => s.x[j]!));
  if (options?.fullOutput !== true) return x;
  const { system, res } = solved[0]!;
  const entryScale = combineUnitScales(system.rowScales[0] ?? 1, system.xScales[0] ?? 1, 'divide');
  const sameScale = system.xScales.every((s) =>
    typeof s === 'number'
      ? s === system.xScales[0]
      : typeof system.xScales[0] !== 'number' && s.equals(system.xScales[0]!)
  );
  return {
    x,
    residuals: solved.flatMap((s) =>
      s.res.residuals.map((r) => {
        const row = s.system.rowScales[0] ?? 1;
        return attachUnitScale(r, combineUnitScales(row, row, 'multiply'));
      })
    ),
    rank: res.rank,
    singularValues: sameScale
      ? res.singularValues.map((v) => attachUnitScale(v, entryScale))
      : res.singularValues,
  };
}

/** Solve least-squares using SVD with an explicit singular-value cutoff (NumPy/SciPy `gelsd` semantics). */
function lstsqSvdCore(
  rows: readonly (readonly number[])[],
  bRows: readonly (readonly number[])[],
  m: number,
  n: number,
  k: number,
  rcond: number | null | undefined
): { out: number[][]; rank: number; sv: number[]; residuals: number[] } {
  const out = Array.from({ length: n }, () => new Array<number>(k).fill(0));
  if (m === 0 || n === 0) {
    return { out, rank: 0, sv: [], residuals: [] };
  }
  const { U, S, V } = svd(rows as number[][], { fullMatrices: false });
  const maxS = S.length > 0 ? S[0] : 0;
  let cutoff: number;
  if (rcond === null || rcond === undefined) {
    cutoff = LSTSQ_EPS * Math.max(m, n) * maxS;
  } else if (rcond < 0) {
    cutoff = LSTSQ_EPS * maxS;
  } else {
    cutoff = rcond * maxS;
  }

  let rank = 0;
  for (let i = 0; i < S.length; i++) {
    if (S[i] > cutoff) rank++;
  }

  // x = V * diag(1/s_i for s_i > cutoff) * U^T * b
  const minMN = S.length;
  for (let col = 0; col < k; col++) {
    const utb = new Float64Array(minMN);
    for (let l = 0; l < minMN; l++) {
      if (S[l] <= cutoff) continue;
      let dot = 0;
      for (let i = 0; i < m; i++) {
        dot += U[i][l] * bRows[i][col];
      }
      utb[l] = dot / S[l];
    }
    for (let j = 0; j < n; j++) {
      let acc = 0;
      for (let l = 0; l < minMN; l++) {
        if (S[l] <= cutoff) continue;
        acc += V[j][l] * utb[l];
      }
      out[j][col] = acc;
    }
  }

  const residuals: number[] = [];
  if (m > n && rank === n) {
    for (let col = 0; col < k; col++) {
      let rss = 0;
      for (let i = 0; i < m; i++) {
        let ax = 0;
        for (let j = 0; j < n; j++) ax += rows[i][j] * out[j][col];
        const diff = ax - bRows[i][col];
        rss += diff * diff;
      }
      residuals.push(rss);
    }
  }

  return { out, rank, sv: S, residuals };
}

/**
 * Least-squares solution of `A x ≈ b`.
 *
 * Uses column-pivoted Householder QR by default (and SVD when `rcond`/`cond` or `fullOutput`
 * is requested). A rank-deficient or wide system returns the minimum-norm solution, matching
 * NumPy's `numpy.linalg.lstsq`.
 *
 * `A` and `b` may hold Units. The unit of `x_j` is then the unit of `b` over the unit of
 * column `j` of `A`; every entry of one column of `b` must have the same dimension.
 *
 * @param A - `DenseMatrix`, `SparseMatrix`, nested `number[][]`, square `Float64Array`, or `{ data, rows, cols }`.
 * @param b - Right-hand side vector or matrix.
 * @param options - Optional `{ rcond?, cond?, fullOutput? }`.
 * @returns The solution `x` (default), or `{ x, residuals, rank, singularValues }` when `fullOutput: true`.
 * @throws {RangeError} if `b` has the wrong length or any entry is not finite.
 * @throws {TypeError} if `A` or `b` is not rectangular, `b` is not a vector or a matrix, an
 *   entry of `b` has no conversion to number, or an entry is a BigNumber, Fraction or Complex.
 */
export function lstsq(
  A: DecompositionMatrixInput,
  b: readonly number[] | Float64Array,
  options: LstsqOptions & { fullOutput: true }
): LstsqResult<number[]>;
export function lstsq(
  A: DecompositionMatrixInput,
  b: readonly (readonly number[])[],
  options: LstsqOptions & { fullOutput: true }
): LstsqResult<number[][]>;
export function lstsq(
  A: DecompositionMatrixInput,
  b: DenseMatrix | SparseMatrix,
  options: LstsqOptions & { fullOutput: true }
): LstsqResult<number[] | number[][]>;
export function lstsq(
  A: DecompositionMatrixInput,
  b: readonly number[] | Float64Array,
  options?: LstsqOptions & { fullOutput?: false }
): number[];
export function lstsq(
  A: DecompositionMatrixInput,
  b: readonly (readonly number[])[],
  options?: LstsqOptions & { fullOutput?: false }
): number[][];
export function lstsq(
  A: DecompositionMatrixInput,
  b: DenseMatrix | SparseMatrix,
  options?: LstsqOptions & { fullOutput?: false }
): number[] | number[][];
export function lstsq(
  A: DecompositionMatrixInput,
  b: readonly number[] | Float64Array | readonly (readonly number[])[] | DenseMatrix | SparseMatrix,
  options?: LstsqOptions
): number[] | number[][] | LstsqResult<number[] | number[][]>;
export function lstsq(
  A: DecompositionMatrixInput | NumericOrUnitMatrix,
  b: readonly NumericOrUnit[],
  options?: LstsqOptions & { fullOutput?: false }
): NumericOrUnit[];
export function lstsq(
  A: DecompositionMatrixInput | NumericOrUnitMatrix,
  b: readonly NumericOrUnit[] | NumericOrUnitMatrix,
  options: LstsqOptions & { fullOutput: true }
): UnitLstsqResult;
export function lstsq(
  A: DecompositionMatrixInput | NumericOrUnitMatrix,
  b: NumericOrUnitMatrix,
  options?: LstsqOptions & { fullOutput?: false }
): NumericOrUnit[] | NumericOrUnit[][];
export function lstsq(
  A: DecompositionMatrixInput | NumericOrUnitMatrix,
  b:
    | readonly number[]
    | Float64Array
    | readonly (readonly number[])[]
    | DenseMatrix
    | SparseMatrix
    | readonly NumericOrUnit[]
    | NumericOrUnitMatrix,
  options?: LstsqOptions
):
  | number[]
  | number[][]
  | LstsqResult<number[] | number[][]>
  | NumericOrUnit[]
  | NumericOrUnit[][]
  | UnitLstsqResult {
  if (holdsUnits(b) || holdsUnits(A)) return lstsqWithUnits(A, b, options);
  const matrix = A as DecompositionMatrixInput;
  const side = b as number[] | Float64Array | number[][] | DenseMatrix | SparseMatrix;
  const rows = decompositionInputToNestedArray(matrix);
  const m = rows.length;
  // The nested data of a matrix with no rows is `[]`, so the column count of such a matrix
  // comes from the size that it reports.
  const sizeA = m === 0 && !Array.isArray(matrix) ? matrixSize(matrix) : undefined;
  const n = m === 0 ? (sizeA?.length === 2 ? sizeA[1] : 0) : rows[0].length;
  const rhs = readRightHandSide('lstsq', side, m);
  if (rhs.typedEntry !== undefined) {
    // lstsq solves in floating point. mathjs has no lstsq, so no typed result exists to match,
    // and a conversion to number would drop the precision that the caller chose.
    throw new TypeError(
      `lstsq: b holds a ${rhs.typedEntry} entry; lstsq takes numbers, or strings, booleans and null that convert to numbers`
    );
  }
  const vectorRhs = rhs.kind === 'vector';
  const bRows: readonly (readonly number[])[] =
    rhs.kind === 'vector' ? rhs.values.map((v) => [v]) : rhs.rows;
  if (bRows.length !== m) {
    throw new RangeError(`lstsq: b has length ${bRows.length}, expected ${m}`);
  }
  const k = rhs.kind === 'vector' ? 1 : rhs.cols;

  // Validate finiteness and rectangularity up front
  for (let i = 0; i < m; i++) {
    if (rows[i].length !== n) throw new TypeError('lstsq: A must be a rectangular matrix');
    for (let j = 0; j < n; j++) {
      if (!Number.isFinite(rows[i][j])) throw new RangeError('lstsq: A has a non-finite entry');
    }
  }
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < k; j++) {
      if (!Number.isFinite(bRows[i][j])) {
        throw new RangeError('lstsq: b has a non-finite entry');
      }
    }
  }

  const fullOutput = options?.fullOutput === true;
  const rcondOpt = options?.rcond !== undefined ? options.rcond : options?.cond;
  if (fullOutput || rcondOpt !== undefined) {
    const solved = lstsqSvdCore(rows, bRows, m, n, k, rcondOpt);
    const xOut = vectorRhs ? solved.out.map((r) => r[0] ?? 0) : solved.out;
    if (fullOutput) {
      return {
        x: xOut,
        residuals: solved.residuals,
        rank: solved.rank,
        singularValues: solved.sv,
      };
    }
    return xOut;
  }

  // Row-major working copies, scaled so the largest entry is 1 (undone on x).
  const R = new Float64Array(m * n);
  let sA = 0;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      const v = rows[i][j];
      R[i * n + j] = v;
      sA = Math.max(sA, Math.abs(v));
    }
  }
  const Y = new Float64Array(m * k);
  let sB = 0;
  let bMin = Infinity;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < k; j++) {
      const v = bRows[i][j];
      Y[i * k + j] = v;
      sB = Math.max(sB, Math.abs(v));
      if (v !== 0) bMin = Math.min(bMin, Math.abs(v));
    }
  }
  const out = Array.from({ length: n }, () => new Array<number>(k).fill(0));
  const finish = (): number[] | number[][] => (vectorRhs ? out.map((r) => r[0] ?? 0) : out);
  if (sA === 0 || sB === 0 || n === 0) return finish();
  // Dividing b by its largest entry would push a nonzero entry below 2^-1022 and flush
  // its bits (#1124). The solution is linear in b, so b is split into the entries that
  // keep their bits and the entries that do not, and the two solutions are added. The
  // second part has a smaller largest entry, so the split ends after at most 3 levels.
  if (bMin / sB < 2 ** -1022) {
    const part = (kept: boolean): number[][] =>
      bRows.map((row) => row.map((v) => (Math.abs(v) / sB >= 2 ** -1022 === kept ? v : 0)));
    const large = lstsq(rows, part(true));
    const small = lstsq(rows, part(false));
    for (let i = 0; i < n; i++)
      for (let j = 0; j < k; j++)
        out[i][j] = small[i][j] === 0 ? large[i][j] : large[i][j] + small[i][j];
    return finish();
  }
  // z · sB can leave the range of a double (a subnormal sB, or a huge one); the quotient
  // sB / sA is taken first then (#1104). A quotient below 2^-1022 has lost bits, so
  // z / sA is taken first for it (#1124). An ordinary pair keeps the original order.
  const inWindow = (v: number): boolean => v >= 2 ** -SQUARED && v <= 2 ** SQUARED;
  const ratioInWindow = inWindow(sA) && inWindow(sB);
  const ratio = sB / sA;
  const unscale = (z: number): number =>
    ratioInWindow ? (z * sB) / sA : ratio < 2 ** -1022 ? (z / sA) * sB : z * ratio;
  for (let i = 0; i < R.length; i++) R[i] /= sA;
  for (let i = 0; i < Y.length; i++) Y[i] /= sB;

  // Column-pivoted Householder QR. perm[j] is the original index of working column j.
  const steps = Math.min(m, n);
  const perm = columnPivotedQr(R, m, n, (c, v, vv) => applyReflector(Y, k, c, v, vv, 0, k));

  // Numerical rank from the pivoted diagonal.
  const tol = LSTSQ_EPS * Math.max(m, n) * Math.abs(R[0]);
  let rank = 0;
  while (rank < steps && Math.abs(R[rank * n + rank]) > tol) rank++;

  // Solve each right-hand side column; z holds the solution in pivoted order.
  for (let col = 0; col < k; col++) {
    const z = new Float64Array(n);
    if (rank === n) {
      for (let r = n - 1; r >= 0; r--) {
        let s = Y[r * k + col];
        for (let j = r + 1; j < n; j++) s -= R[r * n + j] * z[j];
        z[r] = s / R[r * n + r];
      }
    } else if (rank > 0) {
      minNormSolve(R, n, rank, Y, k, col, z);
    }
    for (let j = 0; j < n; j++) out[perm[j]][col] = unscale(z[j]);
  }
  return finish();
}

/**
 * Minimum-norm solution of `[R11 R12] z = c` (the first `r` rows of the pivoted R).
 * A QR factorisation of `[R11 R12]^T` gives `[R11 R12] = T Q^T` with `T` lower triangular,
 * so `z = Q T^{-1} c`.
 */
function minNormSolve(
  R: Float64Array,
  n: number,
  r: number,
  Y: Float64Array,
  k: number,
  col: number,
  z: Float64Array
): void {
  // M = [R11 R12]^T is n x r.
  const M = new Float64Array(n * r);
  for (let i = 0; i < r; i++) for (let j = 0; j < n; j++) M[j * r + i] = R[i * n + j];
  const reflectors: Array<{ v: Float64Array; vv: number } | null> = [];
  for (let c = 0; c < r; c++) {
    const h = columnReflector(M, r, n, c);
    if (h === null) {
      reflectors.push(null);
      continue;
    }
    applyReflector(M, r, c, h.v, h.vv, c, r);
    M[c * r + c] = h.alpha;
    for (let i = c + 1; i < n; i++) M[i * r + c] = 0;
    reflectors.push({ v: h.v, vv: h.vv });
  }
  // T = upper(M)^T. Forward substitution: T w = c.
  const w = new Float64Array(n);
  for (let i = 0; i < r; i++) {
    let s = Y[i * k + col];
    for (let j = 0; j < i; j++) s -= M[j * r + i] * w[j];
    w[i] = s / M[i * r + i];
  }
  // z = Q [w; 0]: apply the reflectors in reverse order.
  for (let c = r - 1; c >= 0; c--) {
    const h = reflectors[c];
    if (h === null) continue;
    let s = 0;
    for (let i = 0; i < h.v.length; i++) s += h.v[i] * w[c + i];
    const f = (2 * s) / h.vv;
    for (let i = 0; i < h.v.length; i++) w[c + i] -= f * h.v[i];
  }
  z.set(w);
}
