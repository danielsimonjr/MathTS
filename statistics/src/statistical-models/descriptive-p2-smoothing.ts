/**
 * Descriptive statistics completion part 2 — design matrices, kernel & Friedman smoothers,
 * linear prediction, MeanShift clustering, and spatial point-pattern / Kriging statistics.
 *
 * Covers #1684 (`STAT-4-p2`) rows:
 * 11 (`DesignMatrix`), 25 (`HistogramPointDensity`), 32 (`ksmooth`), 44 (`MeanShift`),
 * 48 (`NearestNeighborG`), 53 (`PairCorrelationG`), 60 (`predict`), 78 (`SmoothPointDensity`),
 * 82 (`SpatialEstimate`), 83 (`SpatialEstimatorFunction`), 84 (`SpatialJ`), 89 (`supsmooth`).
 *
 * @packageDocumentation
 */
import { hasNaN, numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';

/** Accepted 1-D numeric sequence. */
export type SmoothNumericSeq = readonly number[] | Float64Array | VectorMatrix;

/** Accepted point cloud (1-D array of scalars or `N x D` array of coordinates). */
export type SpatialPointCloud =
  readonly number[] | Float64Array | readonly (readonly number[] | Float64Array)[];

function isPlainObject(v: unknown): v is object {
  return v !== null && typeof v === 'object' && !Array.isArray(v) && !ArrayBuffer.isView(v);
}

function assertAllowedKeys(fn: string, obj: object, allowed: ReadonlySet<string>): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) throw new TypeError(`${fn}: unknown option "${key}"`);
  }
}

function isDesignBasisArray(v: unknown): v is readonly DesignBasisTerm[] {
  return Array.isArray(v);
}

function normalizePoints(fn: string, pts: SpatialPointCloud): number[][] {
  if (pts instanceof Float64Array) {
    if (pts.length === 0) throw new RangeError(`${fn}: point cloud must be non-empty`);
    return Array.from(pts, (v) => [v]);
  }
  if (!Array.isArray(pts) || pts.length === 0) {
    throw new RangeError(`${fn}: point cloud must be non-empty`);
  }
  const first = pts[0];
  if (typeof first === 'number') {
    const v = numberVector(fn, pts as readonly number[]);
    return v.map((x) => [x]);
  }
  const rows = (pts as readonly (readonly number[] | Float64Array)[]).map((r, i) =>
    numberVector(`${fn} point ${i}`, r)
  );
  const d = rows[0].length;
  if (d === 0) throw new RangeError(`${fn}: point dimension must be positive`);
  for (let i = 1; i < rows.length; i++) {
    if (rows[i].length !== d) {
      throw new RangeError(`${fn}: all points must have equal dimension`);
    }
  }
  return rows;
}

function euclidDist(a: readonly number[], b: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    s += d * d;
  }
  return Math.sqrt(s);
}

function solveLinearSystem(A: number[][], b: number[]): number[] {
  const n = A.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    let best = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r][col]);
      if (v > best) {
        best = v;
        pivot = r;
      }
    }
    if (best < 1e-14) {
      // Tiny diagonal regularization for numerical stability on near-singular Kriging systems
      M[col][col] += 1e-10;
    } else if (pivot !== col) {
      const tmp = M[col];
      M[col] = M[pivot];
      M[pivot] = tmp;
    }
    const diag = M[col][col];
    for (let j = col; j <= n; j++) M[col][j] /= diag;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = M[r][col];
      if (f !== 0) {
        for (let j = col; j <= n; j++) M[r][j] -= f * M[col][j];
      }
    }
  }
  return M.map((row) => row[n]);
}

function boundingBox(pts: readonly (readonly number[])[]): [number, number][] {
  const d = pts[0].length;
  const bounds: [number, number][] = Array.from({ length: d }, () => [Infinity, -Infinity]);
  for (const p of pts) {
    for (let j = 0; j < d; j++) {
      if (p[j] < bounds[j][0]) bounds[j][0] = p[j];
      if (p[j] > bounds[j][1]) bounds[j][1] = p[j];
    }
  }
  return bounds;
}

// ============================================================================
// Row 11: DesignMatrix (Wolfram parity)
// ============================================================================

/** Basis specification entry for {@link DesignMatrix}. */
export type DesignBasisTerm =
  | ((row: readonly number[]) => number)
  | { kind: 'constant' }
  | { kind: 'column'; index: number; power?: number }
  | { kind: 'interaction'; indices: readonly number[] };

/** Options for {@link DesignMatrix}. */
export interface DesignMatrixBasisOptions {
  /** Prepend a leading column of `1`s (default `true` when no explicit basis functions are given). */
  includeIntercept?: boolean;
  /** Polynomial degree when constructing a polynomial design matrix from raw predictors. */
  degree?: number;
}

const DESIGN_MATRIX_KEYS: ReadonlySet<string> = new Set(['includeIntercept', 'degree']);

/**
 * Construct a regression design matrix by evaluating basis functions on observation rows
 * (Wolfram `DesignMatrix`).
 *
 * Supports:
 * - `DesignMatrix(data, basisFuncs)` with custom basis functions `(row) => number` or descriptors
 * - `DesignMatrix(data, opts)` with `{ includeIntercept, degree }` for polynomial/linear design matrices
 *
 * @param data - 1-D predictor vector or `N x P` predictor matrix
 * @param basisOrOpts - Array of basis functions/terms or {@link DesignMatrixBasisOptions}
 * @returns `N x M` numeric design matrix
 */
