import { scaledDeviationSums } from '@danielsimonjr/mathts-core/factory-substrate';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { erfcScalar } from '@danielsimonjr/mathts-core/special';
import {
  hasNaN,
  numberVector,
  vectorCoordinates,
  type ScientificVector,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  type f64,
  type TestAlternative,
  _mean,
  _variance,
  _assertAllowedOptionKeys,
  _assertAlternative,
  _zPValue,
} from './shared.js';

// =============================================================================
// Wave E + #1686 — Anderson-Darling (multi-dist), D'Agostino normaltest,
// skewtest, kurtosistest
// =============================================================================

/** Biased (population) skewness and Pearson kurtosis of a sample. */
function _skewKurt(a: f64[]): { skew: f64; kurtPearson: f64 } {
  const n = a.length;
  // The standardized moments do not change when the data is divided by an exact power of 2: see
  // `scaledDeviationSums` (#1280).
  const { m2, m3, m4 } = scaledDeviationSums(a, (x) => _mean(x));
  const mu2 = m2 / n;
  return { skew: m3 / n / Math.pow(mu2, 1.5), kurtPearson: m4 / n / (mu2 * mu2) };
}

/** Normality-test result (statistic + p-value). */
export interface NormalityTestResult {
  statistic: f64;
  pValue: f64;
}

/** Supported distribution names for {@link andersonDarlingTest}. */
export type AndersonDarlingDist =
  'norm' | 'expon' | 'logistic' | 'gumbel' | 'gumbel_l' | 'gumbel_r' | 'extreme1' | 'weibull_min';

/** Options for {@link andersonDarlingTest}. */
export interface AndersonDarlingOptions {
  /**
   * Distribution family to test against (default `'norm'`).
   * `'gumbel'`, `'gumbel_l'`, and `'extreme1'` are synonyms matching `scipy.stats.anderson`.
   */
  dist?: AndersonDarlingDist;
}

/** Extended result of {@link andersonDarlingTest} when options/dist are specified. */
export interface AndersonDarlingResult extends NormalityTestResult {
  criticalValues?: number[];
  significanceLevel?: number[];
  dist?: string;
}

const AD_ALLOWED_KEYS = new Set(['dist']);
const AD_VALID_DISTS = new Set([
  'norm',
  'expon',
  'logistic',
  'gumbel',
  'gumbel_l',
  'gumbel_r',
  'extreme1',
  'weibull_min',
]);

// SciPy 1.18.1 critical value tables (`scipy.stats._morestats._Avals_*`).
const AVALS_NORM = [0.561, 0.631, 0.752, 0.873, 1.035];
const AVALS_EXPON = [0.916, 1.062, 1.321, 1.591, 1.959];
const AVALS_GUMBEL = [0.474, 0.637, 0.757, 0.877, 1.038];
const AVALS_LOGISTIC = [0.426, 0.563, 0.66, 0.769, 0.906, 1.01];
const WEIBULL_C_GRID = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5];
const AVALS_WEIBULL: readonly (readonly number[])[] = [
  [0.292, 0.395, 0.467, 0.522, 0.617, 0.711, 0.836, 0.931],
  [0.295, 0.399, 0.471, 0.527, 0.623, 0.719, 0.845, 0.941],
  [0.298, 0.403, 0.476, 0.534, 0.631, 0.728, 0.856, 0.954],
  [0.301, 0.408, 0.483, 0.541, 0.64, 0.738, 0.869, 0.969],
  [0.305, 0.414, 0.49, 0.549, 0.65, 0.751, 0.885, 0.986],
  [0.309, 0.421, 0.498, 0.559, 0.662, 0.765, 0.902, 1.007],
  [0.314, 0.429, 0.508, 0.57, 0.676, 0.782, 0.923, 1.03],
  [0.32, 0.438, 0.519, 0.583, 0.692, 0.802, 0.947, 1.057],
  [0.327, 0.448, 0.532, 0.598, 0.711, 0.824, 0.974, 1.089],
  [0.334, 0.469, 0.547, 0.615, 0.732, 0.85, 1.006, 1.125],
  [0.342, 0.472, 0.563, 0.636, 0.757, 0.879, 1.043, 1.167],
];

