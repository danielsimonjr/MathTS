/**
 * Sample covariance and Pearson correlation-coefficient matrices (`cov`, `corrcoef`).
 *
 * Plain native statistics over `number[]` / `Float64Array` and vector matrices:
 * `ddof=1` (sample) like `numpy.cov`, rows are observations and columns are
 * variables unless `{ rowvar: true }`. Moved out of `composite/descriptive-stats.ts`
 * (#2682) because neither function calls a factory-built function.
 */
import { divideByScale, powerOfTwoScaleOf, SQUARES_SAFE_MIN } from '@danielsimonjr/mathts-core';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import {
  collectionSize,
  numberVector,
  type VectorMatrix,
  vectorMatrixEntries,
} from '@danielsimonjr/mathts-matrix/internal';
import { mean as _mean } from '@danielsimonjr/mathts-arithmetic/internal';
import { matrixVector, matrixResult, type OutputMatrix } from '../../shared/vector-transform.js';

type Vec = readonly number[] | Float64Array;

const mean = (x: number[]): number => _mean(x) as number;

/**
 * Layout option for the matrix forms of {@link cov} and {@link corrcoef}.
 *   - `rowvar: false` (default) — rows are observations, columns are variables.
 *     This is the MathTS layout and matches NumPy `rowvar=False`.
 *   - `rowvar: true` — rows are variables, columns are observations. This is the
 *     NumPy default `np.cov` / `np.corrcoef` layout (`rowvar=True`).
 */
export interface CovLayoutOptions {
  rowvar?: boolean;
}

/** Transpose a rectangular number matrix (rows ↔ columns). */
function transposeMatrix(M: number[][]): number[][] {
  const nCols = M.length === 0 ? 0 : M[0].length;
  return Array.from({ length: nCols }, (_, j) => M.map((r) => r[j]));
}

/** Throw a `RangeError` unless every row of `M` has the length of row 0. */
function assertRectangular(M: number[][], fn: string): void {
  for (let i = 1; i < M.length; i++) {
    if (M[i].length !== M[0].length) {
      throw new RangeError(
        `${fn}: row ${i} has ${M[i].length} values but row 0 has ${M[0].length}; every row needs the same length`
      );
    }
  }
}

function covarianceProduct(
  a: number[],
  b: number[],
  ma: number,
  mb: number,
  scale: number
): number {
  let acc = 0;
  for (let i = 0; i < a.length; i++) acc += (a[i] - ma) * (b[i] - mb);
  return acc * scale;
}

function stableCovariance(a: number[], b: number[], ma: number, mb: number, scale: number): number {
  const plain = covarianceProduct(a, b, ma, mb, scale);
  if (Number.isFinite(plain) && Math.abs(plain) >= SQUARES_SAFE_MIN) return plain;

  const sa = powerOfTwoScaleOf(a);
  const sb = powerOfTwoScaleOf(b);
  if (sa === 1 && sb === 1) return plain;
  const x = divideByScale(a, sa);
  const y = divideByScale(b, sb);
  const normalized = covarianceProduct(x, y, mean(x), mean(y), scale);
  const larger = Math.max(sa, sb);
  const smaller = Math.min(sa, sb);
  const first = normalized * larger;
  return Number.isFinite(first) ? first * smaller : normalized * smaller * larger;
}

/**
 * Covariance.
 *   - `cov(x, y)` → scalar sample covariance of two equal-length vectors.
 *   - `cov(x)` with a 1-D array → scalar sample variance (one variable, NumPy `np.cov`).
 *   - `cov(matrix)` → covariance matrix; rows are observations, columns are
 *     variables (NumPy `rowvar=false`). `ddof` defaults to 1 (sample).
 *   - `cov(matrix, undefined, ddof, { rowvar: true })` → rows are variables,
 *     columns are observations (NumPy `rowvar=True`, the NumPy default).
 *     `rowvar` applies to the matrix form only; `rowvar: true` with two vectors throws
 *     (`rowvar: false` is the default layout, so it is accepted).
 *   - Rows of unequal length throw a `RangeError` in either layout.
 */