export function DesignMatrix(
  data: SpatialPointCloud,
  basisOrOpts?: readonly DesignBasisTerm[] | DesignMatrixBasisOptions
): number[][] {
  const rows = normalizePoints('DesignMatrix', data);
  if (isDesignBasisArray(basisOrOpts)) {
    const terms = basisOrOpts;
    if (terms.length === 0) throw new RangeError('DesignMatrix: basis list must be non-empty');
    return rows.map((row) =>
      terms.map((term) => {
        if (typeof term === 'function') return term(row);
        if (isPlainObject(term)) {
          if (term.kind === 'constant') return 1;
          if (term.kind === 'column') {
            const idx = term.index;
            if (!Number.isInteger(idx) || idx < 0 || idx >= row.length) {
              throw new RangeError(`DesignMatrix: column index ${idx} out of range`);
            }
            return Math.pow(row[idx], term.power ?? 1);
          }
          if (term.kind === 'interaction') {
            let prod = 1;
            for (const idx of term.indices) {
              if (!Number.isInteger(idx) || idx < 0 || idx >= row.length) {
                throw new RangeError(`DesignMatrix: interaction index ${idx} out of range`);
              }
              prod *= row[idx];
            }
            return prod;
          }
        }
        throw new TypeError('DesignMatrix: invalid basis term');
      })
    );
  }

  let includeIntercept = true;
  let degree = 1;
  if (basisOrOpts !== undefined) {
    if (!isPlainObject(basisOrOpts)) {
      throw new TypeError('DesignMatrix: second argument must be a basis array or options object');
    }
    assertAllowedKeys('DesignMatrix', basisOrOpts, DESIGN_MATRIX_KEYS);
    if (basisOrOpts.includeIntercept !== undefined) includeIntercept = basisOrOpts.includeIntercept;
    if (basisOrOpts.degree !== undefined) {
      if (!Number.isInteger(basisOrOpts.degree) || basisOrOpts.degree < 0) {
        throw new RangeError('DesignMatrix: degree must be a non-negative integer');
      }
      degree = basisOrOpts.degree;
    }
  }

  return rows.map((row) => {
    const out: number[] = [];
    if (includeIntercept) out.push(1);
    for (let d = 1; d <= degree; d++) {
      for (let j = 0; j < row.length; j++) {
        out.push(Math.pow(row[j], d));
      }
    }
    return out;
  });
}

// ============================================================================
// Row 32: ksmooth (Mathcad Gaussian Nadaraya-Watson kernel smoother)
// ============================================================================

/** Options for {@link ksmooth}. */
export interface KSmoothOptions {
  /**
   * Apply PTC Mathcad Prime's quartile bandwidth scaling (`sigma = 0.37 * b`, default `true`);
   * set `false` to use `sigma = b` directly.
   */
  mathcadScale?: boolean;
  /** Evaluation points (defaults to `vx`). */
  evalPoints?: readonly number[] | Float64Array;
}

const KSMOOTH_KEYS: ReadonlySet<string> = new Set(['mathcadScale', 'evalPoints']);

/**
 * Gaussian Nadaraya-Watson kernel smoother (Mathcad `ksmooth(vx, vy, b)`).
 *
 * Uses Mathcad's standard Gaussian kernel with standard deviation `0.37 * b` by default
 * (matching PTC Mathcad Prime's `ksmooth` definition where the kernel quartiles are at `+/- 0.25 b`).
 *
 * @param vx - Predictor vector `x`
 * @param vy - Response vector `y` of the same length as `vx`
 * @param bandwidth - Positive smoothing bandwidth `b`
 * @param opts - Optional `{ mathcadScale, evalPoints }`
 * @returns Smoothed response values at `evalPoints` (default `vx`)
 */
export function ksmooth(
  vx: SmoothNumericSeq,
  vy: SmoothNumericSeq,
  bandwidth: number,
  opts?: KSmoothOptions
): number[] {
  if (typeof bandwidth !== 'number' || !Number.isFinite(bandwidth) || bandwidth <= 0) {
    throw new RangeError(
      `ksmooth: bandwidth must be positive and finite (got ${String(bandwidth)})`
    );
  }
  let mathcadScale = true;
  let evalPoints: number[] | undefined;
  if (opts !== undefined) {
    if (!isPlainObject(opts)) throw new TypeError('ksmooth: options must be a plain object');
    assertAllowedKeys('ksmooth', opts, KSMOOTH_KEYS);
    if (opts.mathcadScale !== undefined) mathcadScale = opts.mathcadScale;
    if (opts.evalPoints !== undefined)
      evalPoints = numberVector('ksmooth evalPoints', opts.evalPoints);
  }
  const x = numberVector('ksmooth vx', vx);
  const y = numberVector('ksmooth vy', vy);
  if (x.length !== y.length) {
    throw new RangeError(`ksmooth: vx (${x.length}) and vy (${y.length}) must have equal length`);
  }
  if (x.length === 0) throw new RangeError('ksmooth: inputs must be non-empty');
  if (hasNaN(x) || hasNaN(y)) return (evalPoints ?? x).map(() => NaN);

  const sigma = mathcadScale ? 0.37 * bandwidth : bandwidth;
  const inv2s2 = 1 / (2 * sigma * sigma);
  const query = evalPoints ?? x;

  return query.map((xq) => {
    let wSum = 0;
    let wySum = 0;
    for (let i = 0; i < x.length; i++) {
      const d = xq - x[i];
      const w = Math.exp(-d * d * inv2s2);
      wSum += w;
      wySum += w * y[i];
    }
    return wSum === 0 ? NaN : wySum / wSum;
  });
}

// ============================================================================
// Row 89: supsmooth (Mathcad / Friedman 1984 SuperSmoother)
// ============================================================================

/** Options for {@link supsmooth}. */
export interface SupSmoothOptions {
  /** Bass tone enhancement parameter in `[0, 10]` (default `0`, Friedman's default). */
  bass?: number;
  /** Fixed span in `(0, 1]` overriding cross-validated span selection. */
  span?: number;
}