function _round3(v: number): number {
  return Math.round(v * 1000) / 1000;
}

/** Linear interpolation of p-value from sorted critical values and significance probabilities. */
function _interpADProb(a2: number, crit: readonly number[], probs: readonly number[]): number {
  if (Number.isNaN(a2)) return NaN;
  if (a2 <= crit[0]) return probs[0];
  const last = crit.length - 1;
  if (a2 >= crit[last]) return probs[last];
  for (let i = 0; i < last; i++) {
    if (a2 >= crit[i] && a2 <= crit[i + 1]) {
      const t = (a2 - crit[i]) / (crit[i + 1] - crit[i]);
      return probs[i] + t * (probs[i + 1] - probs[i]);
    }
  }
  return probs[last];
}

/** Numerically stable log(Phi(z)) via erfcScalar. */
function _normLogCdf(z: number): number {
  if (z >= -6) return Math.log(0.5 * erfcScalar(-z / Math.SQRT2));
  // Asymptotic expansion for far left tail avoids underflow of erfc.
  const t = -z;
  return -0.5 * t * t - Math.log(t * Math.sqrt(2 * Math.PI)) + Math.log(1 - 1 / (t * t));
}

/** MLE for logistic (location a, scale b) via 2D Newton-Raphson on SciPy's score equations. */
function _fitLogisticMLE(x: readonly number[]): [number, number] {
  const n = x.length;
  let a = _mean(x.slice());
  let b = Math.sqrt(_variance(x.slice(), 1)) * (Math.sqrt(3) / Math.PI);
  if (!(b > 0)) b = 1;
  for (let iter = 0; iter < 50; iter++) {
    let f1 = -0.5 * n;
    let f2 = n;
    let j11 = 0;
    let j12 = 0;
    let j21 = 0;
    let j22 = 0;
    for (let i = 0; i < n; i++) {
      const u = (x[i] - a) / b;
      // p = 1 / (1 + exp(u)) = sigmoid(-u), q = 1 - p = sigmoid(u)
      const p = u >= 0 ? Math.exp(-u) / (1 + Math.exp(-u)) : 1 / (1 + Math.exp(u));
      const q = 1 - p;
      const pq = p * q;
      f1 += p;
      f2 += u * (2 * p - 1);
      // d(p)/da = pq / b, d(p)/db = u * pq / b
      j11 += pq / b;
      j12 += (u * pq) / b;
      // d(u*(2p-1))/da = -(2p-1)/b + 2*u*pq/b
      j21 += (-(2 * p - 1) + 2 * u * pq) / b;
      // d(u*(2p-1))/db = -u*(2p-1)/b + 2*u*u*pq/b
      j22 += (-u * (2 * p - 1) + 2 * u * u * pq) / b;
    }
    const det = j11 * j22 - j12 * j21;
    if (Math.abs(det) < 1e-30) break;
    const da = (f1 * j22 - f2 * j12) / det;
    const db = (j11 * f2 - j21 * f1) / det;
    a -= da;
    const nextB = b - db;
    b = nextB > 0 ? nextB : b * 0.5;
    if (Math.abs(da) <= 1e-12 * (1 + Math.abs(a)) && Math.abs(db) <= 1e-12 * (1 + b)) break;
  }
  return [a, b];
}

