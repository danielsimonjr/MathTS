/**
 * Empirical distribution function (EDF) and characteristic-function goodness-of-fit tests
 * (#1686 STAT-5):
 *
 * - {@link andersonKsamp}: k-sample Anderson–Darling test (`scipy.stats.anderson_ksamp`)
 * - {@link cramerVonMises}: one-sample Cramér–von Mises test (`scipy.stats.cramervonmises` / `Mathematica: CramerVonMisesTest`)
 * - {@link cramerVonMises2Samp}: two-sample Cramér–von Mises test (`scipy.stats.cramervonmises_2samp`)
 * - {@link eppsSingleton2Samp}: Epps–Singleton empirical-CF two-sample test (`scipy.stats.epps_singleton_2samp`)
 * - {@link kuiperTest}: one- and two-sample Kuiper circular EDF test (`Mathematica: KuiperTest`)
 * - {@link watsonUSquareTest}: one- and two-sample Watson U² test (`Mathematica: WatsonUSquareTest`)
 */
import {
  _lgamma,
  besselKScalar,
  erfcScalar,
  gammaNumber,
} from '@danielsimonjr/mathts-core/special';
import { pinv } from '@danielsimonjr/mathts-matrix';
import { nativeMatrixRows, type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import { hasNaN, numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { iqr, rankdata } from '@danielsimonjr/mathts-statistics/kernels';
import { chiSquaredSF } from '../distribution-functions/cdf-quantile.js';
import { _assertAllowedOptionKeys } from '../tests-of-significance/shared.js';

type Vec = readonly number[] | Float64Array;

/** Callable CDF, distribution object with `.cdf`, or built-in standard CDF name. */
export type CdfSpec =
  ((x: number) => number) | { cdf: (x: number) => number } | 'norm' | 'uniform' | 'expon';

function _resolveCdf(fn: string, cdfSpec: CdfSpec): (x: number) => number {
  if (typeof cdfSpec === 'function') return cdfSpec;
  if (typeof cdfSpec === 'string') {
    if (cdfSpec === 'norm') return (x: number): number => 0.5 * erfcScalar(-x / Math.SQRT2);
    if (cdfSpec === 'uniform') return (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : x);
    if (cdfSpec === 'expon') return (x: number): number => (x <= 0 ? 0 : -Math.expm1(-x));
    throw new TypeError(
      `${fn}: unknown CDF name ${JSON.stringify(cdfSpec)}; expected 'norm', 'uniform', 'expon', a function, or a Distribution`
    );
  }
  if (typeof cdfSpec === 'object' && cdfSpec !== null && typeof cdfSpec.cdf === 'function') {
    return (x: number): number => cdfSpec.cdf(x);
  }
  throw new TypeError(`${fn}: cdf must be a function, Distribution object, or built-in name`);
}

// =============================================================================
// 1. andersonKsamp (scipy.stats.anderson_ksamp)
// =============================================================================

/** Options for {@link andersonKsamp}. */
export interface AndersonKsampOptions {
  /**
   * Statistic variant: `'midrank'` (default, discrete+continuous), `'right'` (right-side EDF),
   * or `'continuous'`.
   */
  variant?: 'midrank' | 'right' | 'continuous';
  /** Legacy SciPy boolean alias for `variant` (`true` -> `'midrank'`, `false` -> `'right'`). */
  midrank?: boolean;
}

/** Result of {@link andersonKsamp}. */
export interface AndersonKsampResult {
  statistic: number;
  criticalValues: number[];
  pValue: number;
  significanceLevel: number;
}

const AD_KSAMP_ALLOWED_KEYS = new Set(['variant', 'midrank']);

/** Upper-bound binary search: count of elements in sorted `arr` that are `<= val`. */
function _upperBound(arr: readonly number[], val: number): number {
  let lo = 0;
  let hi = arr.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (arr[mid] <= val) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Lower-bound binary search: count of elements in sorted `arr` that are `< val`. */
function _lowerBound(arr: readonly number[], val: number): number {
  let lo = 0;
  let hi = arr.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (arr[mid] < val) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Fit quadratic polynomial `a*x^2 + b*x + c` via least squares for Scholz–Stephens p-value interpolation. */
function _polyfit2(x: readonly number[], y: readonly number[]): [number, number, number] {
  const n = x.length;
  let s0 = n;
  let s1 = 0;
  let s2 = 0;
  let s3 = 0;
  let s4 = 0;
  let t0 = 0;
  let t1 = 0;
  let t2 = 0;
  for (let i = 0; i < n; i++) {
    const xi = x[i];
    const x2 = xi * xi;
    const yi = y[i];
    s1 += xi;
    s2 += x2;
    s3 += x2 * xi;
    s4 += x2 * x2;
    t0 += yi;
    t1 += xi * yi;
    t2 += x2 * yi;
  }
  // Solve 3x3 symmetric system [[s4,s3,s2],[s3,s2,s1],[s2,s1,s0]] * [a,b,c]^T = [t2,t1,t0]^T
  const A = [
    [s4, s3, s2, t2],
    [s3, s2, s1, t1],
    [s2, s1, s0, t0],
  ];
  for (let col = 0; col < 3; col++) {
    let piv = col;
    for (let r = col + 1; r < 3; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
    const tmp = A[col];
    A[col] = A[piv];
    A[piv] = tmp;
    const d = A[col][col];
    for (let j = col; j < 4; j++) A[col][j] /= d;
    for (let r = 0; r < 3; r++) {
      if (r === col) continue;
      const f = A[r][col];
      for (let j = col; j < 4; j++) A[r][j] -= f * A[col][j];
    }
  }
  return [A[0][3], A[1][3], A[2][3]];
}

/**
 * k-sample Anderson–Darling test (Scholz & Stephens 1987; `scipy.stats.anderson_ksamp`).
 *
 * Tests whether `k >= 2` samples are drawn from the same population. Returns the normalized
 * statistic `A2`, critical values at `[25%, 10%, 5%, 2.5%, 1%, 0.5%, 0.1%]`, and the
 * quadratic-log interpolated p-value (floored at `0.001` and capped at `0.25`, matching SciPy).
 */
export function andersonKsamp(
  samplesInput: NativeMatrixInput<readonly Vec[]>,
  opts?: AndersonKsampOptions
): AndersonKsampResult {
  _assertAllowedOptionKeys('andersonKsamp', opts, AD_KSAMP_ALLOWED_KEYS);
  let variant: 'midrank' | 'right' | 'continuous' = 'midrank';
  if (opts?.variant !== undefined) {
    if (opts.variant !== 'midrank' && opts.variant !== 'right' && opts.variant !== 'continuous') {
      throw new TypeError(
        `andersonKsamp: variant must be 'midrank', 'right', or 'continuous' (got ${JSON.stringify(opts.variant)})`
      );
    }
    variant = opts.variant;
  } else if (opts?.midrank !== undefined) {
    if (typeof opts.midrank !== 'boolean') {
      throw new TypeError('andersonKsamp: midrank must be a boolean');
    }
    variant = opts.midrank ? 'midrank' : 'right';
  }

  const samples = nativeMatrixRows(samplesInput).map((s) => numberVector('andersonKsamp', s));
  const k = samples.length;
  if (k < 2) throw new RangeError('andersonKsamp: needs at least two samples');
  const sortedSamples: number[][] = [];
  const pooled: number[] = [];
  for (const s of samples) {
    if (s.length < 1) throw new RangeError('andersonKsamp: encountered empty sample');
    if (hasNaN(s)) {
      return { statistic: NaN, criticalValues: [], pValue: NaN, significanceLevel: NaN };
    }
    const ss = s.slice().sort((a, b) => a - b);
    sortedSamples.push(ss);
    for (const v of ss) pooled.push(v);
  }
  const N = pooled.length;
  const Z = pooled.slice().sort((a, b) => a - b);
  const Zstar: number[] = [];
  for (let i = 0; i < N; i++) {
    if (i === 0 || Z[i] !== Z[i - 1]) Zstar.push(Z[i]);
  }
  const L = Zstar.length;
  if (L < 2) throw new RangeError('andersonKsamp: needs more than one distinct observation');

  let A2kN = 0;
  if (variant === 'continuous') {
    for (let i = 0; i < k; i++) {
      const s = sortedSamples[i];
      const ni = s.length;
      let inner = 0;
      for (let j = 1; j < N; j++) {
        const mij = _upperBound(s, Z[j - 1]);
        const d = N * mij - j * ni;
        inner += (d * d) / (j * (N - j));
      }
      A2kN += inner / ni;
    }
    A2kN /= N;
  } else {
    // Compute l_j (multiplicity of Zstar[j]) and B_j / B_a_j
    const lj = new Float64Array(L);
    const Bj = new Float64Array(L);
    let cum = 0;
    for (let j = 0; j < L; j++) {
      const count = _upperBound(Z, Zstar[j]) - _lowerBound(Z, Zstar[j]);
      lj[j] = count;
      cum += count;
      Bj[j] = cum;
    }
    if (variant === 'midrank') {
      const Baj = new Float64Array(L);
      for (let j = 0; j < L; j++) Baj[j] = Bj[j] - 0.5 * lj[j];
      for (let i = 0; i < k; i++) {
        const s = sortedSamples[i];
        const ni = s.length;
        let inner = 0;
        for (let j = 0; j < L; j++) {
          const lt = _lowerBound(s, Zstar[j]);
          const le = _upperBound(s, Zstar[j]);
          const maij = lt + 0.5 * (le - lt);
          const num = N * maij - ni * Baj[j];
          const den = Baj[j] * (N - Baj[j]) - (N * lj[j]) / 4;
          inner += (lj[j] * num * num) / den;
        }
        A2kN += inner / ni;
      }
      A2kN *= (N - 1) / (N * N);
    } else {
      // 'right': right-side EDF (eq. 6 of Scholz & Stephens 1987)
      for (let i = 0; i < k; i++) {
        const s = sortedSamples[i];
        const ni = s.length;
        let inner = 0;
        for (let j = 0; j < L - 1; j++) {
          const mij = _upperBound(s, Zstar[j]);
          const num = N * mij - ni * Bj[j];
          const den = Bj[j] * (N - Bj[j]);
          inner += (lj[j] * num * num) / den;
        }
        A2kN += inner / ni;
      }
      A2kN /= N;
    }
  }

  let H = 0;
  for (let i = 0; i < k; i++) H += 1 / sortedSamples[i].length;
  let hsCum = 0;
  let g = 0;
  for (let idx = 0; idx < N - 2; idx++) {
    hsCum += 1 / (N - 1 - idx);
    g += hsCum / (idx + 2);
  }
  const h = hsCum + 1;

  const a = (4 * g - 6) * (k - 1) + (10 - 6 * g) * H;
  const b = (2 * g - 4) * k * k + 8 * h * k + (2 * g - 14 * h - 4) * H - 8 * h + 4 * g - 6;
  const c = (6 * h + 2 * g - 2) * k * k + (4 * h - 4 * g + 6) * k + (2 * h - 6) * H + 4 * h;
  const d = (2 * h + 6) * k * k - 4 * h * k;
  const sigmasq = (a * N * N * N + b * N * N + c * N + d) / ((N - 1) * (N - 2) * (N - 3));
  const m = k - 1;
  const A2 = (A2kN - m) / Math.sqrt(sigmasq);

  const b0 = [0.675, 1.281, 1.645, 1.96, 2.326, 2.573, 3.085];
  const b1 = [-0.245, 0.25, 0.678, 1.149, 1.822, 2.364, 3.615];
  const b2 = [-0.105, -0.305, -0.362, -0.391, -0.396, -0.345, -0.154];
  const sqrtM = Math.sqrt(m);
  const criticalValues = b0.map((v, idx) => v + b1[idx] / sqrtM + b2[idx] / m);
  const sig = [0.25, 0.1, 0.05, 0.025, 0.01, 0.005, 0.001];

  let pValue: number;
  if (A2 < criticalValues[0]) {
    pValue = 0.25;
  } else if (A2 > criticalValues[criticalValues.length - 1]) {
    pValue = 0.001;
  } else {
    const logSig = sig.map((s) => Math.log(s));
    const [p2, p1, p0] = _polyfit2(criticalValues, logSig);
    pValue = Math.exp(p2 * A2 * A2 + p1 * A2 + p0);
  }
  return { statistic: A2, criticalValues, pValue, significanceLevel: pValue };
}

// =============================================================================
// 2. cramerVonMises (scipy.stats.cramervonmises / Mathematica: CramerVonMisesTest)
// =============================================================================

/** Asymptotic Cramér–von Mises CDF V(x) (Csörgő & Faraway 1996, eq. 1.2). */
function _cdfCvmInf(x: number): number {
  if (x <= 0) return 0;
  const pi15 = Math.pow(Math.PI, 1.5);
  const sqrtX = Math.sqrt(x);
  let tot = 0;
  for (let k = 0; k < 200; k++) {
    const u = Math.exp(_lgamma(k + 0.5) - _lgamma(k + 1)) / (pi15 * sqrtX);
    const y = 4 * k + 1;
    const q = (y * y) / (16 * x);
    if (q > 700) break;
    const term = u * Math.sqrt(y) * Math.exp(-q) * besselKScalar(0.25, q);
    tot += term;
    if (Math.abs(term) < 1e-12 && k >= 2) break;
  }
  return tot;
}

/** Finite-sample O(1/n) correction ψ₁(x) - V(x)/12 (Csörgő & Faraway 1996, eq. 1.10). */
function _psi1Mod(x: number): number {
  const sqrtPi = Math.sqrt(Math.PI);
  const ed2 = (y: number): number => {
    const z = (y * y) / 4;
    if (z > 700) return 0;
    const b = besselKScalar(0.25, z) + besselKScalar(0.75, z);
    return (Math.exp(-z) * Math.pow(y / 2, 1.5) * b) / sqrtPi;
  };
  const ed3 = (y: number): number => {
    const z = (y * y) / 4;
    if (z > 700) return 0;
    const kv = 2 * besselKScalar(0.25, z) + 3 * besselKScalar(0.75, z) - besselKScalar(1.25, z);
    return (Math.exp(-z) * Math.pow(y / 2, 2.5) * kv) / sqrtPi;
  };
  const sx = 2 * Math.sqrt(x);
  const y1 = Math.pow(x, 0.75);
  const y2 = Math.pow(x, 1.25);

  let tot = 0;
  for (let k = 0; k < 200; k++) {
    const m = 2 * k + 1;
    const g1 = gammaNumber(k + 0.5);
    const g2 = gammaNumber(k + 1.5);
    const g0 = gammaNumber(k + 1);
    const e1 = (m * g1 * ed2((4 * k + 3) / sx)) / (9 * y1);
    const e2 = (g1 * ed3((4 * k + 1) / sx)) / (72 * y2);
    const e3 = (2 * (m + 2) * g2 * ed3((4 * k + 5) / sx)) / (12 * y2);
    const e4 = (7 * m * g1 * ed2((4 * k + 1) / sx)) / (144 * y1);
    const e5 = (7 * m * g1 * ed2((4 * k + 5) / sx)) / (144 * y1);
    const term = -(e1 + e2 + e3 + e4 + e5) / (Math.PI * g0);
    tot += term;
    if (Math.abs(term) < 1e-10 && k >= 2) break;
  }
  return tot;
}

function _cdfCvm(x: number, n?: number): number {
  if (n === undefined) return _cdfCvmInf(x);
  if (x <= 1 / (12 * n)) return 0;
  if (x >= n / 3) return 1;
  return _cdfCvmInf(x) * (1 + 1 / (12 * n)) + _psi1Mod(x) / n;
}

/**
 * One-sample Cramér–von Mises goodness-of-fit test (`scipy.stats.cramervonmises` /
 * Mathematica `CramerVonMisesTest`).
 *
 * Computes `T = 1/(12n) + sum(( (2i - 1)/(2n) - F(x_(i)) )^2)` and the Csörgő–Faraway (1996)
 * finite-sample p-value.
 *
 * @param sample  - Sample observations
 * @param cdfSpec - Reference CDF function, Distribution object, or `'norm' | 'uniform' | 'expon'` (default `'norm'`)
 */
export function cramerVonMises(
  sample: Vec | VectorMatrix,
  cdfSpec: CdfSpec = 'norm'
): { statistic: number; pValue: number } {
  const cdf = _resolveCdf('cramerVonMises', cdfSpec);
  const data = numberVector('cramerVonMises', sample);
  const n = data.length;
  if (n < 1) throw new RangeError('cramerVonMises: sample must be non-empty');
  if (hasNaN(data)) return { statistic: NaN, pValue: NaN };

  const sorted = data.slice().sort((a, b) => a - b);
  let sumSq = 0;
  for (let i = 0; i < n; i++) {
    const u = (2 * i + 1) / (2 * n);
    const d = u - cdf(sorted[i]);
    sumSq += d * d;
  }
  const T = 1 / (12 * n) + sumSq;
  const pValue = Math.max(0, Math.min(1, 1 - _cdfCvm(T, n)));
  return { statistic: T, pValue };
}

// =============================================================================
// 3. cramerVonMises2Samp (scipy.stats.cramervonmises_2samp)
// =============================================================================

/** Options for {@link cramerVonMises2Samp}. */
export interface CramerVonMises2SampOptions {
  /** P-value method: `'auto'` (default; exact when `max(nx, ny) <= 20`), `'exact'`, or `'asymptotic'`. */
  method?: 'auto' | 'exact' | 'asymptotic';
}

const CVM2_ALLOWED_KEYS = new Set(['method']);

/**
 * Exact null p-value `P(U >= uObs)` for the two-sample Cramér–von Mises test via
 * lattice-path dynamic programming from `(0, 0)` to `(nx, ny)`.
 * Advancing `i -> i+1` adds `nx * j^2`; advancing `j -> j+1` adds `ny * i^2`.
 */
function _pvalCvm2SampExact(uObs: number, nx: number, ny: number): number {
  // dp[j] maps integer u-value -> path count at current row i and column j.
  let row: Map<number, number>[] = Array.from({ length: ny + 1 }, () => new Map<number, number>());
  row[0].set(0, 1);

  for (let j = 1; j <= ny; j++) {
    // At i = 0, moving j-1 -> j adds ny * 0^2 = 0.
    row[j].set(0, 1);
  }

  for (let i = 1; i <= nx; i++) {
    const nextRow: Map<number, number>[] = Array.from(
      { length: ny + 1 },
      () => new Map<number, number>()
    );
    for (let j = 0; j <= ny; j++) {
      const target = nextRow[j];
      // Step from (i-1, j) -> (i, j): adds nx * j^2
      const addFromUp = nx * j * j;
      for (const [u, cnt] of row[j]) {
        const nu = u + addFromUp;
        target.set(nu, (target.get(nu) ?? 0) + cnt);
      }
      // Step from (i, j-1) -> (i, j): adds ny * i^2
      if (j > 0) {
        const addFromLeft = ny * i * i;
        for (const [u, cnt] of nextRow[j - 1]) {
          const nu = u + addFromLeft;
          target.set(nu, (target.get(nu) ?? 0) + cnt);
        }
      }
    }
    row = nextRow;
  }

  const finalMap = row[ny];
  const tol = 1e-12 * Math.max(1, Math.abs(uObs));
  let total = 0;
  let ge = 0;
  for (const [u, cnt] of finalMap) {
    total += cnt;
    if (u >= uObs - tol) ge += cnt;
  }
  return Math.max(0, Math.min(1, ge / total));
}

/**
 * Two-sample Cramér–von Mises test (`scipy.stats.cramervonmises_2samp`).
 */
export function cramerVonMises2Samp(
  x: Vec | VectorMatrix,
  y: Vec | VectorMatrix,
  opts?: CramerVonMises2SampOptions
): { statistic: number; pValue: number } {
  _assertAllowedOptionKeys('cramerVonMises2Samp', opts, CVM2_ALLOWED_KEYS);
  const methodRaw: unknown = opts?.method;
  let method: 'auto' | 'exact' | 'asymptotic' = 'auto';
  if (methodRaw !== undefined) {
    if (methodRaw !== 'auto' && methodRaw !== 'exact' && methodRaw !== 'asymptotic') {
      throw new TypeError(
        `cramerVonMises2Samp: method must be 'auto', 'exact', or 'asymptotic' (got ${JSON.stringify(methodRaw)})`
      );
    }
    method = methodRaw;
  }

  const xa = numberVector('cramerVonMises2Samp', x);
  const ya = numberVector('cramerVonMises2Samp', y);
  const nx = xa.length;
  const ny = ya.length;
  if (nx < 2 || ny < 2) {
    throw new RangeError('cramerVonMises2Samp: both samples must have at least 2 observations');
  }
  if (hasNaN(xa) || hasNaN(ya)) return { statistic: NaN, pValue: NaN };

  const xs = xa.slice().sort((a, b) => a - b);
  const ys = ya.slice().sort((a, b) => a - b);
  const r = rankdata([...xs, ...ys]);

  let sumX = 0;
  for (let i = 0; i < nx; i++) {
    const d = r[i] - (i + 1);
    sumX += d * d;
  }
  let sumY = 0;
  for (let j = 0; j < ny; j++) {
    const d = r[nx + j] - (j + 1);
    sumY += d * d;
  }
  const u = nx * sumX + ny * sumY;
  const k = nx * ny;
  const N = nx + ny;
  const t = u / (k * N) - (4 * k - 1) / (6 * N);

  const useExact = method === 'exact' || (method === 'auto' && Math.max(nx, ny) <= 20);
  let pValue: number;
  if (useExact) {
    pValue = _pvalCvm2SampExact(u, nx, ny);
  } else {
    const et = (1 + 1 / N) / 6;
    const vt = ((N + 1) * (4 * k * N - 3 * (nx * nx + ny * ny) - 2 * k)) / (45 * N * N * 4 * k);
    const tn = 1 / 6 + (t - et) / Math.sqrt(45 * vt);
    pValue = tn < 0.003 ? 1 : Math.max(0, Math.min(1, 1 - _cdfCvmInf(tn)));
  }

  return { statistic: t, pValue };
}

// =============================================================================
// 4. eppsSingleton2Samp (scipy.stats.epps_singleton_2samp)
// =============================================================================

/** Options for {@link eppsSingleton2Samp}. */
export interface EppsSingletonOptions {
  /** Positive evaluation points for the empirical characteristic function (default `[0.4, 0.8]`). */
  t?: readonly number[];
}

const ES_ALLOWED_KEYS = new Set(['t']);

/** Biased sample covariance (ddof = 0) of a `p × n` feature matrix (rows = features, cols = obs). */
function _biasedFeatureCov(g: number[][]): { means: number[]; cov: number[][] } {
  const p = g.length;
  const n = g[0].length;
  const means = new Array<number>(p).fill(0);
  for (let r = 0; r < p; r++) {
    let s = 0;
    for (let c = 0; c < n; c++) s += g[r][c];
    means[r] = s / n;
  }
  const cov: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  for (let i = 0; i < p; i++) {
    for (let j = i; j < p; j++) {
      let s = 0;
      for (let c = 0; c < n; c++) s += (g[i][c] - means[i]) * (g[j][c] - means[j]);
      const v = s / n;
      cov[i][j] = v;
      cov[j][i] = v;
    }
  }
  return { means, cov };
}

/**
 * Epps–Singleton two-sample test based on the empirical characteristic function
 * (`scipy.stats.epps_singleton_2samp`).
 */
export function eppsSingleton2Samp(
  x: Vec | VectorMatrix,
  y: Vec | VectorMatrix,
  opts?: EppsSingletonOptions
): { statistic: number; pValue: number } {
  _assertAllowedOptionKeys('eppsSingleton2Samp', opts, ES_ALLOWED_KEYS);
  const tVals: number[] = opts?.t !== undefined ? [...opts.t] : [0.4, 0.8];
  if (
    tVals.length === 0 ||
    tVals.some((v) => typeof v !== 'number' || !(v > 0) || !Number.isFinite(v))
  ) {
    throw new RangeError(
      'eppsSingleton2Samp: t must be a non-empty array of positive finite numbers'
    );
  }

  const xa = numberVector('eppsSingleton2Samp', x);
  const ya = numberVector('eppsSingleton2Samp', y);
  const nx = xa.length;
  const ny = ya.length;
  if (nx < 5 || ny < 5) {
    throw new RangeError(
      `eppsSingleton2Samp: x and y should have at least 5 elements (got ${nx} and ${ny})`
    );
  }
  if (
    hasNaN(xa) ||
    hasNaN(ya) ||
    xa.some((v) => !Number.isFinite(v)) ||
    ya.some((v) => !Number.isFinite(v))
  ) {
    return { statistic: NaN, pValue: NaN };
  }

  const n = nx + ny;
  const sigma = iqr([...xa, ...ya]) / 2;
  if (!(sigma > 0)) return { statistic: NaN, pValue: NaN };

  const J = tVals.length;
  const p = 2 * J;
  const gx: number[][] = Array.from({ length: p }, () => new Array<number>(nx));
  const gy: number[][] = Array.from({ length: p }, () => new Array<number>(ny));

  for (let k = 0; k < J; k++) {
    const tk = tVals[k] / sigma;
    for (let i = 0; i < nx; i++) {
      gx[k][i] = Math.cos(tk * xa[i]);
      gx[J + k][i] = Math.sin(tk * xa[i]);
    }
    for (let i = 0; i < ny; i++) {
      gy[k][i] = Math.cos(tk * ya[i]);
      gy[J + k][i] = Math.sin(tk * ya[i]);
    }
  }

  const cx = _biasedFeatureCov(gx);
  const cy = _biasedFeatureCov(gy);
  const estCov: number[][] = Array.from({ length: p }, (_, i) =>
    Array.from({ length: p }, (_, j) => (n / nx) * cx.cov[i][j] + (n / ny) * cy.cov[i][j])
  );

  const estCovInv = pinv(estCov);

  // Compute numerical rank of estCovInv via trace(estCov * estCovInv) (exact for symmetric projection!)
  let rankReal = 0;
  for (let i = 0; i < p; i++) {
    for (let j = 0; j < p; j++) {
      rankReal += estCov[i][j] * estCovInv[j][i];
    }
  }
  const rank = Math.max(1, Math.round(rankReal));

  const gDiff = cx.means.map((m, i) => m - cy.means[i]);
  let quad = 0;
  for (let i = 0; i < p; i++) {
    let s = 0;
    for (let j = 0; j < p; j++) s += estCovInv[i][j] * gDiff[j];
    quad += gDiff[i] * s;
  }
  let w = n * quad;

  if (Math.max(nx, ny) < 25) {
    const corr = 1 / (1 + Math.pow(n, -0.45) + 10.1 * (Math.pow(nx, -1.7) + Math.pow(ny, -1.7)));
    w *= corr;
  }

  return { statistic: w, pValue: chiSquaredSF(w, rank) };
}

// =============================================================================
// 5. kuiperTest (Mathematica: KuiperTest)
// =============================================================================

/** Asymptotic Kuiper survival function `P(V*sqrt(n) >= lam) = 2 * sum_{j>=1} (4 j^2 lam^2 - 1) exp(-2 j^2 lam^2)`. */
function _kuiperAsymptoticP(v: number, nEff: number): number {
  if (v <= 0) return 1;
  const sqrtN = Math.sqrt(nEff);
  // Stephens (1970) finite-sample modification
  const lam = (sqrtN + 0.155 + 0.24 / sqrtN) * v;
  if (lam < 0.4) return 1;
  let sum = 0;
  for (let j = 1; j <= 100; j++) {
    const a2 = j * j * lam * lam;
    const term = (4 * a2 - 1) * Math.exp(-2 * a2);
    sum += term;
    if (Math.abs(term) <= 1e-15 * Math.abs(sum)) break;
  }
  return Math.max(0, Math.min(1, 2 * sum));
}

/**
 * Kuiper's goodness-of-fit test (one-sample against a CDF, or two-sample comparison;
 * Mathematica `KuiperTest`).
 *
 * Computes `V = D^+ + D^-` (invariant under cyclic shifts on the circle) and the
 * Stephens-modified asymptotic Kuiper p-value.
 */
export function kuiperTest(
  sample1: Vec | VectorMatrix,
  cdfOrSample2: CdfSpec | Vec | VectorMatrix = 'norm'
): { statistic: number; pValue: number } {
  const x = numberVector('kuiperTest', sample1);
  const n = x.length;
  if (n < 1) throw new RangeError('kuiperTest: sample must be non-empty');
  if (hasNaN(x)) return { statistic: NaN, pValue: NaN };

  // Two-sample form when second argument is a vector
  const isSecondVector =
    Array.isArray(cdfOrSample2) ||
    ArrayBuffer.isView(cdfOrSample2) ||
    (typeof cdfOrSample2 === 'object' && cdfOrSample2 !== null && !('cdf' in cdfOrSample2));

  if (isSecondVector) {
    const y = numberVector('kuiperTest', cdfOrSample2 as Vec | VectorMatrix);
    const m = y.length;
    if (m < 1) throw new RangeError('kuiperTest: second sample must be non-empty');
    if (hasNaN(y)) return { statistic: NaN, pValue: NaN };
    const xs = x.slice().sort((a, b) => a - b);
    const ys = y.slice().sort((a, b) => a - b);
    let i = 0;
    let j = 0;
    let dPlus = 0;
    let dMinus = 0;
    while (i < n || j < m) {
      const val = i < n && j < m ? Math.min(xs[i], ys[j]) : i < n ? xs[i] : ys[j];
      while (i < n && xs[i] <= val) i++;
      while (j < m && ys[j] <= val) j++;
      const diff = i / n - j / m;
      if (diff > dPlus) dPlus = diff;
      if (-diff > dMinus) dMinus = -diff;
    }
    const v = dPlus + dMinus;
    const nEff = (n * m) / (n + m);
    return { statistic: v, pValue: _kuiperAsymptoticP(v, nEff) };
  }

  const cdf = _resolveCdf('kuiperTest', cdfOrSample2 as CdfSpec);
  const xs = x.slice().sort((a, b) => a - b);
  let dPlus = 0;
  let dMinus = 0;
  for (let i = 0; i < n; i++) {
    const f = cdf(xs[i]);
    const dp = (i + 1) / n - f;
    const dm = f - i / n;
    if (dp > dPlus) dPlus = dp;
    if (dm > dMinus) dMinus = dm;
  }
  const v = dPlus + dMinus;
  return { statistic: v, pValue: _kuiperAsymptoticP(v, n) };
}

// =============================================================================
// 6. watsonUSquareTest (Mathematica: WatsonUSquareTest)
// =============================================================================

/** Asymptotic Watson U² survival function `2 * sum_{k>=1} (-1)^(k-1) exp(-2 k^2 pi^2 u2)`. */
function _watsonAsymptoticP(u2: number): number {
  if (u2 <= 0) return 1;
  const twoPiSq = 2 * Math.PI * Math.PI;
  let sum = 0;
  for (let k = 1; k <= 200; k++) {
    const term = (k % 2 === 1 ? 1 : -1) * Math.exp(-twoPiSq * k * k * u2);
    sum += term;
    if (Math.abs(term) <= 1e-16) break;
  }
  return Math.max(0, Math.min(1, 2 * sum));
}

/**
 * Watson's U² goodness-of-fit test (one-sample against a CDF, or two-sample comparison;
 * Mathematica `WatsonUSquareTest`).
 *
 * One-sample: `U² = W² - n * (mean(F(x_i)) - 0.5)²` where `W²` is the Cramér–von Mises
 * statistic (rotation-invariant on the circle).
 */
export function watsonUSquareTest(
  sample1: Vec | VectorMatrix,
  cdfOrSample2: CdfSpec | Vec | VectorMatrix = 'norm'
): { statistic: number; pValue: number } {
  const x = numberVector('watsonUSquareTest', sample1);
  const n = x.length;
  if (n < 2) throw new RangeError('watsonUSquareTest: sample must have at least 2 observations');
  if (hasNaN(x)) return { statistic: NaN, pValue: NaN };

  const isSecondVector =
    Array.isArray(cdfOrSample2) ||
    ArrayBuffer.isView(cdfOrSample2) ||
    (typeof cdfOrSample2 === 'object' && cdfOrSample2 !== null && !('cdf' in cdfOrSample2));

  if (isSecondVector) {
    const y = numberVector('watsonUSquareTest', cdfOrSample2 as Vec | VectorMatrix);
    const m = y.length;
    if (m < 2) {
      throw new RangeError('watsonUSquareTest: second sample must have at least 2 observations');
    }
    if (hasNaN(y)) return { statistic: NaN, pValue: NaN };
    const xs = x.slice().sort((a, b) => a - b);
    const ys = y.slice().sort((a, b) => a - b);
    const N = n + m;
    // Compute step differences d_k = F_n(z_k) - G_m(z_k) at each pooled order statistic.
    let i = 0;
    let j = 0;
    let sumD = 0;
    let sumD2 = 0;
    for (let k = 0; k < N; k++) {
      if (i < n && (j >= m || xs[i] <= ys[j])) i++;
      else j++;
      const d = i / n - j / m;
      sumD += d;
      sumD2 += d * d;
    }
    const u2 = ((n * m) / (N * N)) * (sumD2 - (sumD * sumD) / N);
    return { statistic: u2, pValue: _watsonAsymptoticP(u2) };
  }

  const cdf = _resolveCdf('watsonUSquareTest', cdfOrSample2 as CdfSpec);
  const xs = x.slice().sort((a, b) => a - b);
  let sumSq = 0;
  let sumU = 0;
  for (let i = 0; i < n; i++) {
    const u = cdf(xs[i]);
    sumU += u;
    const d = u - (2 * i + 1) / (2 * n);
    sumSq += d * d;
  }
  const uBar = sumU / n;
  const w2 = 1 / (12 * n) + sumSq;
  const u2 = w2 - n * (uBar - 0.5) * (uBar - 0.5);
  return { statistic: u2, pValue: _watsonAsymptoticP(u2) };
}
