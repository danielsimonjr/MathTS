/**
 * Data smoothing (`smoothdata`, `smoothdata2`) and trend-seasonal decomposition
 * (`trenddecomp` via SSA and STL) — MATLAB R2026b parity.
 */
import { svd } from '@danielsimonjr/mathts-matrix';
import { numberVector, readSkip, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { solveDetrendLeastSquaresQR } from './hist-detrend-ext.js';
import {
  medianOfSorted,
  movmean,
  movmedian,
  type MovNanFlag,
  type MovWindowSpec,
} from './moving-window.js';
import type { NaNPolicyOptions } from './descriptive-stats.js';

type Vec = readonly number[] | Float64Array;

/** Smoothing method supported by {@link smoothdata} and {@link smoothdata2}. */
export type SmoothDataMethod =
  'movmean' | 'movmedian' | 'gaussian' | 'lowess' | 'loess' | 'rlowess' | 'rloess' | 'sgolay';

/** Options for 1-D {@link smoothdata}. */
export interface SmoothDataOptions extends NaNPolicyOptions {
  /** Polynomial degree for `'sgolay'` (default `2`). */
  degree?: number;
  /** Strictly increasing sample points corresponding to elements of `x`. */
  samplePoints?: readonly number[];
  /** NaN handling (default `'omitnan'`, matching MATLAB `smoothdata`). */
  nanFlag?: MovNanFlag;
}

/** Options for 2-D {@link smoothdata2}. */
export interface SmoothData2Options extends NaNPolicyOptions {
  /** Polynomial degree for `'sgolay'` (default `2`). */
  degree?: number;
  /** NaN handling (default `'omitnan'`, matching MATLAB `smoothdata2`). */
  nanFlag?: MovNanFlag;
}

/** Decomposition method for {@link trenddecomp}. */
export type TrendDecompMethod = 'ssa' | 'stl';

/** Options for {@link trenddecomp}. */
export interface TrendDecompOptions {
  /** Seasonal period(s) for `'stl'` (scalar or array of periods >= 2). */
  period?: number | readonly number[];
  /** Maximum number of seasonal components extracted by `'ssa'` (default `1`). */
  maxNumSeasonal?: number;
  /** Trajectory matrix window length `L` for `'ssa'` (`2 <= L <= floor(n / 2)`). */
  windowLength?: number;
  /** Use robust bisquare outer iterations in `'stl'` (default `false`). */
  robust?: boolean;
  /** Number of inner iterations in `'stl'` (default `2`). */
  innerIterations?: number;
  /** Number of outer robustness iterations in `'stl'` when `robust` is true (default `5`). */
  outerIterations?: number;
  /** Trend smoothing window for `'stl'` (odd integer; defaults to Cleveland formula). */
  trendWindow?: number;
  /** Seasonal subseries smoothing window for `'stl'` (odd integer >= 3; default `7`). */
  seasonalWindow?: number;
}

/** Result of {@link trenddecomp}: additive `longTerm + sum(seasonal) + remainder === x`. */
export interface TrendDecompResult {
  /** Long-term trend component of length `n`. */
  longTerm: number[];
  /** Extracted seasonal/oscillatory component(s), each of length `n`. */
  seasonal: number[][];
  /** Residual/remainder component of length `n`. */
  remainder: number[];
}

function parseSmoothOmitNaN(
  fnName: string,
  opts?: SmoothDataOptions | SmoothData2Options
): boolean {
  if (opts === undefined) return true;
  if (opts.nanFlag !== undefined) {
    if (opts.nanFlag === 'omitnan' || opts.nanFlag === 'omitmissing') return true;
    if (opts.nanFlag === 'includenan' || opts.nanFlag === 'includemissing') return false;
    throw new TypeError(`${fnName}: invalid nanFlag "${String(opts.nanFlag)}"`);
  }
  const skip = readSkip({ skipNaN: opts.skipNaN, skipna: opts.skipna });
  return skip ?? true;
}

function autoWindow1D(n: number): number {
  if (n <= 3) return Math.max(1, n);
  const w = Math.max(3, Math.round(n * 0.1));
  return w % 2 === 0 ? w + 1 : w;
}

function resolveWindowHalf(
  fnName: string,
  n: number,
  window: MovWindowSpec | undefined
): { isScalar: boolean; kb: number; kf: number; span: number } {
  if (window === undefined) {
    const w = autoWindow1D(n);
    return { isScalar: true, kb: w / 2, kf: w / 2, span: w };
  }
  if (typeof window === 'number') {
    if (!Number.isFinite(window) || window <= 0) {
      throw new RangeError(`${fnName}: window must be a positive finite number`);
    }
    return { isScalar: true, kb: window / 2, kf: window / 2, span: window };
  }
  if (Array.isArray(window) && window.length === 2) {
    const [kb, kf] = window;
    if (!Number.isFinite(kb) || !Number.isFinite(kf) || kb < 0 || kf < 0) {
      throw new RangeError(`${fnName}: window [kb, kf] values must be finite numbers >= 0`);
    }
    return { isScalar: false, kb, kf, span: kb + kf + 1 };
  }
  throw new TypeError(`${fnName}: window must be a positive number or [kb, kf] pair`);
}

function smoothGaussian1D(
  a: readonly number[],
  t: readonly number[],
  win: { isScalar: boolean; kb: number; kf: number; span: number },
  omitNaN: boolean
): number[] {
  const n = a.length;
  const out = new Array<number>(n);
  // MATLAB smoothdata Gaussian window uses alpha = 2.5 => sigma = span / 5
  const sigma = Math.max(win.span / 5, 1e-12);
  const inv2Sig2 = 0.5 / (sigma * sigma);

  for (let i = 0; i < n; i++) {
    const ti = t[i];
    const startT = ti - win.kb;
    const endT = ti + win.kf;
    let num = 0;
    let den = 0;
    let sawNaN = false;
    for (let j = 0; j < n; j++) {
      const tj = t[j];
      const inside = win.isScalar ? tj >= startT && tj < endT : tj >= startT && tj <= endT;
      if (!inside) continue;
      const v = a[j];
      if (Number.isNaN(v)) {
        if (!omitNaN) {
          sawNaN = true;
          break;
        }
        continue;
      }
      const d = tj - ti;
      const w = Math.exp(-d * d * inv2Sig2);
      num += w * v;
      den += w;
    }
    out[i] = sawNaN || den === 0 ? NaN : num / den;
  }
  return out;
}

function smoothLoess1D(
  a: readonly number[],
  t: readonly number[],
  win: { isScalar: boolean; kb: number; kf: number; span: number },
  degree: 1 | 2,
  robust: boolean,
  omitNaN: boolean
): number[] {
  const n = a.length;
  if (n === 0) return [];
  const kTarget = Math.min(n, Math.max(degree + 1, Math.round(win.span)));
  const robWeights = new Float64Array(n).fill(1);
  let fitted = new Array<number>(n).fill(NaN);
  const nIter = robust ? 6 : 1;

  for (let iter = 0; iter < nIter; iter++) {
    const nextFit = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      const ti = t[i];
      // Collect indices within window; expand to kTarget nearest neighbors if sparse
      const inWin: number[] = [];
      let sawNaN = false;
      for (let j = 0; j < n; j++) {
        const tj = t[j];
        const inside = win.isScalar
          ? tj >= ti - win.kb && tj < ti + win.kf
          : tj >= ti - win.kb && tj <= ti + win.kf;
        if (!inside) continue;
        if (Number.isNaN(a[j])) {
          if (!omitNaN) {
            sawNaN = true;
            break;
          }
          continue;
        }
        inWin.push(j);
      }
      if (sawNaN) {
        nextFit[i] = NaN;
        continue;
      }
      let pts = inWin;
      if (pts.length < kTarget && win.isScalar) {
        // Expand to kTarget nearest non-NaN neighbors (standard Cleveland/MATLAB edge span)
        const cand: { idx: number; dist: number }[] = [];
        for (let j = 0; j < n; j++) {
          if (!Number.isNaN(a[j])) cand.push({ idx: j, dist: Math.abs(t[j] - ti) });
        }
        cand.sort((p, q) => p.dist - q.dist || p.idx - q.idx);
        pts = cand.slice(0, Math.min(kTarget, cand.length)).map((c) => c.idx);
      }
      if (pts.length === 0) {
        nextFit[i] = NaN;
        continue;
      }
      let maxDist = 0;
      for (let m = 0; m < pts.length; m++) {
        const d = Math.abs(t[pts[m]] - ti);
        if (d > maxDist) maxDist = d;
      }
      const scaleDist = maxDist > 0 ? maxDist * 1.0001 : 1;
      const effDeg = Math.min(degree, pts.length - 1);
      const pCols = effDeg + 1;

      const A: number[][] = [];
      const b: number[] = [];
      for (let m = 0; m < pts.length; m++) {
        const idx = pts[m];
        const u = Math.abs(t[idx] - ti) / scaleDist;
        const t3 = 1 - u * u * u;
        const w = (t3 > 0 ? t3 * t3 * t3 : 0) * robWeights[idx];
        if (w <= 0) continue;
        const sw = Math.sqrt(w);
        const dt = (t[idx] - ti) / scaleDist;
        const row = new Array<number>(pCols);
        row[0] = sw;
        if (pCols >= 2) row[1] = sw * dt;
        if (pCols >= 3) row[2] = sw * dt * dt;
        A.push(row);
        b.push(sw * a[idx]);
      }
      if (A.length === 0) {
        nextFit[i] = Number.isNaN(a[i]) ? NaN : a[i];
        continue;
      }
      if (A.length < pCols) {
        let num = 0;
        let den = 0;
        for (let m = 0; m < A.length; m++) {
          const w = A[m][0] * A[m][0];
          num += w * (b[m] / A[m][0]);
          den += w;
        }
        nextFit[i] = den > 0 ? num / den : NaN;
      } else {
        const coeffs = solveDetrendLeastSquaresQR(A, b);
        nextFit[i] = coeffs[0];
      }
    }
    fitted = nextFit;

    if (robust && iter < nIter - 1) {
      const absRes: number[] = [];
      for (let i = 0; i < n; i++) {
        if (!Number.isNaN(a[i]) && !Number.isNaN(fitted[i])) {
          absRes.push(Math.abs(a[i] - fitted[i]));
        }
      }
      absRes.sort((p, q) => p - q);
      const s = medianOfSorted(absRes);
      if (!(s > 0)) break;
      const denom = 6 * s;
      for (let i = 0; i < n; i++) {
        if (Number.isNaN(a[i]) || Number.isNaN(fitted[i])) {
          robWeights[i] = 0;
        } else {
          const u = Math.abs(a[i] - fitted[i]) / denom;
          robWeights[i] = u < 1 ? (1 - u * u) * (1 - u * u) : 0;
        }
      }
    }
  }
  return fitted;
}