export function cov(
  x: Vec | number[][],
  y?: Vec,
  ddof?: number,
  opts?: CovLayoutOptions
): number | number[][];
export function cov(
  x: Vec | VectorMatrix,
  y: Vec | VectorMatrix,
  ddof?: number,
  opts?: CovLayoutOptions
): number;
export function cov(
  x: VectorMatrix,
  y?: undefined,
  ddof?: number,
  opts?: CovLayoutOptions
): number | OutputMatrix;
export function cov(
  x: Vec | number[][] | VectorMatrix,
  y?: Vec | VectorMatrix,
  ddof = 1,
  opts: CovLayoutOptions = {}
): number | number[][] | OutputMatrix {
  if (matrixVector(x) && y === undefined && collectionSize(x).length === 2) {
    const rows = covarianceArray(
      nativeMatrixRows<number[][]>(x),
      undefined,
      ddof,
      opts
    ) as number[][];
    return matrixResult(x, rows, [rows.length, rows.length]);
  }
  const a = matrixVector(x) ? (vectorMatrixEntries('cov', x) as number[]) : x;
  const b = matrixVector(y) ? (vectorMatrixEntries('cov', y) as number[]) : y;
  return covarianceArray(a, b, ddof, opts);
}

function covarianceArray(
  x: Vec | number[][],
  y?: Vec,
  ddof = 1,
  opts: CovLayoutOptions = {}
): number | number[][] {
  // Same contract as `variance`/`std`: ddof is a non-negative integer (#1593).
  if (typeof ddof !== 'number' || !Number.isInteger(ddof) || ddof < 0) {
    throw new TypeError(
      `cov: ddof must be a non-negative integer (got ${typeof ddof === 'number' ? ddof : JSON.stringify(ddof)})`
    );
  }
  if (y !== undefined) {
    if (opts.rowvar === true) {
      throw new Error('cov: rowvar applies to the matrix form only (pass one matrix)');
    }
    const a = numberVector('cov', x);
    const b = numberVector('cov', y);
    if (a.length !== b.length) throw new Error(`cov: length mismatch ${a.length} vs ${b.length}`);
    if (a.length <= ddof)
      throw new Error(`cov: need more than ddof=${ddof} observations (got n=${a.length})`);
    // NumPy np.cov scales by the reciprocal (c *= true_divide(1, fact)), so this does too.
    return stableCovariance(a, b, mean(a), mean(b), 1 / (a.length - ddof));
  }
  // A 1-D array is one variable (NumPy np.cov): its covariance with itself is the
  // sample variance. Only the first element decides the form, so a flat array of
  // non-numbers reaches numberVector and throws instead of taking the matrix branch.
  const isMatrixInput = x.length > 0 && (Array.isArray(x[0]) || ArrayBuffer.isView(x[0]));
  if (!isMatrixInput) return covarianceArray(x as Vec, x as Vec, ddof) as number;
  // matrix form: rows = observations, columns = variables (rowvar=false)
  const input = (x as number[][]).map((r, i) => numberVector(`cov row ${i}`, r));
  assertRectangular(input, 'cov');
  const M = opts.rowvar === true ? transposeMatrix(input) : input;
  const nObs = M.length;
  if (nObs <= ddof)
    throw new Error(`cov: need more than ddof=${ddof} observations (got n=${nObs})`);
  const nVar = M[0].length;
  const cols = Array.from({ length: nVar }, (_, j) => M.map((r) => r[j]));
  const means = cols.map(mean);
  const scale = 1 / (nObs - ddof);
  const out: number[][] = Array.from({ length: nVar }, () => new Array<number>(nVar).fill(0));
  for (let i = 0; i < nVar; i++) {
    for (let j = i; j < nVar; j++) {
      const c = stableCovariance(cols[i], cols[j], means[i], means[j], scale);
      out[i][j] = c;
      out[j][i] = c;
    }
  }
  return out;
}

/**
 * Correlation-coefficient matrix from {@link cov}. Diagonal is 1; off-diagonals
 * are Pearson r.
 *   - default (`rowvar: false`): rows = observations, columns = variables.
 *   - `{ rowvar: true }`: rows = variables, columns = observations, the NumPy
 *     `np.corrcoef` layout. `corrcoef([[1,2,3],[4,5,6]], { rowvar: true })`
 *     returns the 2×2 matrix `[[1,1],[1,1]]`.
 */
export function corrcoef(matrixInput: number[][], opts?: CovLayoutOptions): number[][];
export function corrcoef(matrixInput: VectorMatrix, opts?: CovLayoutOptions): OutputMatrix;
export function corrcoef(
  matrixInput: NativeMatrixInput<number[][]>,
  opts: CovLayoutOptions = {}
): number[][] | OutputMatrix {
  const matrix: number[][] = nativeMatrixRows(matrixInput);
  matrix.forEach((r, i) => numberVector(`corrcoef row ${i}`, r));
  const c = cov(matrix, undefined, 1, opts) as number[][];
  const n = c.length;
  const d = c.map((row, i) => Math.sqrt(row[i]));
  const rows = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => c[i][j] / (d[i] * d[j]))
  );
  return matrixVector(matrixInput) ? matrixResult(matrixInput, rows, [n, n]) : rows;
}