/** MLE for right-skewed Gumbel (loc, scale) via 1D monotone root on scale. */
function _fitGumbelRMLE(x: readonly number[]): [number, number] {
  const n = x.length;
  const xbar = _mean(x.slice());
  let xmin = x[0];
  for (let i = 1; i < n; i++) if (x[i] < xmin) xmin = x[i];
  const score = (beta: number): number => {
    let s0 = 0;
    let s1 = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.exp(-(x[i] - xmin) / beta);
      s0 += w;
      s1 += x[i] * w;
    }
    return xbar - s1 / s0 - beta;
  };
  let beta = Math.max(1e-8, (Math.sqrt(_variance(x.slice(), 1)) * Math.sqrt(6)) / Math.PI);
  // Bracket root: score(beta) > 0 for tiny beta and < 0 for huge beta.
  let lo = beta * 0.1;
  while (score(lo) <= 0 && lo > 1e-15) lo *= 0.1;
  let hi = beta * 10;
  while (score(hi) >= 0 && hi < 1e15) hi *= 10;
  for (let iter = 0; iter < 100; iter++) {
    const mid = 0.5 * (lo + hi);
    if (mid === lo || mid === hi || hi - lo <= 1e-14 * (1 + mid)) {
      beta = mid;
      break;
    }
    if (score(mid) > 0) lo = mid;
    else hi = mid;
    beta = mid;
  }
  let s0 = 0;
  for (let i = 0; i < n; i++) s0 += Math.exp(-(x[i] - xmin) / beta);
  const mu = xmin - beta * Math.log(s0 / n);
  return [mu, beta];
}

/**
 * 3-parameter Weibull-min MLE (shape m, loc u, scale s) matching SciPy `_weibull_fit_check`.
 * For a fixed loc `u < min(y)`, solves the exact monotone 1D shape equation `dnllf_dm(m, u) = 0`,
 * then solves `dnllf_du(m(u), u) = 0` for `u` via safeguarded bisection + Newton polish.
 */
function _fitWeibullMinMLE(y: readonly number[]): [number, number, number] {
  const n = y.length;
  const ymin = y[0];
  const ymax = y[n - 1];
  const spread = ymax - ymin;
  if (!(spread > 0)) {
    throw new RangeError('andersonDarlingTest: constant sample cannot fit weibull_min');
  }
  const solveM = (u: number): number => {
    const f = (m: number): number => {
      let sPow = 0;
      let sPowLog = 0;
      let sLog = 0;
      const scaleRef = ymax - u;
      for (let i = 0; i < n; i++) {
        const d = y[i] - u;
        const dr = d / scaleRef;
        const p = Math.pow(dr, m);
        const ld = Math.log(d);
        sPow += p;
        sPowLog += p * ld;
        sLog += ld;
      }
      return 1 / m - sPowLog / sPow + sLog / n;
    };
    let lo = 0.1;
    while (f(lo) < 0 && lo > 1e-6) lo *= 0.5;
    let hi = 2.0;
    while (f(hi) > 0 && hi < 1e4) hi *= 2;
    for (let it = 0; it < 80; it++) {
      const mid = 0.5 * (lo + hi);
      if (hi - lo <= 1e-13 * (1 + mid)) return mid;
      if (f(mid) > 0) lo = mid;
      else hi = mid;
    }
    return 0.5 * (lo + hi);
  };
  const dnllfDu = (u: number): { val: number; m: number } => {
    const m = solveM(u);
    const scaleRef = ymax - u;
    let sumInv = 0;
    let sumPm1 = 0;
    let sumPm = 0;
    for (let i = 0; i < n; i++) {
      const d = y[i] - u;
      const dr = d / scaleRef;
      const pm = Math.pow(dr, m);
      sumInv += 1 / d;
      sumPm += pm;
      sumPm1 += pm / d;
    }
    const val = ((m - 1) / m) * sumInv - (n * sumPm1) / sumPm;
    return { val, m };
  };
  // Search u in (-inf, ymin) where dnllf_du(u) = 0 with m >= 1.
  let uHi = ymin - 1e-9 * spread;
  let uLo = ymin - spread;
  let fHi = dnllfDu(uHi);
  // Step uLo further left until sign change (for shape > 1, dnllfDu > 0 near ymin and < 0 far left).
  let fLo = dnllfDu(uLo);
  for (let expand = 0; expand < 30 && fLo.val * fHi.val > 0; expand++) {
    uLo = ymin - (ymin - uLo) * 2;
    fLo = dnllfDu(uLo);
  }
  if (fLo.val * fHi.val > 0) {
    // Also try scanning finer grid near ymin in case of non-monotonicity.
    let found = false;
    const steps = 40;
    let prevU = uLo;
    let prevVal = fLo.val;
    for (let k = 1; k <= steps; k++) {
      const t = k / steps;
      const curU = ymin - Math.pow(10, 1 - 9 * t) * spread;
      const cur = dnllfDu(curU);
      if (cur.val * prevVal <= 0) {
        uLo = Math.min(prevU, curU);
        uHi = Math.max(prevU, curU);
        fLo = prevU < curU ? { val: prevVal, m: cur.m } : cur;
        fHi = prevU < curU ? cur : { val: prevVal, m: cur.m };
        found = true;
        break;
      }
      prevU = curU;
      prevVal = cur.val;
    }
    if (!found) {
      throw new RangeError(
        'andersonDarlingTest: MLE for 3-parameter weibull_min did not converge to an interior solution (loc < min(x), shape >= 1)'
      );
    }
  }
  let u = 0.5 * (uLo + uHi);
  let m = fHi.m;
  for (let it = 0; it < 80; it++) {
    u = 0.5 * (uLo + uHi);
    const cur = dnllfDu(u);
    m = cur.m;
    if (Math.abs(cur.val) < 1e-12 || uHi - uLo <= 1e-13 * (1 + Math.abs(u))) break;
    if (cur.val * fLo.val <= 0) {
      uHi = u;
      fHi = cur;
    } else {
      uLo = u;
      fLo = cur;
    }
  }
  if (m < 1 || Math.abs(u - ymin) <= 1e-12 * spread) {
    throw new RangeError(
      'andersonDarlingTest: weibull_min MLE converged to shape < 1 or loc == min(x)'
    );
  }
  let sumPow = 0;
  for (let i = 0; i < n; i++) sumPow += Math.pow(y[i] - u, m);
  const s = Math.pow(sumPow / n, 1 / m);
  return [m, u, s];
}