function smoothSgolay1D(
  a: readonly number[],
  t: readonly number[],
  win: { isScalar: boolean; kb: number; kf: number; span: number },
  degree: number,
  omitNaN: boolean,
  hasSamplePoints: boolean
): number[] {
  const n = a.length;
  if (!Number.isInteger(degree) || degree < 0) {
    throw new RangeError('smoothdata: sgolay degree must be a non-negative integer');
  }
  if (n === 0) return [];

  // Uniform full-window boundary mode (matching scipy.signal.savgol_filter / MATLAB sgolay)
  const wInt = Math.max(1, Math.round(win.span));
  const useFullBoundary = !hasSamplePoints && win.isScalar && wInt <= n && wInt >= degree + 1;
  const halfBack = Math.floor(wInt / 2);
  const halfFwd = wInt - 1 - halfBack;

  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let lo: number;
    let hi: number;
    if (useFullBoundary) {
      lo = i - halfBack;
      hi = i + halfFwd;
      if (lo < 0) {
        hi -= lo;
        lo = 0;
      } else if (hi >= n) {
        lo -= hi - (n - 1);
        hi = n - 1;
      }
    } else {
      lo = 0;
      hi = -1;
      const ti = t[i];
      for (let j = 0; j < n; j++) {
        const inside = win.isScalar
          ? t[j] >= ti - win.kb && t[j] < ti + win.kf
          : t[j] >= ti - win.kb && t[j] <= ti + win.kf;
        if (inside) {
          if (hi < lo) lo = j;
          hi = j;
        }
      }
    }

    const pts: number[] = [];
    let sawNaN = false;
    for (let j = lo; j <= hi; j++) {
      if (Number.isNaN(a[j])) {
        if (!omitNaN) {
          sawNaN = true;
          break;
        }
        continue;
      }
      pts.push(j);
    }
    if (sawNaN || pts.length === 0) {
      out[i] = NaN;
      continue;
    }
    const effDeg = Math.min(degree, pts.length - 1);
    const ti = t[i];
    let maxD = 0;
    for (let m = 0; m < pts.length; m++) {
      const d = Math.abs(t[pts[m]] - ti);
      if (d > maxD) maxD = d;
    }
    const scale = maxD > 0 ? maxD : 1;
    const pCols = effDeg + 1;
    const A: number[][] = new Array(pts.length);
    const b = new Array<number>(pts.length);
    for (let m = 0; m < pts.length; m++) {
      const u = (t[pts[m]] - ti) / scale;
      const row = new Array<number>(pCols);
      row[0] = 1;
      for (let d = 1; d < pCols; d++) row[d] = row[d - 1] * u;
      A[m] = row;
      b[m] = a[pts[m]];
    }
    const coeffs = solveDetrendLeastSquaresQR(A, b);
    out[i] = coeffs[0];
  }
  return out;
}