const SUPSMOOTH_KEYS: ReadonlySet<string> = new Set(['bass', 'span']);

function runningLinearSmooth(
  xs: readonly number[],
  ys: readonly number[],
  span: number
): { fit: Float64Array; cvResiduals: Float64Array } {
  const n = xs.length;
  const k = Math.max(3, Math.min(n, Math.round(span * n)));
  const half = Math.floor(k / 2);
  const fit = new Float64Array(n);
  const cvResiduals = new Float64Array(n);

  for (let i = 0; i < n; i++) {
    let lo = Math.max(0, i - half);
    let hi = lo + k - 1;
    if (hi >= n) {
      hi = n - 1;
      lo = Math.max(0, hi - k + 1);
    }
    const m = hi - lo + 1;
    let mx = 0;
    let my = 0;
    for (let j = lo; j <= hi; j++) {
      mx += xs[j];
      my += ys[j];
    }
    mx /= m;
    my /= m;
    let sxx = 0;
    let sxy = 0;
    for (let j = lo; j <= hi; j++) {
      const dx = xs[j] - mx;
      sxx += dx * dx;
      sxy += dx * (ys[j] - my);
    }
    const xi = xs[i];
    const slope = sxx > 1e-14 ? sxy / sxx : 0;
    const intercept = my - slope * mx;
    const yHat = intercept + slope * xi;
    fit[i] = yHat;
    // Exact leave-one-out leverage h_ii = 1/m + (x_i - mx)^2 / sxx
    const hii = 1 / m + (sxx > 1e-14 ? ((xi - mx) * (xi - mx)) / sxx : 0);
    const denom = Math.max(1e-6, 1 - hii);
    cvResiduals[i] = Math.abs(ys[i] - yHat) / denom;
  }
  return { fit, cvResiduals };
}

/**
 * Friedman's (1984) SuperSmoother adaptive local linear regression (Mathcad `supsmooth(vx, vy)`).
 *
 * Fits running linear smooths at tweeter (`0.05`), midrange (`0.2`), and woofer (`0.5`) spans,
 * smooths leave-one-out cross-validation residuals at the midrange span, selects the optimal
 * local span, smooths the span curve, and interpolates between the fitted curves.
 *
 * @param vx - Predictor vector `x` (need not be pre-sorted)
 * @param vy - Response vector `y` of the same length as `vx`
 * @param opts - Optional `{ bass, span }`
 * @returns Smoothed response values aligned to the original order of `vx`
 */
export function supsmooth(
  vx: SmoothNumericSeq,
  vy: SmoothNumericSeq,
  opts?: SupSmoothOptions
): number[] {
  let bass = 0;
  let fixedSpan: number | undefined;
  if (opts !== undefined) {
    if (!isPlainObject(opts)) throw new TypeError('supsmooth: options must be a plain object');
    assertAllowedKeys('supsmooth', opts, SUPSMOOTH_KEYS);
    if (opts.bass !== undefined) {
      if (
        typeof opts.bass !== 'number' ||
        !Number.isFinite(opts.bass) ||
        opts.bass < 0 ||
        opts.bass > 10
      ) {
        throw new RangeError('supsmooth: bass must be in [0, 10]');
      }
      bass = opts.bass;
    }
    if (opts.span !== undefined) {
      if (
        typeof opts.span !== 'number' ||
        !Number.isFinite(opts.span) ||
        opts.span <= 0 ||
        opts.span > 1
      ) {
        throw new RangeError('supsmooth: span must be in (0, 1]');
      }
      fixedSpan = opts.span;
    }
  }
  const x = numberVector('supsmooth vx', vx);
  const y = numberVector('supsmooth vy', vy);
  if (x.length !== y.length) {
    throw new RangeError(`supsmooth: vx (${x.length}) and vy (${y.length}) must have equal length`);
  }
  const n = x.length;
  if (n < 3) throw new RangeError('supsmooth: need at least 3 observations');
  if (hasNaN(x) || hasNaN(y)) return x.map(() => NaN);

  const order = Array.from({ length: n }, (_, i) => i).sort((i, j) => x[i] - x[j]);
  const sx = order.map((i) => x[i]);
  const sy = order.map((i) => y[i]);

  let smoothSorted: Float64Array;
  if (fixedSpan !== undefined) {
    smoothSorted = runningLinearSmooth(sx, sy, fixedSpan).fit;
  } else {
    const spans = [0.05, 0.2, 0.5];
    const smooths = spans.map((sp) => runningLinearSmooth(sx, sy, sp));
    const smoothRes = smooths.map(
      (sm) => runningLinearSmooth(sx, Array.from(sm.cvResiduals), 0.2).fit
    );

    const bestSpan = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      let bestIdx = 0;
      let bestVal = smoothRes[0][i];
      for (let s = 1; s < 3; s++) {
        if (smoothRes[s][i] < bestVal) {
          bestVal = smoothRes[s][i];
          bestIdx = s;
        }
      }
      let sp = spans[bestIdx];
      if (bass > 0) {
        // Friedman's bass enhancement tilts span toward woofer (0.5)
        const minR = bestVal;
        const rWoofer = smoothRes[2][i];
        const ratio = rWoofer > 0 ? minR / rWoofer : 1;
        const alpha = Math.pow(ratio, 10 - bass);
        sp = sp + (0.5 - sp) * (1 - alpha);
      }
      bestSpan[i] = sp;
    }

    const smoothedSpan = runningLinearSmooth(sx, bestSpan, 0.2).fit;
    const combined = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const sp = Math.max(0.05, Math.min(0.5, smoothedSpan[i]));
      if (sp <= 0.2) {
        const w = (sp - 0.05) / (0.2 - 0.05);
        combined[i] = (1 - w) * smooths[0].fit[i] + w * smooths[1].fit[i];
      } else {
        const w = (sp - 0.2) / (0.5 - 0.2);
        combined[i] = (1 - w) * smooths[1].fit[i] + w * smooths[2].fit[i];
      }
    }
    smoothSorted = runningLinearSmooth(sx, Array.from(combined), 0.05).fit;
  }

  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) out[order[i]] = smoothSorted[i];
  return out;
}

