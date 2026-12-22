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
  matrixVector,
  matrixResult,
  type OutputMatrix,
} from '@danielsimonjr/mathts-geometry/internal';
import {
  collectionSize,
  numberVector,
  type VectorMatrix,
  vectorMatrixEntries,
} from '@danielsimonjr/mathts-matrix/internal';
import { mean as _mean } from '@danielsimonjr/mathts-arithmetic/internal';

type Vec = readonly number[] | Float64Array;

const mean = (x: number[]): number => _mean(x) as number;

/**
 * Layout and weighting options for {@link cov} and {@link corrcoef} (NumPy `np.cov` / MATLAB `cov` parity).
 *   - `rowvar: false` (default) — rows are observations, columns are variables.
 *   - `rowvar: true` — rows are variables, columns are observations (NumPy default).
 */
export interface CovLayoutOptions {
  rowvar?: boolean;
  /** If `true`, default normalization uses population divisor (`ddof = 0`); overridden by explicit `ddof`. */
  bias?: boolean;
  /** Explicit delta degrees of freedom (non-negative integer). Overrides `bias`. */
  ddof?: number;
  /** Integer frequency weights (number of repeats of each observation vector). */
  fweights?: readonly number[] | Float64Array;
  /** Analytic / observation reliability weights (non-negative). */
  aweights?: readonly number[] | Float64Array;
  /** For two-vector `cov(x, y, { matrix: true })`: return the 2×2 covariance matrix instead of scalar covariance. */
  matrix?: boolean;
  /** NaN handling policy (`'propagate' | 'omit' | 'omitrows' | 'partialrows'`). */
  nanPolicy?: 'propagate' | 'omit' | 'omitrows' | 'partialrows';
}

const COV_OPTION_KEYS: ReadonlySet<string> = new Set([
  'rowvar',
  'bias',
  'ddof',
  'fweights',
  'aweights',
  'matrix',
  'nanPolicy',
]);

const CORRCOEF_OPTION_KEYS: ReadonlySet<string> = new Set(['rowvar']);

function isPlainOptionsObject(v: unknown): v is CovLayoutOptions {
  return (
    v !== null &&
    typeof v === 'object' &&
    !Array.isArray(v) &&
    !ArrayBuffer.isView(v) &&
    !matrixVector(v)
  );
}