/**
 * Smooth noisy 1-D data using a selectable smoothing filter (`smoothdata`,
 * MATLAB R2026b parity).
 *
 * Supported methods:
 * - `'movmean'` (default): moving average
 * - `'movmedian'`: moving median
 * - `'gaussian'`: Gaussian-weighted moving average (`alpha = 2.5`)
 * - `'lowess'` / `'loess'`: local linear / quadratic regression with tricube weights
 * - `'rlowess'` / `'rloess'`: robust `'lowess'` / `'loess'` (5 bisquare iterations)
 * - `'sgolay'`: Savitzky-Golay polynomial filter (default `degree = 2`)
 *
 * Defaults to `'omitnan'` (MATLAB convention).
 *
 * @param x - Input numeric vector or matrix vector.
 * @param method - Smoothing method (default `'movmean'`).
 * @param window - Window width (positive scalar or `[kb, kf]`; auto-selected if omitted).
 * @param opts - Optional {@link SmoothDataOptions}.
 * @returns Smoothed array of the same length as `x`.
 * @throws TypeError if `method` is unknown or inputs are invalid.
 * @throws RangeError if `window`, `degree`, or `samplePoints` are out of range.
 */
export function smoothdata(
  x: Vec | VectorMatrix,
  method: SmoothDataMethod = 'movmean',
  window?: MovWindowSpec,
  opts?: SmoothDataOptions
): number[] {
  const a = numberVector('smoothdata', x);
  const n = a.length;
  const omitNaN = parseSmoothOmitNaN('smoothdata', opts);
  const nanFlag: MovNanFlag = omitNaN ? 'omitnan' : 'includenan';

  if (n === 0) return [];

  let t: number[];
  const hasSp = opts?.samplePoints !== undefined;
  if (opts?.samplePoints !== undefined) {
    if (opts.samplePoints.length !== n) {
      throw new RangeError('smoothdata: samplePoints must have the same length as x');
    }
    t = Array.from(opts.samplePoints);
    for (let i = 1; i < n; i++) {
      if (!(t[i] > t[i - 1])) {
        throw new RangeError('smoothdata: samplePoints must be strictly increasing');
      }
    }
  } else {
    t = Array.from({ length: n }, (_, i) => i);
  }

  const resolvedWin = resolveWindowHalf('smoothdata', n, window);
  const winArg: MovWindowSpec = window ?? resolvedWin.span;

  if (method === 'movmean') {
    return movmean(a, winArg, { nanFlag, samplePoints: opts?.samplePoints });
  }
  if (method === 'movmedian') {
    return movmedian(a, winArg, { nanFlag, samplePoints: opts?.samplePoints });
  }
  if (method === 'gaussian') {
    return smoothGaussian1D(a, t, resolvedWin, omitNaN);
  }
  if (method === 'lowess') {
    return smoothLoess1D(a, t, resolvedWin, 1, false, omitNaN);
  }
  if (method === 'loess') {
    return smoothLoess1D(a, t, resolvedWin, 2, false, omitNaN);
  }
  if (method === 'rlowess') {
    return smoothLoess1D(a, t, resolvedWin, 1, true, omitNaN);
  }
  if (method === 'rloess') {
    return smoothLoess1D(a, t, resolvedWin, 2, true, omitNaN);
  }
  if (method === 'sgolay') {
    return smoothSgolay1D(a, t, resolvedWin, opts?.degree ?? 2, omitNaN, hasSp);
  }
  throw new TypeError(`smoothdata: unknown method "${String(method)}"`);
}