// ============================================================================
// Row 60: predict (Mathcad Burg AR linear prediction extrapolation)
// ============================================================================

/**
 * Linear autoregressive prediction using Burg's method (Mathcad `predict(v, m, n)`).
 *
 * Fits an order-`m` autoregressive model `v[t] = sum_{k=1}^m a_k v[t - k]` via Burg's
 * reflection-coefficient recursion and extrapolates `n` future samples.
 *
 * @param v - Historical numeric series (length > `m`)
 * @param m - AR model order (positive integer `< v.length`)
 * @param n - Number of future steps to predict (positive integer)
 * @returns Array of `n` predicted future values
 */
export function predict(v: SmoothNumericSeq, m: number, n: number): number[] {
  const data = numberVector('predict', v);
  if (!Number.isInteger(m) || m < 1 || m >= data.length) {
    throw new RangeError(
      `predict: order m must satisfy 1 <= m < v.length (got m=${m}, len=${data.length})`
    );
  }
  if (!Number.isInteger(n) || n < 1) {
    throw new RangeError(`predict: horizon n must be a positive integer (got ${String(n)})`);
  }
  if (hasNaN(data)) return new Array<number>(n).fill(NaN);

  const N = data.length;
  let energy0 = 0;
  for (let i = 0; i < N; i++) energy0 += data[i] * data[i];
  const denTol = 1e-24 * Math.max(1, energy0);

  // Burg's algorithm for stable AR coefficients
  let ef = data.slice();
  let eb = data.slice();
  let a = [1];

  for (let p = 1; p <= m; p++) {
    let num = 0;
    let den = 0;
    for (let i = p; i < N; i++) {
      num += ef[i] * eb[i - 1];
      den += ef[i] * ef[i] + eb[i - 1] * eb[i - 1];
    }
    const k = den <= denTol ? 0 : (-2 * num) / den;

    const aNext = new Array<number>(p + 1).fill(0);
    aNext[0] = 1;
    aNext[p] = k;
    for (let j = 1; j < p; j++) {
      aNext[j] = a[j] + k * a[p - j];
    }
    a = aNext;

    const efNext = ef.slice();
    const ebNext = eb.slice();
    for (let i = p; i < N; i++) {
      efNext[i] = ef[i] + k * eb[i - 1];
      ebNext[i] = eb[i - 1] + k * ef[i];
    }
    ef = efNext;
    eb = ebNext;
  }

  // Forecast n steps: x[t] = -sum_{j=1}^m a[j] * x[t - j]
  const buf = data.slice();
  const out = new Array<number>(n);
  for (let step = 0; step < n; step++) {
    let val = 0;
    const t = buf.length;
    for (let j = 1; j <= m; j++) {
      val -= a[j] * buf[t - j];
    }
    buf.push(val);
    out[step] = val;
  }
  return out;
}

// ============================================================================
// Row 44: MeanShift (Wolfram parity)
// ============================================================================

/** Options for {@link MeanShift}. */
export interface MeanShiftOptions {
  /** Kernel type (`'gaussian'` default or `'flat'`). */
  kernel?: 'gaussian' | 'flat';
  /** Maximum iterations (default `100`). */
  maxIterations?: number;
  /** Convergence tolerance (default `1e-5`). */
  tolerance?: number;
  /** Mode merge tolerance (default `radius * 0.5`). */
  mergeTolerance?: number;
}

/** Result of {@link MeanShift}. */
export interface MeanShiftResult {
  shifted: number[][];
  modes: number[][];
  labels: number[];
  iterations: number;
}

const MEANSHIFT_KEYS: ReadonlySet<string> = new Set([
  'kernel',
  'maxIterations',
  'tolerance',
  'mergeTolerance',
]);

/**
 * Mean-shift mode seeking and non-parametric clustering (Wolfram `MeanShift`).
 *
 * @param data - 1-D values or `N x D` point coordinates
 * @param radius - Positive bandwidth / radius
 * @param opts - Optional `{ kernel, maxIterations, tolerance, mergeTolerance }`
 * @returns A {@link MeanShiftResult} with `{ shifted, modes, labels, iterations }`
 */