function validateCovOptions(
  fn: string,
  opts: CovLayoutOptions,
  allowed: ReadonlySet<string>
): void {
  for (const key of Object.keys(opts)) {
    if (!allowed.has(key)) throw new TypeError(`${fn}: unknown option "${key}"`);
  }
  if (opts.rowvar !== undefined && typeof opts.rowvar !== 'boolean') {
    throw new TypeError(`${fn}: rowvar must be a boolean`);
  }
  if (opts.bias !== undefined && typeof opts.bias !== 'boolean') {
    throw new TypeError(`${fn}: bias must be a boolean`);
  }
  if (opts.matrix !== undefined && typeof opts.matrix !== 'boolean') {
    throw new TypeError(`${fn}: matrix must be a boolean`);
  }
  if (opts.ddof !== undefined) {
    if (typeof opts.ddof !== 'number' || !Number.isInteger(opts.ddof) || opts.ddof < 0) {
      throw new TypeError(`${fn}: ddof must be a non-negative integer`);
    }
  }
  if (
    opts.nanPolicy !== undefined &&
    opts.nanPolicy !== 'propagate' &&
    opts.nanPolicy !== 'omit' &&
    opts.nanPolicy !== 'omitrows' &&
    opts.nanPolicy !== 'partialrows'
  ) {
    throw new TypeError(`${fn}: invalid nanPolicy "${String(opts.nanPolicy)}"`);
  }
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

function weightedCovarianceMatrix(
  cols: number[][],
  nObs: number,
  ddof: number,
  fweightsRaw?: readonly number[] | Float64Array,
  aweightsRaw?: readonly number[] | Float64Array
): number[][] {
  const nVar = cols.length;
  const fw = fweightsRaw !== undefined ? numberVector('cov fweights', fweightsRaw) : undefined;
  const aw = aweightsRaw !== undefined ? numberVector('cov aweights', aweightsRaw) : undefined;
  if (fw !== undefined) {
    if (fw.length !== nObs) {
      throw new RangeError(
        `cov: fweights length (${fw.length}) must match observation count (${nObs})`
      );
    }
    for (const v of fw) {
      if (!Number.isInteger(v) || v < 0) {
        throw new RangeError('cov: fweights must be non-negative integers');
      }
    }
  }
  if (aw !== undefined) {
    if (aw.length !== nObs) {
      throw new RangeError(
        `cov: aweights length (${aw.length}) must match observation count (${nObs})`
      );
    }
    for (const v of aw) {
      if (!Number.isFinite(v) || v < 0) {
        throw new RangeError('cov: aweights must be non-negative finite numbers');
      }
    }
  }
  const w = new Array<number>(nObs);
  let wSum = 0;
  let wSum2 = 0;
  for (let i = 0; i < nObs; i++) {
    const wi = (fw ? fw[i] : 1) * (aw ? aw[i] : 1);
    w[i] = wi;
    wSum += wi;
    if (aw) wSum2 += wi * aw[i];
  }
  if (wSum === 0) {
    return Array.from({ length: nVar }, () => new Array<number>(nVar).fill(NaN));
  }
  const means = cols.map((col) => {
    let acc = 0;
    for (let i = 0; i < nObs; i++) acc += w[i] * col[i];
    return acc / wSum;
  });
  let fact: number;
  if (aw === undefined) {
    fact = wSum - ddof;
  } else if (ddof === 0) {
    fact = wSum;
  } else {
    fact = wSum - (ddof * wSum2) / wSum;
  }
  const scale = fact <= 0 ? NaN : 1 / fact;
  const out: number[][] = Array.from({ length: nVar }, () => new Array<number>(nVar).fill(0));
  for (let i = 0; i < nVar; i++) {
    for (let j = i; j < nVar; j++) {
      let acc = 0;
      const ci = cols[i];
      const cj = cols[j];
      const mi = means[i];
      const mj = means[j];
      for (let k = 0; k < nObs; k++) acc += w[k] * (ci[k] - mi) * (cj[k] - mj);
      const c = acc * scale;
      out[i][j] = c;
      out[j][i] = c;
    }
  }
  return out;
}

/**
 * Covariance.
 *   - `cov(x, y)` → scalar sample covariance of two equal-length vectors (pass `{ matrix: true }` for the NumPy 2×2 matrix).
 *   - `cov(x)` with a 1-D array → scalar sample variance (one variable, NumPy `np.cov`).
 *   - `cov(matrix)` → covariance matrix; rows are observations, columns are variables (`rowvar=false`).
 *   - Supports `{ rowvar, bias, ddof, fweights, aweights, matrix, nanPolicy }` in 2nd, 3rd, or 4th position.
 */
export function cov(x: number[][], opts?: CovLayoutOptions): number[][];
export function cov(
  x: Vec | number[][],
  yOrOpts?: Vec | CovLayoutOptions,
  ddofOrOpts?: number | CovLayoutOptions,
  opts?: CovLayoutOptions
): number | number[][];
export function cov(
  x: Vec | VectorMatrix,
  y: Vec | VectorMatrix,
  ddofOrOpts?: number | CovLayoutOptions,
  opts?: CovLayoutOptions
): number | number[][];
export function cov(
  x: VectorMatrix,
  y?: undefined | CovLayoutOptions,
  ddof?: number,
  opts?: CovLayoutOptions
): number | OutputMatrix;
export function cov(
  x: Vec | number[][] | VectorMatrix,
  yOrOpts?: Vec | VectorMatrix | CovLayoutOptions,
  ddofOrOpts?: number | CovLayoutOptions,
  optsArg?: CovLayoutOptions
): number | number[][] | OutputMatrix {
  let y: Vec | VectorMatrix | undefined;
  let ddofParam: number | undefined;
  let opts: CovLayoutOptions = {};

  if (isPlainOptionsObject(yOrOpts)) {
    opts = yOrOpts;
    if (ddofOrOpts !== undefined || optsArg !== undefined) {
      throw new TypeError('cov: unexpected extra arguments after options object');
    }
  } else {
    y = yOrOpts;
    if (isPlainOptionsObject(ddofOrOpts) && Object.keys(ddofOrOpts).length > 0) {
      opts = ddofOrOpts;
      if (optsArg !== undefined) {
        throw new TypeError('cov: unexpected extra arguments after options object');
      }
    } else {
      if (ddofOrOpts !== undefined && typeof ddofOrOpts !== 'number') {
        throw new TypeError(
          `cov: ddof must be a non-negative integer (got ${JSON.stringify(ddofOrOpts)})`
        );
      }
      ddofParam = ddofOrOpts;
      if (optsArg !== undefined) {
        if (!isPlainOptionsObject(optsArg)) {
          throw new TypeError('cov: options must be a plain object');
        }
        opts = optsArg;
      }
    }
  }

  validateCovOptions('cov', opts, COV_OPTION_KEYS);
  if (ddofParam !== undefined && opts.ddof !== undefined && ddofParam !== opts.ddof) {
    throw new TypeError('cov: positional ddof and opts.ddof disagree');
  }
  const resolvedDdof = ddofParam ?? opts.ddof ?? (opts.bias ? 0 : 1);

  if (matrixVector(x) && y === undefined && collectionSize(x).length === 2) {
    const rows = covarianceArray(
      nativeMatrixRows<number[][]>(x),
      undefined,
      resolvedDdof,
      opts
    ) as number[][];
    return matrixResult(x, rows, [rows.length, rows.length]);
  }
  const a = matrixVector(x) ? (vectorMatrixEntries('cov', x) as number[]) : x;
  const b = matrixVector(y) ? (vectorMatrixEntries('cov', y) as number[]) : y;
  return covarianceArray(a, b, resolvedDdof, opts);
}

function covarianceArray(
  x: Vec | number[][],
  y?: Vec,
  ddof = 1,
  opts: CovLayoutOptions = {}
): number | number[][] {
  if (typeof ddof !== 'number' || !Number.isInteger(ddof) || ddof < 0) {
    throw new TypeError(
      `cov: ddof must be a non-negative integer (got ${typeof ddof === 'number' ? ddof : JSON.stringify(ddof)})`
    );
  }
  const hasWeights = opts.fweights !== undefined || opts.aweights !== undefined;
  if (y !== undefined) {
    if (opts.rowvar === true) {
      throw new Error('cov: rowvar applies to the matrix form only (pass one matrix)');
    }
    let a = numberVector('cov', x);
    let b = numberVector('cov', y);
    if (a.length !== b.length) throw new Error(`cov: length mismatch ${a.length} vs ${b.length}`);
    if (
      opts.nanPolicy === 'omit' ||
      opts.nanPolicy === 'omitrows' ||
      opts.nanPolicy === 'partialrows'
    ) {
      const ka: number[] = [];
      const kb: number[] = [];
      for (let i = 0; i < a.length; i++) {
        if (!Number.isNaN(a[i]) && !Number.isNaN(b[i])) {
          ka.push(a[i]);
          kb.push(b[i]);
        }
      }
      a = ka;
      b = kb;
    }
    if (hasWeights) {
      const mat = weightedCovarianceMatrix([a, b], a.length, ddof, opts.fweights, opts.aweights);
      return opts.matrix ? mat : mat[0][1];
    }
    if (a.length <= ddof) {
      throw new Error(`cov: need more than ddof=${ddof} observations (got n=${a.length})`);
    }
    const scale = 1 / (a.length - ddof);
    const ma = mean(a);
    const mb = mean(b);
    if (opts.matrix) {
      const cxx = stableCovariance(a, a, ma, ma, scale);
      const cxy = stableCovariance(a, b, ma, mb, scale);
      const cyy = stableCovariance(b, b, mb, mb, scale);
      return [
        [cxx, cxy],
        [cxy, cyy],
      ];
    }
    return stableCovariance(a, b, ma, mb, scale);
  }
  const isMatrixInput = x.length > 0 && (Array.isArray(x[0]) || ArrayBuffer.isView(x[0]));
  if (!isMatrixInput) {
    let a = numberVector('cov', x);
    if (
      opts.nanPolicy === 'omit' ||
      opts.nanPolicy === 'omitrows' ||
      opts.nanPolicy === 'partialrows'
    ) {
      a = a.filter((v) => !Number.isNaN(v));
    }
    if (hasWeights) {
      return weightedCovarianceMatrix([a], a.length, ddof, opts.fweights, opts.aweights)[0][0];
    }
    return covarianceArray(a, a, ddof) as number;
  }
  const input = (x as number[][]).map((r, i) => numberVector(`cov row ${i}`, r));
  assertRectangular(input, 'cov');
  let M = opts.rowvar === true ? transposeMatrix(input) : input;
  if (opts.nanPolicy === 'omit' || opts.nanPolicy === 'omitrows') {
    M = M.filter((row) => row.every((v) => !Number.isNaN(v)));
  }
  const nObs = M.length;
  const nVar = nObs === 0 ? 0 : M[0].length;
  const cols = Array.from({ length: nVar }, (_, j) => M.map((r) => r[j]));
  if (opts.nanPolicy === 'partialrows' && !hasWeights) {
    const out: number[][] = Array.from({ length: nVar }, () => new Array<number>(nVar).fill(0));
    for (let i = 0; i < nVar; i++) {
      for (let j = i; j < nVar; j++) {
        const pi: number[] = [];
        const pj: number[] = [];
        for (let k = 0; k < nObs; k++) {
          if (!Number.isNaN(cols[i][k]) && !Number.isNaN(cols[j][k])) {
            pi.push(cols[i][k]);
            pj.push(cols[j][k]);
          }
        }
        const c =
          pi.length <= ddof
            ? NaN
            : stableCovariance(pi, pj, mean(pi), mean(pj), 1 / (pi.length - ddof));
        out[i][j] = c;
        out[j][i] = c;
      }
    }
    return out;
  }
  if (hasWeights) {
    return weightedCovarianceMatrix(cols, nObs, ddof, opts.fweights, opts.aweights);
  }
  if (nObs <= ddof) {
    throw new Error(`cov: need more than ddof=${ddof} observations (got n=${nObs})`);
  }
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
 *   - `corrcoef(matrix)` (`rowvar: false` default): rows = observations, columns = variables.
 *   - `corrcoef(matrix, { rowvar: true })`: rows = variables, columns = observations (NumPy default).
 *   - `corrcoef(x, y, opts?)`: two 1-D vectors → 2×2 Pearson correlation matrix `[[1, r], [r, 1]]`
 *     (or two 2-D matrices stacked along variables, matching `np.corrcoef(x, y)`).
 *   - `corrcoef(x)` with a 1-D vector → `1` (or `NaN` for zero variance / <2 observations).
 */
export function corrcoef(x: number[][], opts?: CovLayoutOptions): number[][];
export function corrcoef(x: Vec, y: Vec, opts?: CovLayoutOptions): number[][];
export function corrcoef(x: number[][], y: number[][], opts?: CovLayoutOptions): number[][];
export function corrcoef(x: Vec, opts?: CovLayoutOptions): number;
export function corrcoef(x: VectorMatrix, opts?: CovLayoutOptions): OutputMatrix;
export function corrcoef(
  x: Vec | NativeMatrixInput<number[][]>,
  yOrOpts?: Vec | NativeMatrixInput<number[][]> | CovLayoutOptions,
  optsArg?: CovLayoutOptions
): number | number[][] | OutputMatrix {
  let y: Vec | NativeMatrixInput<number[][]> | undefined;
  let opts: CovLayoutOptions = {};
  if (isPlainOptionsObject(yOrOpts)) {
    opts = yOrOpts;
    if (optsArg !== undefined) {
      throw new TypeError('corrcoef: unexpected argument after options object');
    }
  } else {
    y = yOrOpts;
    if (optsArg !== undefined) {
      if (!isPlainOptionsObject(optsArg)) {
        throw new TypeError('corrcoef: options must be a plain object');
      }
      opts = optsArg;
    }
  }
  validateCovOptions('corrcoef', opts, CORRCOEF_OPTION_KEYS);

  if (y !== undefined) {
    const xIs2D =
      !matrixVector(x) &&
      Array.isArray(x) &&
      x.length > 0 &&
      (Array.isArray(x[0]) || ArrayBuffer.isView(x[0]));
    const yIs2D =
      !matrixVector(y) &&
      Array.isArray(y) &&
      y.length > 0 &&
      (Array.isArray(y[0]) || ArrayBuffer.isView(y[0]));
    if (!xIs2D && !yIs2D) {
      const a = numberVector('corrcoef', x as Vec | VectorMatrix);
      const b = numberVector('corrcoef', y as Vec | VectorMatrix);
      if (a.length !== b.length) {
        throw new RangeError(`corrcoef: length mismatch ${a.length} vs ${b.length}`);
      }
      const c = cov(a, b, { matrix: true }) as number[][];
      const d0 = Math.sqrt(c[0][0]);
      const d1 = Math.sqrt(c[1][1]);
      const r = c[0][1] / (d0 * d1);
      const diag0 = d0 > 0 ? 1 : NaN;
      const diag1 = d1 > 0 ? 1 : NaN;
      return [
        [diag0, Math.max(-1, Math.min(1, r))],
        [Math.max(-1, Math.min(1, r)), diag1],
      ];
    }
    const mx = nativeMatrixRows(x as NativeMatrixInput<number[][]>);
    const my = nativeMatrixRows(y as NativeMatrixInput<number[][]>);
    const combined =
      opts.rowvar === true
        ? [...mx, ...my]
        : mx.map((row, idx) => {
            if (idx >= my.length)
              throw new RangeError('corrcoef: row count mismatch between x and y');
            return [...row, ...my[idx]];
          });
    return corrcoef(combined, opts);
  }

  const isMatrixInput =
    matrixVector(x) ||
    (Array.isArray(x) && x.length > 0 && (Array.isArray(x[0]) || ArrayBuffer.isView(x[0])));
  if (!isMatrixInput) {
    const a = numberVector('corrcoef', x as Vec);
    const v = cov(a) as number;
    return v > 0 ? 1 : NaN;
  }
  const matrix: number[][] = nativeMatrixRows(x as NativeMatrixInput<number[][]>);
  matrix.forEach((r, i) => numberVector(`corrcoef row ${i}`, r));
  const c = cov(matrix, undefined, 1, opts) as number[][];
  const n = c.length;
  const d = c.map((row, i) => Math.sqrt(row[i]));
  const rows = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => {
      const val = c[i][j] / (d[i] * d[j]);
      return i === j && Number.isFinite(val) ? 1 : val;
    })
  );
  return matrixVector(x) ? matrixResult(x, rows, [n, n]) : rows;
}