function validateMatrix2D(fnName: string, A: readonly (readonly number[])[]): number[][] {
  if (!Array.isArray(A)) {
    throw new TypeError(`${fnName}: input must be a 2-D array of numbers`);
  }
  if (A.length === 0) return [];
  const cols = Array.isArray(A[0]) ? A[0].length : -1;
  if (cols < 0) throw new TypeError(`${fnName}: input must be a 2-D array of numbers`);
  const out: number[][] = new Array(A.length);
  for (let r = 0; r < A.length; r++) {
    const row = A[r];
    if (!Array.isArray(row) || row.length !== cols) {
      throw new RangeError(`${fnName}: all rows of 2-D input must have equal length`);
    }
    const copy = new Array<number>(cols);
    for (let c = 0; c < cols; c++) {
      if (typeof row[c] !== 'number') {
        throw new TypeError(`${fnName}: matrix elements must be numbers`);
      }
      copy[c] = row[c];
    }
    out[r] = copy;
  }
  return out;
}

/**
 * Smooth noisy 2-D matrix data (`smoothdata2`, MATLAB R2026b parity).
 *
 * Accepts a single smoothing method for true 2-D windowing (`'movmean'`,
 * `'movmedian'`, `'gaussian'`, `'lowess'`, `'loess'`, `'rlowess'`, `'rloess'`,
 * `'sgolay'`) or a `[rowMethod, colMethod]` pair for separable per-axis smoothing.
 *
 * @param A - 2-D numeric matrix (`rows x cols`).
 * @param method - Smoothing method or `[rowMethod, colMethod]` pair (default `'movmean'`).
 * @param window - Scalar window width or `[rowWindow, colWindow]` pair.
 * @param opts - Optional {@link SmoothData2Options}.
 * @returns Smoothed 2-D matrix of the same shape as `A`.
 * @throws TypeError if `A` is not a valid 2-D numeric array or `method` is unknown.
 */