export function MeanShift(
  data: SpatialPointCloud,
  radius: number,
  opts?: MeanShiftOptions
): MeanShiftResult {
  if (typeof radius !== 'number' || !Number.isFinite(radius) || radius <= 0) {
    throw new RangeError(`MeanShift: radius must be positive and finite (got ${String(radius)})`);
  }
  let kernel: 'gaussian' | 'flat' = 'gaussian';
  let maxIter = 100;
  let tol = 1e-5;
  let mergeTol = 0.5 * radius;

  if (opts !== undefined) {
    if (!isPlainObject(opts)) throw new TypeError('MeanShift: options must be a plain object');
    assertAllowedKeys('MeanShift', opts, MEANSHIFT_KEYS);
    if (opts.kernel !== undefined) {
      if (opts.kernel !== 'gaussian' && opts.kernel !== 'flat') {
        throw new TypeError(`MeanShift: kernel must be 'gaussian' or 'flat'`);
      }
      kernel = opts.kernel;
    }
    if (opts.maxIterations !== undefined) maxIter = opts.maxIterations;
    if (opts.tolerance !== undefined) tol = opts.tolerance;
    if (opts.mergeTolerance !== undefined) mergeTol = opts.mergeTolerance;
  }

  const pts = normalizePoints('MeanShift', data);
  const n = pts.length;
  const d = pts[0].length;
  let cur = pts.map((p) => p.slice());
  const inv2r2 = 1 / (2 * radius * radius);
  const r2 = radius * radius;
  let iter = 0;

  for (; iter < maxIter; iter++) {
    let maxMove = 0;
    const next = cur.map((p) => {
      const acc = new Array<number>(d).fill(0);
      let wSum = 0;
      for (let j = 0; j < n; j++) {
        let d2 = 0;
        for (let c = 0; c < d; c++) {
          const diff = p[c] - pts[j][c];
          d2 += diff * diff;
        }
        let w = 0;
        if (kernel === 'flat') {
          if (d2 <= r2) w = 1;
        } else {
          w = Math.exp(-d2 * inv2r2);
        }
        if (w > 0) {
          wSum += w;
          for (let c = 0; c < d; c++) acc[c] += w * pts[j][c];
        }
      }
      const moved = wSum > 0 ? acc.map((v) => v / wSum) : p.slice();
      const step = euclidDist(p, moved);
      if (step > maxMove) maxMove = step;
      return moved;
    });
    cur = next;
    if (maxMove <= tol) {
      iter++;
      break;
    }
  }

  // Merge converged modes within mergeTol
  const modes: number[][] = [];
  const labels = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let found = -1;
    for (let m = 0; m < modes.length; m++) {
      if (euclidDist(cur[i], modes[m]) <= mergeTol) {
        found = m;
        break;
      }
    }
    if (found === -1) {
      found = modes.length;
      modes.push(cur[i].slice());
    }
    labels[i] = found;
  }
  return { shifted: cur, modes, labels, iterations: iter };
}

// ============================================================================
// Rows 25, 48, 53, 78, 82, 83, 84: Spatial Point Pattern & Kriging Functions
// ============================================================================

/** Result of {@link HistogramPointDensity}. */
export interface HistogramPointDensityResult {
  counts: number[];
  density: number[];
  edges: number[][];
  shape: number[];
  cellVolume: number;
  evaluate: (point: readonly number[] | number) => number;
}

/**
 * Histogram-based spatial point density estimate (Wolfram `HistogramPointDensity`).
 *
 * @param points - 1-D or `N x D` spatial point cloud
 * @param bins - Positive integer bin count per axis or per-axis bin counts (default `5`)
 * @returns A {@link HistogramPointDensityResult}
 */
export function HistogramPointDensity(
  points: SpatialPointCloud,
  bins: number | readonly number[] = 5
): HistogramPointDensityResult {
  const pts = normalizePoints('HistogramPointDensity', points);
  const d = pts[0].length;
  const binCounts = Array.isArray(bins)
    ? Array.from(bins)
    : new Array<number>(d).fill(bins as number);
  if (binCounts.length !== d || binCounts.some((b) => !Number.isInteger(b) || b < 1)) {
    throw new RangeError(
      'HistogramPointDensity: bins must be positive integers matching dimension'
    );
  }
  const bounds = boundingBox(pts);
  const edges: number[][] = [];
  let cellVolume = 1;
  for (let j = 0; j < d; j++) {
    let [lo, hi] = bounds[j];
    if (lo === hi) {
      lo -= 0.5;
      hi += 0.5;
    }
    const b = binCounts[j];
    const step = (hi - lo) / b;
    cellVolume *= step;
    edges.push(Array.from({ length: b + 1 }, (_, k) => (k === b ? hi : lo + k * step)));
  }

  const totalBins = binCounts.reduce((a, b) => a * b, 1);
  const counts = new Array<number>(totalBins).fill(0);
  const strides = new Array<number>(d).fill(1);
  for (let j = d - 2; j >= 0; j--) strides[j] = strides[j + 1] * binCounts[j + 1];

  const locate = (p: readonly number[]): number => {
    let flat = 0;
    for (let j = 0; j < d; j++) {
      const e = edges[j];
      const lo = e[0];
      const hi = e[e.length - 1];
      if (p[j] < lo || p[j] > hi) return -1;
      const b = binCounts[j];
      let idx = Math.floor(((p[j] - lo) / (hi - lo)) * b);
      if (idx === b) idx = b - 1;
      flat += idx * strides[j];
    }
    return flat;
  };

  for (const p of pts) {
    const idx = locate(p);
    if (idx >= 0) counts[idx] += 1;
  }
  const density = counts.map((c) => c / cellVolume);
  const evaluate = (point: readonly number[] | number): number => {
    const coords = typeof point === 'number' ? [point] : point;
    if (coords.length !== d) {
      throw new RangeError(`HistogramPointDensity: expected point of dimension ${d}`);
    }
    const idx = locate(coords);
    return idx < 0 ? 0 : density[idx];
  };
  return { counts, density, edges, shape: binCounts, cellVolume, evaluate };
}

/**
 * Nearest-neighbor distance distribution function `G(r)` (Wolfram `NearestNeighborG`).
 *
 * Computes the empirical CDF of each point's nearest-neighbor Euclidean distance at radius `r`
 * (or array of radii).
 *
 * @param points - Spatial point cloud (`N >= 2`)
 * @param r - Non-negative evaluation radius or array of radii
 * @returns `G(r)` scalar or array of values in `[0, 1]`
 */