function _round3HalfToEven(v: number): number {
  const scaled = v * 1000;
  const f = Math.floor(scaled);
  const diff = scaled - f;
  if (diff > 0.5) return (f + 1) / 1000;
  if (diff < 0.5) return f / 1000;
  return (f % 2 === 0 ? f : f + 1) / 1000;
}

function _weibullCriticalValues(c: number): number[] {
  const clamped = Math.max(0, Math.min(0.5, c));
  const idx = Math.min(WEIBULL_C_GRID.length - 2, Math.floor(clamped / 0.05));
  const t = (clamped - WEIBULL_C_GRID[idx]) / (WEIBULL_C_GRID[idx + 1] - WEIBULL_C_GRID[idx]);
  const lo = AVALS_WEIBULL[idx];
  const hi = AVALS_WEIBULL[idx + 1];
  return lo.map((v, j) => _round3HalfToEven(v + t * (hi[j] - v) + 0.0005));
}

/**
 * Anderson-Darling goodness-of-fit test for `'norm'` (default), `'expon'`, `'logistic'`,
 * `'gumbel'` / `'gumbel_l'` / `'extreme1'`, `'gumbel_r'`, or `'weibull_min'`.
 *
 * Without a second argument, tests normality and returns `{ statistic, pValue }` matching
 * `scipy.stats.anderson(x, 'norm')` with the D'Agostino-Stephens p-value approximation.
 * With `opts` (`{ dist }` or a distribution name string), also includes `criticalValues`,
 * `significanceLevel`, and canonical `dist` matching `scipy.stats.anderson`.
 */