export function smoothdata2(
  A: readonly (readonly number[])[],
  method: SmoothDataMethod | readonly [SmoothDataMethod, SmoothDataMethod] = 'movmean',
  window?: number | readonly [number, number],
  opts?: SmoothData2Options
): number[][] {
  const mat = validateMatrix2D('smoothdata2', A);
  const rows = mat.length;
  if (rows === 0) return [];
  const cols = mat[0].length;
  if (cols === 0) return mat.map(() => []);

  const omitNaN = parseSmoothOmitNaN('smoothdata2', opts);
  const nanFlag: MovNanFlag = omitNaN ? 'omitnan' : 'includenan';

  const wRow =
    typeof window === 'number' ? window : Array.isArray(window) ? window[0] : autoWindow1D(rows);
  const wCol =
    typeof window === 'number' ? window : Array.isArray(window) ? window[1] : autoWindow1D(cols);

  if (!(wRow > 0) || !Number.isFinite(wRow) || !(wCol > 0) || !Number.isFinite(wCol)) {
    throw new RangeError('smoothdata2: window widths must be positive finite numbers');
  }

  // Separable pair [rowMethod, colMethod]: smooth columns (along rows), then rows (along cols)
  if (Array.isArray(method)) {
    const [mRow, mCol] = method;
    const temp: number[][] = Array.from({ length: rows }, () => new Array<number>(cols));
    for (let c = 0; c < cols; c++) {
      const colVec = new Array<number>(rows);
      for (let r = 0; r < rows; r++) colVec[r] = mat[r][c];
      const smoothedCol = smoothdata(colVec, mRow, wRow, {
        degree: opts?.degree,
        nanFlag,
      });
      for (let r = 0; r < rows; r++) temp[r][c] = smoothedCol[r];
    }
    const out: number[][] = new Array(rows);
    for (let r = 0; r < rows; r++) {
      out[r] = smoothdata(temp[r], mCol, wCol, { degree: opts?.degree, nanFlag });
    }
    return out;
  }

  const rBack = Math.floor(wRow / 2);
  const rFwd = Math.max(0, Math.ceil(wRow / 2) - 1);
  const cBack = Math.floor(wCol / 2);
  const cFwd = Math.max(0, Math.ceil(wCol / 2) - 1);

  if (method === 'movmean' || method === 'movmedian' || method === 'gaussian') {
    const sigR = Math.max(wRow / 5, 1e-12);
    const sigC = Math.max(wCol / 5, 1e-12);
    const inv2R = 0.5 / (sigR * sigR);
    const inv2C = 0.5 / (sigC * sigC);
    const out: number[][] = Array.from({ length: rows }, () => new Array<number>(cols));

    for (let r = 0; r < rows; r++) {
      const r0 = Math.max(0, r - rBack);
      const r1 = Math.min(rows - 1, r + rFwd);
      for (let c = 0; c < cols; c++) {
        const c0 = Math.max(0, c - cBack);
        const c1 = Math.min(cols - 1, c + cFwd);

        if (method === 'movmean') {
          let sum = 0;
          let cnt = 0;
          let sawNaN = false;
          for (let i = r0; i <= r1 && !sawNaN; i++) {
            for (let j = c0; j <= c1; j++) {
              const v = mat[i][j];
              if (Number.isNaN(v)) {
                if (!omitNaN) {
                  sawNaN = true;
                  break;
                }
              } else {
                sum += v;
                cnt++;
              }
            }
          }
          out[r][c] = sawNaN || cnt === 0 ? NaN : sum / cnt;
        } else if (method === 'movmedian') {
          const vals: number[] = [];
          let sawNaN = false;
          for (let i = r0; i <= r1 && !sawNaN; i++) {
            for (let j = c0; j <= c1; j++) {
              const v = mat[i][j];
              if (Number.isNaN(v)) {
                if (!omitNaN) {
                  sawNaN = true;
                  break;
                }
              } else {
                vals.push(v);
              }
            }
          }
          if (sawNaN || vals.length === 0) {
            out[r][c] = NaN;
          } else {
            vals.sort((p, q) => p - q);
            out[r][c] = medianOfSorted(vals);
          }
        } else {
          // 2-D Gaussian
          let num = 0;
          let den = 0;
          let sawNaN = false;
          for (let i = r0; i <= r1 && !sawNaN; i++) {
            const dr = i - r;
            const wr = Math.exp(-dr * dr * inv2R);
            for (let j = c0; j <= c1; j++) {
              const v = mat[i][j];
              if (Number.isNaN(v)) {
                if (!omitNaN) {
                  sawNaN = true;
                  break;
                }
                continue;
              }
              const dc = j - c;
              const w = wr * Math.exp(-dc * dc * inv2C);
              num += w * v;
              den += w;
            }
          }
          out[r][c] = sawNaN || den === 0 ? NaN : num / den;
        }
      }
    }
    return out;
  }

  if (
    method === 'lowess' ||
    method === 'loess' ||
    method === 'rlowess' ||
    method === 'rloess' ||
    method === 'sgolay'
  ) {
    const degree =
      method === 'lowess' || method === 'rlowess'
        ? 1
        : method === 'sgolay'
          ? (opts?.degree ?? 2)
          : 2;
    if (!Number.isInteger(degree) || degree < 0) {
      throw new RangeError('smoothdata2: sgolay degree must be a non-negative integer');
    }
    const robust = method === 'rlowess' || method === 'rloess';
    const useTricube = method !== 'sgolay';
    const robW: number[][] = Array.from({ length: rows }, () => new Array<number>(cols).fill(1));
    let out: number[][] = Array.from({ length: rows }, () => new Array<number>(cols).fill(NaN));
    const nIter = robust ? 6 : 1;

    // Basis monomials (dr^a * dc^b with a + b <= degree)
    const pairs: [number, number][] = [];
    for (let total = 0; total <= degree; total++) {
      for (let a = total; a >= 0; a--) pairs.push([a, total - a]);
    }
    const pCols = pairs.length;
    const normR = Math.max(wRow / 2, 1);
    const normC = Math.max(wCol / 2, 1);

    for (let iter = 0; iter < nIter; iter++) {
      const nextOut: number[][] = Array.from({ length: rows }, () => new Array<number>(cols));
      for (let r = 0; r < rows; r++) {
        const r0 = Math.max(0, r - rBack);
        const r1 = Math.min(rows - 1, r + rFwd);
        for (let c = 0; c < cols; c++) {
          const c0 = Math.max(0, c - cBack);
          const c1 = Math.min(cols - 1, c + cFwd);

          const design: number[][] = [];
          const rhs: number[] = [];
          let sawNaN = false;

          let maxRad = 0;
          if (useTricube) {
            for (let i = r0; i <= r1; i++) {
              for (let j = c0; j <= c1; j++) {
                const rad = Math.hypot((i - r) / normR, (j - c) / normC);
                if (rad > maxRad) maxRad = rad;
              }
            }
          }
          const radScale = maxRad > 0 ? maxRad * 1.0001 : 1;

          for (let i = r0; i <= r1 && !sawNaN; i++) {
            for (let j = c0; j <= c1; j++) {
              const v = mat[i][j];
              if (Number.isNaN(v)) {
                if (!omitNaN) {
                  sawNaN = true;
                  break;
                }
                continue;
              }
              const dr = (i - r) / normR;
              const dc = (j - c) / normC;
              let w = robW[i][j];
              if (useTricube) {
                const u = Math.hypot(dr, dc) / radScale;
                const t3 = 1 - u * u * u;
                w *= t3 > 0 ? t3 * t3 * t3 : 0;
              }
              if (w <= 0) continue;
              const sw = Math.sqrt(w);
              const row = new Array<number>(pCols);
              for (let k = 0; k < pCols; k++) {
                row[k] = sw * Math.pow(dr, pairs[k][0]) * Math.pow(dc, pairs[k][1]);
              }
              design.push(row);
              rhs.push(sw * v);
            }
          }

          if (sawNaN || design.length === 0) {
            nextOut[r][c] = NaN;
          } else if (design.length < pCols) {
            let num = 0;
            let den = 0;
            for (let m = 0; m < design.length; m++) {
              const w = design[m][0] * design[m][0];
              num += w * (rhs[m] / design[m][0]);
              den += w;
            }
            nextOut[r][c] = den > 0 ? num / den : NaN;
          } else {
            nextOut[r][c] = solveDetrendLeastSquaresQR(design, rhs)[0];
          }
        }
      }
      out = nextOut;

      if (robust && iter < nIter - 1) {
        const absRes: number[] = [];
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (!Number.isNaN(mat[r][c]) && !Number.isNaN(out[r][c])) {
              absRes.push(Math.abs(mat[r][c] - out[r][c]));
            }
          }
        }
        absRes.sort((p, q) => p - q);
        const s = medianOfSorted(absRes);
        if (!(s > 0)) break;
        const denom = 6 * s;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (Number.isNaN(mat[r][c]) || Number.isNaN(out[r][c])) {
              robW[r][c] = 0;
            } else {
              const u = Math.abs(mat[r][c] - out[r][c]) / denom;
              robW[r][c] = u < 1 ? (1 - u * u) * (1 - u * u) : 0;
            }
          }
        }
      }
    }
    return out;
  }

  throw new TypeError(`smoothdata2: unknown method "${String(method)}"`);
}