export function NearestNeighborG(points: SpatialPointCloud, r: number): number;
export function NearestNeighborG(points: SpatialPointCloud, r: readonly number[]): number[];
export function NearestNeighborG(
  points: SpatialPointCloud,
  r: number | readonly number[]
): number | number[] {
  const pts = normalizePoints('NearestNeighborG', points);
  const n = pts.length;
  if (n < 2) throw new RangeError('NearestNeighborG: requires at least 2 points');

  const nnDist = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let best = Infinity;
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const d = euclidDist(pts[i], pts[j]);
      if (d < best) best = d;
    }
    nnDist[i] = best;
  }

  const evalR = (rad: number): number => {
    if (typeof rad !== 'number' || Number.isNaN(rad)) return NaN;
    if (rad < 0) return 0;
    let count = 0;
    for (let i = 0; i < n; i++) if (nnDist[i] <= rad) count++;
    return count / n;
  };
  return Array.isArray(r) ? r.map(evalR) : evalR(r as number);
}

/** Options for {@link PairCorrelationG}. */
export interface PairCorrelationGOptions {
  /** Epanechnikov/Gaussian smoothing bandwidth for pairwise distance density. */
  bandwidth?: number;
  /** Explicit study region volume/area (defaults to bounding-box area/volume). */
  regionVolume?: number;
}

/**
 * Spatial pair correlation function `g(r)` (Wolfram `PairCorrelationG`).
 *
 * Estimates `g(r) = K'(r) / S_{d-1}(r)` via Gaussian kernel smoothing of inter-point
 * distances; equals approximately `1` for complete spatial randomness (CSR), `> 1` for
 * clustering, and `< 1` for inhibition.
 *
 * @param points - 2-D or 3-D spatial point cloud (`N >= 2`)
 * @param r - Positive evaluation radius or array of radii
 * @param opts - Optional `{ bandwidth, regionVolume }`
 * @returns `g(r)` scalar or array of values
 */
export function PairCorrelationG(
  points: SpatialPointCloud,
  r: number,
  opts?: PairCorrelationGOptions
): number;
export function PairCorrelationG(
  points: SpatialPointCloud,
  r: readonly number[],
  opts?: PairCorrelationGOptions
): number[];
export function PairCorrelationG(
  points: SpatialPointCloud,
  r: number | readonly number[],
  opts?: PairCorrelationGOptions
): number | number[] {
  const pts = normalizePoints('PairCorrelationG', points);
  const n = pts.length;
  const d = pts[0].length;
  if (n < 2) throw new RangeError('PairCorrelationG: requires at least 2 points');

  const bounds = boundingBox(pts);
  let volume = opts?.regionVolume ?? 1;
  if (opts?.regionVolume === undefined) {
    volume = 1;
    for (const [lo, hi] of bounds) volume *= Math.max(1e-9, hi - lo);
  }
  const intensity = n / volume;
  const h = opts?.bandwidth ?? 0.15 / Math.sqrt(Math.max(1e-12, intensity));
  if (h <= 0 || !Number.isFinite(h)) {
    throw new RangeError('PairCorrelationG: bandwidth must be positive and finite');
  }

  const pairDists: number[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      pairDists.push(euclidDist(pts[i], pts[j]));
    }
  }

  const normConst = 1 / (Math.sqrt(2 * Math.PI) * h);
  const evalR = (rad: number): number => {
    if (typeof rad !== 'number' || Number.isNaN(rad)) return NaN;
    if (rad <= 0) return 0;
    let acc = 0;
    for (const dist of pairDists) {
      const z = (rad - dist) / h;
      acc += normConst * Math.exp(-0.5 * z * z);
    }
    const surfaceArea = d === 1 ? 2 : d === 2 ? 2 * Math.PI * rad : 4 * Math.PI * rad * rad;
    return (2 * volume * acc) / (n * (n - 1) * surfaceArea);
  };
  return Array.isArray(r) ? r.map(evalR) : evalR(r as number);
}

/** Result of {@link SmoothPointDensity}. */
export interface SmoothPointDensityResult {
  bandwidth: number;
  dimension: number;
  evaluate: (point: readonly number[] | number) => number;
}

/**
 * Kernel-smoothed spatial point intensity estimator (Wolfram `SmoothPointDensity`).
 *
 * Uses isotropic Gaussian kernels with Silverman's rule-of-thumb bandwidth when omitted.
 *
 * @param points - 1-D or `N x D` spatial point cloud
 * @param bandwidth - Optional positive isotropic smoothing bandwidth
 * @returns A {@link SmoothPointDensityResult} with `.evaluate(point)`
 */
export function SmoothPointDensity(
  points: SpatialPointCloud,
  bandwidth?: number
): SmoothPointDensityResult {
  const pts = normalizePoints('SmoothPointDensity', points);
  const n = pts.length;
  const d = pts[0].length;
  let h = bandwidth;
  if (h === undefined) {
    // Silverman isotropic bandwidth
    let avgVar = 0;
    for (let j = 0; j < d; j++) {
      let m = 0;
      for (let i = 0; i < n; i++) m += pts[i][j];
      m /= n;
      let ss = 0;
      for (let i = 0; i < n; i++) {
        const diff = pts[i][j] - m;
        ss += diff * diff;
      }
      avgVar += ss / Math.max(1, n - 1);
    }
    avgVar /= d;
    const sigma = Math.sqrt(Math.max(1e-12, avgVar));
    h = sigma * Math.pow(n, -1 / (d + 4));
  }
  if (typeof h !== 'number' || !Number.isFinite(h) || h <= 0) {
    throw new RangeError('SmoothPointDensity: bandwidth must be positive and finite');
  }

  const coeff = 1 / Math.pow(Math.sqrt(2 * Math.PI) * h, d);
  const inv2h2 = 1 / (2 * h * h);
  const evaluate = (point: readonly number[] | number): number => {
    const q = typeof point === 'number' ? [point] : point;
    if (q.length !== d) {
      throw new RangeError(`SmoothPointDensity: expected point of dimension ${d}`);
    }
    let acc = 0;
    for (let i = 0; i < n; i++) {
      let d2 = 0;
      for (let j = 0; j < d; j++) {
        const diff = q[j] - pts[i][j];
        d2 += diff * diff;
      }
      acc += Math.exp(-d2 * inv2h2);
    }
    return coeff * acc;
  };
  return { bandwidth: h, dimension: d, evaluate };
}