function andersonDarlingTestImpl(
  dataInput: ScientificVector,
  optsOrDist?: AndersonDarlingOptions | AndersonDarlingDist
): AndersonDarlingResult {
  const hasOpts = optsOrDist !== undefined;
  let distRaw: unknown = 'norm';
  if (hasOpts) {
    if (typeof optsOrDist === 'string') {
      distRaw = optsOrDist;
    } else {
      _assertAllowedOptionKeys('andersonDarlingTest', optsOrDist, AD_ALLOWED_KEYS);
      distRaw = optsOrDist.dist ?? 'norm';
    }
  }
  if (typeof distRaw !== 'string' || !AD_VALID_DISTS.has(distRaw)) {
    throw new TypeError(
      `andersonDarlingTest: dist must be one of ${[...AD_VALID_DISTS].join(', ')} (got ${JSON.stringify(distRaw)})`
    );
  }
  const dist = distRaw === 'gumbel' || distRaw === 'extreme1' ? 'gumbel_l' : distRaw;

  const data = vectorCoordinates('andersonDarlingTest', dataInput);
  const n = data.length;
  if (dist === 'norm' && !hasOpts && n < 8) {
    throw new Error('andersonDarlingTest: need at least 8 observations');
  }
  if (n < 2) {
    throw new RangeError('andersonDarlingTest: need at least 2 observations');
  }
  if (hasNaN(data)) {
    return hasOpts
      ? { statistic: NaN, pValue: NaN, criticalValues: [], significanceLevel: [], dist }
      : { statistic: NaN, pValue: NaN };
  }

  const sorted = data.slice().sort((p, q) => p - q);
  const logCdf = new Float64Array(n);
  const logSf = new Float64Array(n);
  let criticalValues: number[];
  let significanceLevel: number[];
  let pValue: f64;

  if (dist === 'norm') {
    if (n < 8) throw new Error('andersonDarlingTest: need at least 8 observations');
    const mean = _mean(sorted);
    const s = Math.sqrt(_variance(sorted, 1));
    for (let i = 0; i < n; i++) {
      const z = (sorted[i] - mean) / s;
      logCdf[i] = _normLogCdf(z);
      logSf[i] = _normLogCdf(-z);
    }
    const factor = 1 + 0.75 / n + 2.25 / (n * n);
    criticalValues = AVALS_NORM.map((v) => _round3(v / factor));
    significanceLevel = [15, 10, 5, 2.5, 1];
    let sumTerm = 0;
    for (let i = 0; i < n; i++) {
      sumTerm += ((2 * (i + 1) - 1) / n) * (logCdf[i] + logSf[n - 1 - i]);
    }
    const a2 = -n - sumTerm;
    const a2s = a2 * factor;
    if (a2s < 0.2) pValue = 1 - Math.exp(-13.436 + 101.14 * a2s - 223.73 * a2s * a2s);
    else if (a2s < 0.34) pValue = 1 - Math.exp(-8.318 + 42.796 * a2s - 59.938 * a2s * a2s);
    else if (a2s < 0.6) pValue = Math.exp(0.9177 - 4.279 * a2s - 1.38 * a2s * a2s);
    else if (a2s < 10) pValue = Math.exp(1.2937 - 5.709 * a2s + 0.0186 * a2s * a2s);
    else pValue = 0;
    pValue = Math.max(0, Math.min(1, pValue));
    return hasOpts
      ? { statistic: a2, pValue, criticalValues, significanceLevel, dist }
      : { statistic: a2, pValue };
  }

  if (dist === 'expon') {
    const xbar = _mean(sorted);
    if (!(xbar > 0) || sorted[0] < 0) {
      throw new RangeError(
        'andersonDarlingTest: exponential distribution requires non-negative observations with positive mean'
      );
    }
    for (let i = 0; i < n; i++) {
      const w = sorted[i] / xbar;
      logCdf[i] = Math.log(-Math.expm1(-w));
      logSf[i] = -w;
    }
    const factor = 1 + 0.6 / n;
    criticalValues = AVALS_EXPON.map((v) => _round3(v / factor));
    significanceLevel = [15, 10, 5, 2.5, 1];
  } else if (dist === 'logistic') {
    const [a, b] = _fitLogisticMLE(sorted);
    for (let i = 0; i < n; i++) {
      const w = (sorted[i] - a) / b;
      // log(1 / (1 + e^-w)) = -log1p(e^-w) for w >= 0, w - log1p(e^w) for w < 0
      logCdf[i] = w >= 0 ? -Math.log1p(Math.exp(-w)) : w - Math.log1p(Math.exp(w));
      logSf[i] = w >= 0 ? -w - Math.log1p(Math.exp(-w)) : -Math.log1p(Math.exp(w));
    }
    const factor = 1 + 0.25 / n;
    criticalValues = AVALS_LOGISTIC.map((v) => _round3(v / factor));
    significanceLevel = [25, 10, 5, 2.5, 1, 0.5];
  } else if (dist === 'gumbel_r') {
    const [mu, beta] = _fitGumbelRMLE(sorted);
    for (let i = 0; i < n; i++) {
      const w = (sorted[i] - mu) / beta;
      const ew = Math.exp(-w);
      logCdf[i] = -ew;
      logSf[i] = Math.log(-Math.expm1(-ew));
    }
    const factor = 1 + 0.2 / Math.sqrt(n);
    criticalValues = AVALS_GUMBEL.map((v) => _round3(v / factor));
    significanceLevel = [25, 10, 5, 2.5, 1];
  } else if (dist === 'gumbel_l') {
    const neg = sorted.map((v) => -v);
    const [muR, beta] = _fitGumbelRMLE(neg);
    const mu = -muR;
    for (let i = 0; i < n; i++) {
      const w = (sorted[i] - mu) / beta;
      const ew = Math.exp(w);
      logCdf[i] = Math.log(-Math.expm1(-ew));
      logSf[i] = -ew;
    }
    const factor = 1 + 0.2 / Math.sqrt(n);
    criticalValues = AVALS_GUMBEL.map((v) => _round3(v / factor));
    significanceLevel = [25, 10, 5, 2.5, 1];
  } else {
    // weibull_min
    const [m, loc, scale] = _fitWeibullMinMLE(sorted);
    for (let i = 0; i < n; i++) {
      const z = (sorted[i] - loc) / scale;
      const zm = Math.pow(z, m);
      logCdf[i] = Math.log(-Math.expm1(-zm));
      logSf[i] = -zm;
    }
    criticalValues = _weibullCriticalValues(1 / m);
    significanceLevel = [0.5, 0.75, 0.85, 0.9, 0.95, 0.975, 0.99, 0.995];
  }

  let sumTerm = 0;
  for (let i = 0; i < n; i++) {
    sumTerm += ((2 * (i + 1) - 1) / n) * (logCdf[i] + logSf[n - 1 - i]);
  }
  const a2 = -n - sumTerm;
  const sigProbs =
    dist === 'weibull_min'
      ? significanceLevel.map((s) => 1 - s)
      : significanceLevel.map((s) => s / 100);
  pValue = _interpADProb(a2, criticalValues, sigProbs);
  return { statistic: a2, pValue, criticalValues, significanceLevel, dist };
}