// ============================================================================
// Trend-Seasonal Decomposition (trenddecomp — SSA and STL)
// ============================================================================

/** Diagonal averaging (Hankelization) of rank-1 matrix `s * u * v^T` into a length-n vector. */
function hankelizeRank1(
  u: readonly number[],
  v: readonly number[],
  s: number,
  n: number
): number[] {
  const L = u.length;
  const K = v.length;
  const out = new Array<number>(n).fill(0);
  const counts = new Int32Array(n);
  for (let i = 0; i < L; i++) {
    const sui = s * u[i];
    for (let j = 0; j < K; j++) {
      const idx = i + j;
      out[idx] += sui * v[j];
      counts[idx]++;
    }
  }
  for (let k = 0; k < n; k++) {
    if (counts[k] > 0) out[k] /= counts[k];
  }
  return out;
}

/** Dominant discrete frequency bin and low-frequency energy share of `u`. */
function spectralSignature(u: readonly number[]): {
  peakFreq: number;
  lowFreqRatio: number;
  dcRatio: number;
} {
  const L = u.length;
  const half = Math.floor(L / 2);
  let totalPower = 0;
  let lowPower = 0;
  let dcPower = 0;
  let peakPower = -1;
  let peakFreq = 0;

  for (let k = 0; k <= half; k++) {
    let re = 0;
    let im = 0;
    const angStep = (-2 * Math.PI * k) / L;
    for (let j = 0; j < L; j++) {
      const ang = angStep * j;
      re += u[j] * Math.cos(ang);
      im += u[j] * Math.sin(ang);
    }
    const pwr = (re * re + im * im) * (k === 0 || (L % 2 === 0 && k === half) ? 1 : 2);
    totalPower += pwr;
    if (k === 0) dcPower += pwr;
    if (k <= 1) lowPower += pwr;
    if (pwr > peakPower) {
      peakPower = pwr;
      peakFreq = k;
    }
  }
  return {
    peakFreq,
    lowFreqRatio: totalPower > 0 ? lowPower / totalPower : 1,
    dcRatio: totalPower > 0 ? dcPower / totalPower : 1,
  };
}

function trendDecompSSA(a: readonly number[], opts?: TrendDecompOptions): TrendDecompResult {
  const n = a.length;
  if (n < 4) {
    return {
      longTerm: a.slice(),
      seasonal: [],
      remainder: new Array<number>(n).fill(0),
    };
  }

  const maxL = Math.floor(n / 2);
  const L = opts?.windowLength ?? maxL;
  if (!Number.isInteger(L) || L < 2 || L > maxL) {
    throw new RangeError(`trenddecomp: windowLength must be an integer in [2, ${maxL}]`);
  }
  const K = n - L + 1;
  const maxSeasonal = opts?.maxNumSeasonal ?? 1;
  if (!Number.isInteger(maxSeasonal) || maxSeasonal < 0) {
    throw new RangeError('trenddecomp: maxNumSeasonal must be a non-negative integer');
  }

  // Build L x K trajectory Hankel matrix
  const X: number[][] = Array.from({ length: L }, (_, i) =>
    Array.from({ length: K }, (_, j) => a[i + j])
  );
  const { U, S, V } = svd(X);
  const rCount = S.length;

  // Reconstruct elementary series and inspect spectral signatures
  const elems: number[][] = new Array(rCount);
  const sigs: { peakFreq: number; lowFreqRatio: number; dcRatio: number }[] = new Array(rCount);
  for (let r = 0; r < rCount; r++) {
    const ur = new Array<number>(L);
    for (let i = 0; i < L; i++) ur[i] = U[i][r];
    const vr = new Array<number>(K);
    for (let j = 0; j < K; j++) vr[j] = V[j][r];
    elems[r] = hankelizeRank1(ur, vr, S[r], n);
    sigs[r] = spectralSignature(ur);
  }

  const used = new Uint8Array(rCount);
  const seasonal: number[][] = [];

  // First identify oscillatory seasonal pairs (adjacent equal-frequency non-DC singular vectors
  // with comparable singular values — classic SSA harmonic pair criterion)
  for (let r = 0; r < rCount && seasonal.length < maxSeasonal; r++) {
    if (used[r] === 1 || sigs[r].peakFreq === 0 || sigs[r].dcRatio > 0.35) continue;
    if (S[r] < 0.01 * S[0]) break;
    let partner = -1;
    for (let q = r + 1; q < Math.min(rCount, r + 4); q++) {
      if (used[q] === 1) continue;
      if (
        sigs[q].peakFreq > 0 &&
        sigs[q].dcRatio <= 0.35 &&
        Math.abs(sigs[q].peakFreq - sigs[r].peakFreq) <= 1 &&
        S[q] >= 0.7 * S[r]
      ) {
        partner = q;
        break;
      }
    }
    if (partner >= 0) {
      const comp = new Array<number>(n).fill(0);
      used[r] = 1;
      used[partner] = 1;
      for (let i = 0; i < n; i++) comp[i] = elems[r][i] + elems[partner][i];
      seasonal.push(comp);
    }
  }

  // Remaining low-frequency components (DC / linear ramp) form the long-term trend
  const longTerm = new Array<number>(n).fill(0);
  for (let r = 0; r < rCount; r++) {
    if (used[r] === 1) continue;
    if ((sigs[r].lowFreqRatio >= 0.5 || sigs[r].peakFreq <= 1) && S[r] >= 0.01 * S[0]) {
      used[r] = 1;
      for (let i = 0; i < n; i++) longTerm[i] += elems[r][i];
    }
  }

  // Exact additive remainder: a - longTerm - sum(seasonal)
  const remainder = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let sSum = 0;
    for (let s = 0; s < seasonal.length; s++) sSum += seasonal[s][i];
    remainder[i] = a[i] - longTerm[i] - sSum;
  }

  return { longTerm, seasonal, remainder };
}