/** Supported variogram models for {@link SpatialEstimate} and {@link SpatialEstimatorFunction}. */
export type VariogramModelName = 'spherical' | 'exponential' | 'gaussian' | 'linear';

/** Options for {@link SpatialEstimate} and {@link SpatialEstimatorFunction}. */
export interface SpatialEstimateOptions {
  /** Variogram model (`'exponential'` default, `'spherical'`, `'gaussian'`, `'linear'`). */
  variogram?: VariogramModelName;
  /** Sill (total variance); estimated from sample variance when omitted. */
  sill?: number;
  /** Correlation range; estimated from point-cloud diameter when omitted. */
  range?: number;
  /** Nugget / observation noise variance (default `0`). */
  noiseLevel?: number;
  /** Drift / trend order (`'constant'` default = Ordinary Kriging, `'linear'` = Universal Kriging). */
  trend?: 'constant' | 'linear';
}

/** Callable spatial Kriging estimator returned by {@link SpatialEstimatorFunction}. */
export interface SpatialEstimatorObject {
  (query: readonly number[] | number): number;
  evaluate: (query: readonly number[] | number) => number;
  variance: (query: readonly number[] | number) => number;
  variogram: VariogramModelName;
  sill: number;
  range: number;
  noiseLevel: number;
  trend: 'constant' | 'linear';
}

const SPATIAL_EST_KEYS: ReadonlySet<string> = new Set([
  'variogram',
  'sill',
  'range',
  'noiseLevel',
  'trend',
]);

function covarianceModel(
  model: VariogramModelName,
  h: number,
  sill: number,
  range: number,
  nugget: number
): number {
  const partialSill = Math.max(1e-12, sill - nugget);
  if (h === 0) return sill;
  const u = h / range;
  switch (model) {
    case 'spherical':
      return u >= 1 ? 0 : partialSill * (1 - 1.5 * u + 0.5 * u * u * u);
    case 'exponential':
      return partialSill * Math.exp(-u);
    case 'gaussian':
      return partialSill * Math.exp(-u * u);
    case 'linear':
      return Math.max(0, partialSill * (1 - u));
  }
}

/**
 * Construct a callable Kriging spatial estimator (Wolfram `SpatialEstimatorFunction`).
 *
 * Supports Ordinary Kriging (`trend: 'constant'`, default) and Universal Kriging
 * (`trend: 'linear'`) with `'exponential'`, `'spherical'`, `'gaussian'`, or `'linear'`
 * covariance models and optional nugget (`noiseLevel`).
 *
 * @param points - Known sample locations (`N x D` or 1-D vector)
 * @param values - Observed scalar values at each location (length `N`)
 * @param opts - Optional {@link SpatialEstimateOptions}
 * @returns Callable {@link SpatialEstimatorObject} with `.evaluate` and `.variance`
 */
export function SpatialEstimatorFunction(
  points: SpatialPointCloud,
  values: SmoothNumericSeq,
  opts?: SpatialEstimateOptions
): SpatialEstimatorObject {
  let variogram: VariogramModelName = 'exponential';
  let sillOpt: number | undefined;
  let rangeOpt: number | undefined;
  let noiseLevel = 0;
  let trend: 'constant' | 'linear' = 'constant';

  if (opts !== undefined) {
    if (!isPlainObject(opts))
      throw new TypeError('SpatialEstimatorFunction: options must be a plain object');
    assertAllowedKeys('SpatialEstimatorFunction', opts, SPATIAL_EST_KEYS);
    if (opts.variogram !== undefined) variogram = opts.variogram;
    if (opts.sill !== undefined) sillOpt = opts.sill;
    if (opts.range !== undefined) rangeOpt = opts.range;
    if (opts.noiseLevel !== undefined) {
      if (
        typeof opts.noiseLevel !== 'number' ||
        !Number.isFinite(opts.noiseLevel) ||
        opts.noiseLevel < 0
      ) {
        throw new RangeError(
          'SpatialEstimatorFunction: noiseLevel must be finite and non-negative'
        );
      }
      noiseLevel = opts.noiseLevel;
    }
    if (opts.trend !== undefined) trend = opts.trend;
  }

  const pts = normalizePoints('SpatialEstimatorFunction', points);
  const vals = numberVector('SpatialEstimatorFunction values', values);
  const n = pts.length;
  const d = pts[0].length;
  if (vals.length !== n) {
    throw new RangeError('SpatialEstimatorFunction: points and values must have the same length');
  }
  if (n < 2) throw new RangeError('SpatialEstimatorFunction: requires at least 2 observations');

  let meanVal = 0;
  for (const v of vals) meanVal += v;
  meanVal /= n;
  let sampleVar = 0;
  for (const v of vals) sampleVar += (v - meanVal) * (v - meanVal);
  sampleVar = Math.max(1e-8, sampleVar / Math.max(1, n - 1));

  let maxDist = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const dist = euclidDist(pts[i], pts[j]);
      if (dist > maxDist) maxDist = dist;
    }
  }
  const sill = sillOpt ?? sampleVar;
  const range = rangeOpt ?? Math.max(1e-6, 0.5 * maxDist);

  const trendBasis = (p: readonly number[]): number[] => (trend === 'linear' ? [1, ...p] : [1]);
  const pTrend = trend === 'linear' ? d + 1 : 1;
  const dim = n + pTrend;

  // Build Kriging saddle-point matrix K of size (n + pTrend) x (n + pTrend)
  const K = Array.from({ length: dim }, () => new Array<number>(dim).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const dist = i === j ? 0 : euclidDist(pts[i], pts[j]);
      K[i][j] = covarianceModel(variogram, dist, sill, range, noiseLevel);
    }
    const f = trendBasis(pts[i]);
    for (let c = 0; c < pTrend; c++) {
      K[i][n + c] = f[c];
      K[n + c][i] = f[c];
    }
  }

  const solveFor = (query: readonly number[] | number): { est: number; krigingVar: number } => {
    const q = typeof query === 'number' ? [query] : query;
    if (q.length !== d) {
      throw new RangeError(`SpatialEstimatorFunction: query dimension ${q.length} !== ${d}`);
    }
    const rhs = new Array<number>(dim).fill(0);
    for (let i = 0; i < n; i++) {
      rhs[i] = covarianceModel(variogram, euclidDist(pts[i], q), sill, range, noiseLevel);
    }
    const fq = trendBasis(q);
    for (let c = 0; c < pTrend; c++) rhs[n + c] = fq[c];

    const sol = solveLinearSystem(K, rhs);
    let est = 0;
    for (let i = 0; i < n; i++) est += sol[i] * vals[i];
    let cDotW = 0;
    for (let i = 0; i < dim; i++) cDotW += sol[i] * rhs[i];
    const krigingVar = Math.max(0, sill - cDotW);
    return { est, krigingVar };
  };

  const evaluate = (query: readonly number[] | number): number => solveFor(query).est;
  const variance = (query: readonly number[] | number): number => solveFor(query).krigingVar;

  const callable = Object.assign((query: readonly number[] | number): number => evaluate(query), {
    evaluate,
    variance,
    variogram,
    sill,
    range,
    noiseLevel,
    trend,
  });
  return callable;
}