export const andersonDarlingTest = /* @__PURE__ */ mathTyped('andersonDarlingTest', {
  any: andersonDarlingTestImpl,
  'any, any': andersonDarlingTestImpl,
}) as typeof andersonDarlingTestImpl;

/** Options for {@link skewtest} and {@link kurtosistest}. */
export interface ShapeTestOptions {
  /** Alternative hypothesis: `'two-sided'` (default), `'less'`, or `'greater'`. */
  alternative?: TestAlternative;
}

const SHAPE_TEST_ALLOWED_KEYS = new Set(['alternative']);

/**
 * D'Agostino skewness test for normality (`scipy.stats.skewtest`).
 * Tests whether the sample skewness differs from that of a normal distribution (0).
 * Requires at least 8 observations.
 *
 * @param sample - Sample observations (length >= 8)
 * @param opts   - Optional `{ alternative?: 'two-sided' | 'less' | 'greater' }`
 * @returns `{ statistic, pValue }` where `statistic` is the z-score
 */
export function skewtest(
  sample: ScientificVector | Float64Array,
  opts?: ShapeTestOptions
): NormalityTestResult {
  _assertAllowedOptionKeys('skewtest', opts, SHAPE_TEST_ALLOWED_KEYS);
  const alternative = _assertAlternative('skewtest', opts?.alternative);
  const data = numberVector('skewtest', sample);
  const n = data.length;
  if (n < 8) {
    throw new RangeError(
      `skewtest: skewtest is not valid with less than 8 samples; ${n} samples were given`
    );
  }
  if (hasNaN(data)) return { statistic: NaN, pValue: NaN };
  const { skew } = _skewKurt(data);
  const y = skew * Math.sqrt(((n + 1) * (n + 3)) / (6 * (n - 2)));
  const beta2 =
    (3 * (n * n + 27 * n - 70) * (n + 1) * (n + 3)) / ((n - 2) * (n + 5) * (n + 7) * (n + 9));
  const w2 = -1 + Math.sqrt(2 * (beta2 - 1));
  const delta = 1 / Math.sqrt(0.5 * Math.log(w2));
  const alpha = Math.sqrt(2 / (w2 - 1));
  const yy = y === 0 ? 1 : y;
  const z = delta * Math.log(yy / alpha + Math.sqrt((yy / alpha) * (yy / alpha) + 1));
  return { statistic: z, pValue: _zPValue(z, alternative) };
}