/** Auto-detect a dominant integer period in `[2, floor(n/2)]` via detrended autocorrelation. */
function estimateDominantPeriod(a: readonly number[]): number {
  const n = a.length;
  const maxLag = Math.floor(n / 2);
  if (maxLag < 2) return 2;
  // Remove linear trend first
  let mt = (n - 1) / 2;
  let my = 0;
  for (let i = 0; i < n; i++) my += a[i];
  my /= n;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < n; i++) {
    const dt = i - mt;
    sxy += dt * (a[i] - my);
    sxx += dt * dt;
  }
  const slope = sxx > 0 ? sxy / sxx : 0;
  const res = a.map((v, i) => v - (my + slope * (i - mt)));

  let c0 = 0;
  for (let i = 0; i < n; i++) c0 += res[i] * res[i];
  if (c0 === 0) return Math.min(4, maxLag);

  const acf = new Array<number>(maxLag + 1).fill(0);
  for (let lag = 0; lag <= maxLag; lag++) {
    let ck = 0;
    for (let i = 0; i < n - lag; i++) ck += res[i] * res[i + lag];
    acf[lag] = ck / c0;
  }

  let bestLag = 2;
  let bestVal = -Infinity;
  for (let lag = 2; lag < maxLag; lag++) {
    if (acf[lag] > acf[lag - 1] && acf[lag] >= acf[lag + 1] && acf[lag] > bestVal) {
      bestVal = acf[lag];
      bestLag = lag;
    }
  }
  if (bestVal === -Infinity) {
    for (let lag = 2; lag <= maxLag; lag++) {
      if (acf[lag] > bestVal) {
        bestVal = acf[lag];
        bestLag = lag;
      }
    }
  }
  return bestLag;
}

/** Weighted 1-D linear Loess at arbitrary query positions for STL. */
function weightedLoessLinear(
  xs: readonly number[],
  ys: readonly number[],
  ws: readonly number[],
  q: number,
  evalXs: readonly number[]
): number[] {
  const m = xs.length;
  const k = Math.min(m, Math.max(2, q));
  const out = new Array<number>(evalXs.length);

  for (let ei = 0; ei < evalXs.length; ei++) {
    const x0 = evalXs[ei];
    const order = Array.from({ length: m }, (_, i) => ({ idx: i, dist: Math.abs(xs[i] - x0) }));
    order.sort((p, q2) => p.dist - q2.dist || p.idx - q2.idx);
    const chosen = order.slice(0, k);
    let maxDist = chosen[chosen.length - 1].dist;
    if (q > m) {
      // Cleveland extension for q > m
      maxDist = maxDist * (q / m);
    }
    const scale = maxDist > 0 ? maxDist * 1.0001 : 1;

    let sw = 0;
    let swx = 0;
    let swy = 0;
    let swxx = 0;
    let swxy = 0;
    for (let j = 0; j < chosen.length; j++) {
      const idx = chosen[j].idx;
      const u = chosen[j].dist / scale;
      const t3 = 1 - u * u * u;
      const w = (t3 > 0 ? t3 * t3 * t3 : 0) * ws[idx];
      if (w <= 0) continue;
      const dx = xs[idx] - x0;
      const y = ys[idx];
      sw += w;
      swx += w * dx;
      swy += w * y;
      swxx += w * dx * dx;
      swxy += w * dx * y;
    }
    if (sw === 0) {
      out[ei] = ys[chosen[0].idx];
      continue;
    }
    const det = sw * swxx - swx * swx;
    if (Math.abs(det) < 1e-14 * sw * (swxx + 1)) {
      out[ei] = swy / sw;
    } else {
      // Intercept at dx = 0
      out[ei] = (swxx * swy - swx * swxy) / det;
    }
  }
  return out;
}

/** Simple moving average of length `w` returning length `n - w + 1` (valid convolution). */
function validMA(x: readonly number[], w: number): number[] {
  const out = new Array<number>(x.length - w + 1);
  let sum = 0;
  for (let i = 0; i < x.length; i++) {
    sum += x[i];
    if (i >= w) sum -= x[i - w];
    if (i >= w - 1) out[i - w + 1] = sum / w;
  }
  return out;
}