/**
 * Spatial interpolation via Ordinary or Universal Kriging (Wolfram `SpatialEstimate`).
 *
 * @param points - Known sample locations
 * @param values - Observed scalar values at `points`
 * @param query - Single query point or array of query points
 * @param opts - Optional {@link SpatialEstimateOptions}
 * @returns Predicted value (for a single query point) or array of predictions
 */
export function SpatialEstimate(
  points: SpatialPointCloud,
  values: SmoothNumericSeq,
  query: number | readonly number[] | readonly (readonly number[])[],
  opts?: SpatialEstimateOptions
): number | number[] {
  const estimator = SpatialEstimatorFunction(points, values, opts);
  const pts = normalizePoints('SpatialEstimate', points);
  const d = pts[0].length;
  if (typeof query === 'number') return estimator.evaluate(query);
  if (Array.isArray(query) && query.length > 0 && Array.isArray(query[0])) {
    return (query as readonly (readonly number[])[]).map((q) => estimator.evaluate(q));
  }
  if (d === 1 && Array.isArray(query) && query.length > 1) {
    return (query as readonly number[]).map((q) => estimator.evaluate([q]));
  }
  return estimator.evaluate(query as readonly number[]);
}

/** Options for {@link SpatialJ}. */
export interface SpatialJOptions {
  /** Number of grid points per axis for the empty-space function `F(r)` (default `12`). */
  gridResolution?: number;
}

/**
 * van Lieshout-Baddeley spatial `J`-function `J(r) = (1 - G(r)) / (1 - F(r))` (Wolfram `SpatialJ`).
 *
 * Equals `1` under complete spatial randomness, `< 1` under clustering, and `> 1` under regularity.
 *
 * @param points - Spatial point cloud (`N >= 2`)
 * @param r - Non-negative evaluation radius or array of radii
 * @param opts - Optional `{ gridResolution }`
 * @returns `J(r)` scalar or array of values
 */
export function SpatialJ(points: SpatialPointCloud, r: number, opts?: SpatialJOptions): number;
export function SpatialJ(
  points: SpatialPointCloud,
  r: readonly number[],
  opts?: SpatialJOptions
): number[];
export function SpatialJ(
  points: SpatialPointCloud,
  r: number | readonly number[],
  opts?: SpatialJOptions
): number | number[] {
  const pts = normalizePoints('SpatialJ', points);
  const d = pts[0].length;
  if (pts.length < 2) throw new RangeError('SpatialJ: requires at least 2 points');
  const res = opts?.gridResolution ?? (d <= 2 ? 12 : 6);
  const bounds = boundingBox(pts);

  // Build regular probe grid inside bounding box for empty-space F(r)
  const axes = bounds.map(([lo, hi]) => {
    const step = (hi - lo) / Math.max(1, res - 1);
    return Array.from({ length: res }, (_, k) => lo + k * step);
  });
  const gridPts: number[][] = [];
  const buildGrid = (dim: number, cur: number[]): void => {
    if (dim === d) {
      gridPts.push(cur.slice());
      return;
    }
    for (const coord of axes[dim]) {
      cur.push(coord);
      buildGrid(dim + 1, cur);
      cur.pop();
    }
  };
  buildGrid(0, []);

  const emptyDists = gridPts.map((gp) => {
    let best = Infinity;
    for (const p of pts) {
      const dist = euclidDist(gp, p);
      if (dist < best) best = dist;
    }
    return best;
  });

  const evalF = (rad: number): number => {
    if (rad < 0) return 0;
    let count = 0;
    for (const dist of emptyDists) if (dist <= rad) count++;
    return count / emptyDists.length;
  };

  const evalOne = (rad: number): number => {
    const gVal = NearestNeighborG(pts, rad);
    const fVal = evalF(rad);
    const denom = 1 - fVal;
    if (denom === 0) return 1 - gVal === 0 ? 1 : Infinity;
    return (1 - gVal) / denom;
  };

  return Array.isArray(r) ? r.map(evalOne) : evalOne(r as number);
}