/**
 * Anscombe-Glynn / D'Agostino kurtosis test for normality (`scipy.stats.kurtosistest`).
 * Tests whether the sample kurtosis differs from that of a normal distribution (3).
 * Requires at least 5 observations (recommended >= 20).
 *
 * @param sample - Sample observations (length >= 5)
 * @param opts   - Optional `{ alternative?: 'two-sided' | 'less' | 'greater' }`
 * @returns `{ statistic, pValue }` where `statistic` is the z-score
 */
export function kurtosistest(
  sample: ScientificVector | Float64Array,
  opts?: ShapeTestOptions
): NormalityTestResult {
  _assertAllowedOptionKeys('kurtosistest', opts, SHAPE_TEST_ALLOWED_KEYS);
  const alternative = _assertAlternative('kurtosistest', opts?.alternative);
  const data = numberVector('kurtosistest', sample);
  const n = data.length;
  if (n < 5) {
    throw new RangeError(
      `kurtosistest: kurtosistest only valid for n >= 5; ${n} samples were given`
    );
  }
  if (hasNaN(data)) return { statistic: NaN, pValue: NaN };
  const { kurtPearson } = _skewKurt(data);
  const E = (3 * (n - 1)) / (n + 1);
  const varb2 = (24 * n * (n - 2) * (n - 3)) / ((n + 1) * (n + 1) * (n + 3) * (n + 5));
  const xx = (kurtPearson - E) / Math.sqrt(varb2);
  const sqrtbeta1 =
    ((6 * (n * n - 5 * n + 2)) / ((n + 7) * (n + 9))) *
    Math.sqrt((6 * (n + 3) * (n + 5)) / (n * (n - 2) * (n - 3)));
  const A = 6 + (8 / sqrtbeta1) * (2 / sqrtbeta1 + Math.sqrt(1 + 4 / (sqrtbeta1 * sqrtbeta1)));
  const term1 = 1 - 2 / (9 * A);
  const denom = 1 + xx * Math.sqrt(2 / (A - 4));
  const term2 = denom === 0 ? NaN : Math.sign(denom) * Math.cbrt((1 - 2 / A) / Math.abs(denom));
  const z = (term1 - term2) / Math.sqrt(2 / (9 * A));
  return { statistic: z, pValue: _zPValue(z, alternative) };
}

/**
 * D'Agostino-Pearson omnibus normality test (scipy.stats.normaltest):
 * K2 = Z1^2 + Z2^2 (skew + kurtosis Z-tests), chi-square with 2 df, p = e^(-K2/2).
 */
export const dagostinoTest = /* @__PURE__ */ mathTyped('dagostinoTest', {
  any: dagostinoTestValue,
}) as typeof dagostinoTestValue;

function dagostinoTestValue(sample: ScientificVector): NormalityTestResult {
  const data = numberVector('dagostinoTest', sample);
  const n = data.length;
  if (n < 8) throw new Error('dagostinoTest: need at least 8 observations');
  const z1 = skewtest(data).statistic;
  const z2 = kurtosistest(data).statistic;
  const k2 = z1 * z1 + z2 * z2;
  return { statistic: k2, pValue: Math.exp(-k2 / 2) };
}