function stlSinglePeriod(
  y: readonly number[],
  period: number,
  opts?: TrendDecompOptions
): { trend: number[]; seasonal: number[]; remainder: number[] } {
  const n = y.length;
  const nsRaw = opts?.seasonalWindow ?? 7;
  const ns = nsRaw % 2 === 0 ? nsRaw + 1 : Math.max(3, nsRaw);
  const ntDefault = Math.ceil((1.5 * period) / (1 - 1.5 / ns));
  const ntRaw = opts?.trendWindow ?? ntDefault;
  const nt = ntRaw % 2 === 0 ? ntRaw + 1 : Math.max(3, ntRaw);
  const nl = period % 2 === 0 ? period + 1 : period;
  const nInner = opts?.innerIterations ?? 2;
  const nOuter = opts?.robust ? (opts.outerIterations ?? 5) : 0;

  let trend = new Array<number>(n).fill(0);
  let seasonal = new Array<number>(n).fill(0);
  const robW = new Array<number>(n).fill(1);
  const allIdx = Array.from({ length: n }, (_, i) => i);

  for (let outer = 0; outer <= nOuter; outer++) {
    for (let inner = 0; inner < nInner; inner++) {
      // Step 1: detrend
      const detrended = new Array<number>(n);
      for (let i = 0; i < n; i++) detrended[i] = y[i] - trend[i];

      // Step 2: cycle-subseries smoothing (with 1-cycle extension on both ends)
      const C = new Array<number>(n + 2 * period);
      for (let sub = 0; sub < period; sub++) {
        const subX: number[] = [];
        const subY: number[] = [];
        const subW: number[] = [];
        for (let k = 0; sub + k * period < n; k++) {
          const idx = sub + k * period;
          subX.push(k);
          subY.push(detrended[idx]);
          subW.push(robW[idx]);
        }
        if (subX.length === 0) continue;
        const evalPositions: number[] = [-1, ...subX, subX[subX.length - 1] + 1];
        const smoothed = weightedLoessLinear(subX, subY, subW, ns, evalPositions);
        for (let m = 0; m < evalPositions.length; m++) {
          const cIdx = sub + (evalPositions[m] + 1) * period;
          if (cIdx >= 0 && cIdx < C.length) C[cIdx] = smoothed[m];
        }
      }

      // Step 3: Low-pass filter of C (MA_p -> MA_p -> MA_3 -> Loess(nl))
      const lp1 = validMA(C, period);
      const lp2 = validMA(lp1, period);
      const lp3 = validMA(lp2, 3);
      const lpIdx = Array.from({ length: lp3.length }, (_, i) => i);
      const lpOnes = new Array<number>(lp3.length).fill(1);
      const L = weightedLoessLinear(lpIdx, lp3, lpOnes, nl, lpIdx);

      // Step 4: seasonal = C[period..period+n-1] - L
      for (let i = 0; i < n; i++) {
        seasonal[i] = C[i + period] - (i < L.length ? L[i] : 0);
      }

      // Step 5 & 6: deseasonalize & trend smooth
      const deseason = new Array<number>(n);
      for (let i = 0; i < n; i++) deseason[i] = y[i] - seasonal[i];
      trend = weightedLoessLinear(allIdx, deseason, robW, nt, allIdx);
    }

    if (outer < nOuter) {
      const absR = new Array<number>(n);
      for (let i = 0; i < n; i++) absR[i] = Math.abs(y[i] - trend[i] - seasonal[i]);
      const sortedR = absR.slice().sort((p, q) => p - q);
      const h = 6 * medianOfSorted(sortedR);
      if (!(h > 0)) break;
      for (let i = 0; i < n; i++) {
        const u = absR[i] / h;
        robW[i] = u < 1 ? (1 - u * u) * (1 - u * u) : 0;
      }
    }
  }

  const remainder = new Array<number>(n);
  for (let i = 0; i < n; i++) remainder[i] = y[i] - trend[i] - seasonal[i];
  return { trend, seasonal, remainder };
}

function trendDecompSTL(a: readonly number[], opts?: TrendDecompOptions): TrendDecompResult {
  const n = a.length;
  if (n < 4) {
    return {
      longTerm: a.slice(),
      seasonal: [],
      remainder: new Array<number>(n).fill(0),
    };
  }
  const periods: number[] =
    opts?.period === undefined
      ? [estimateDominantPeriod(a)]
      : typeof opts.period === 'number'
        ? [opts.period]
        : Array.from(opts.period);

  for (const p of periods) {
    if (!Number.isInteger(p) || p < 2 || p >= n) {
      throw new RangeError(`trenddecomp: STL period must be an integer in [2, ${n - 1}]`);
    }
  }

  const seasonalList: number[][] = [];
  let residualInput = a.slice();
  let lastTrend = new Array<number>(n).fill(0);

  for (let pi = 0; pi < periods.length; pi++) {
    const res = stlSinglePeriod(residualInput, periods[pi], opts);
    seasonalList.push(res.seasonal);
    lastTrend = res.trend;
    // Remove extracted seasonal component before next period (MSTL style)
    residualInput = residualInput.map((v, i) => v - res.seasonal[i]);
  }

  const remainder = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let sSum = 0;
    for (let s = 0; s < seasonalList.length; s++) sSum += seasonalList[s][i];
    remainder[i] = a[i] - lastTrend[i] - sSum;
  }

  return { longTerm: lastTrend, seasonal: seasonalList, remainder };
}

/**
 * Decompose a time series into additive long-term trend, seasonal/oscillatory
 * component(s), and remainder (`trenddecomp`, MATLAB R2026b parity).
 *
 * Supports:
 * - `'ssa'` (default): Singular Spectrum Analysis via trajectory-matrix SVD and
 *   anti-diagonal Hankelization.
 * - `'stl'`: Seasonal-Trend decomposition using Loess (Cleveland et al., 1990),
 *   supporting one or multiple seasonal periods and optional bisquare robustness.
 *
 * Always satisfies exact additive reconstruction:
 * `longTerm[i] + sum(seasonal[k][i]) + remainder[i] === x[i]`.
 *
 * @param x - Input numeric series (must be finite; NaNs throw `RangeError`).
 * @param method - Decomposition method: `'ssa'` (default) or `'stl'`.
 * @param opts - Optional {@link TrendDecompOptions}.
 * @returns `{ longTerm, seasonal, remainder }`.
 * @throws TypeError if `method` is unknown.
 * @throws RangeError if `x` contains NaN/Infinity or options are out of range.
 */
export function trenddecomp(
  x: Vec | VectorMatrix,
  method: TrendDecompMethod = 'ssa',
  opts?: TrendDecompOptions
): TrendDecompResult {
  const a = numberVector('trenddecomp', x);
  for (let i = 0; i < a.length; i++) {
    if (!Number.isFinite(a[i])) {
      throw new RangeError('trenddecomp: input must contain only finite numbers');
    }
  }
  if (method === 'ssa') return trendDecompSSA(a, opts);
  if (method === 'stl') return trendDecompSTL(a, opts);
  throw new TypeError(`trenddecomp: unknown method "${String(method)}"`);
}
