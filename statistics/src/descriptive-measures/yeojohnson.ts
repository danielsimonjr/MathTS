/**
 * Yeo–Johnson power transformation, log-likelihood, maximum-likelihood parameter
 * estimation, and normality probability-plot correlation (`#1685` / STAT-4-p3).
 *
 * Matches `scipy.stats.yeojohnson`, `yeojohnson_llf`, `yeojohnson_normmax`, and
 * `yeojohnson_normplot` (SciPy 1.18.1), including overflow-safe log-variance
 * evaluation and bounded/bracketed Brent optimization.
 *
 * @packageDocumentation
 */
import { hasNaN, numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { normalQuantile } from '../distribution-functions/cdf-quantile.js';
import type { DescriptiveVector, NanPolicy } from './trimmed-and-winsorized.js';

const EPS = Number.EPSILON;
const SMALLEST_NORMAL = 2.2250738585072014e-308;
const GOLDEN_COMPLEMENT = 0.5 * (3 - Math.sqrt(5)); // ~0.3819660112501051
const GOLDEN_RATIO = 1.618033988749895;

/** Options for {@link yeojohnson}, {@link yeojohnson_llf}, and {@link yeojohnson_normmax}. */
export interface YeoJohnsonOptions {
  /** How to handle `NaN` entries (default `'propagate'`). */
  nanPolicy?: NanPolicy;
}

/** Result of {@link yeojohnson} when `lmbda` is estimated by maximum likelihood. */
export interface YeoJohnsonResult {
  /** Yeo–Johnson transformed observations. */
  transformed: number[];
  /** Maximum-likelihood transformation parameter `λ`. */
  lmbda: number;
}

/** Result of {@link yeojohnson_normplot}. */
export interface YeoJohnsonNormplotResult {
  /** Linearly spaced `λ` values spanning `[la, lb]`. */
  lmbdas: number[];
  /** Probability Plot Correlation Coefficient (PPCC) against the normal distribution. */
  ppcc: number[];
}

/** Bracket specification `[a, b]` or `[a, b, c]` for {@link yeojohnson_normmax}. */
export type YeoJohnsonBracket = readonly [number, number] | readonly [number, number, number];

function readVec(name: string, x: DescriptiveVector): number[] {
  if (
    x === null ||
    x === undefined ||
    !(
      Array.isArray(x) ||
      ArrayBuffer.isView(x) ||
      (typeof x === 'object' && 'toArray' in x && typeof x.toArray === 'function')
    )
  ) {
    throw new TypeError(`${name}: expected a numeric array, TypedArray, or Matrix`);
  }
  return numberVector(name, x);
}

function readNanPolicy(name: string, policy: NanPolicy | undefined): NanPolicy {
  const p = policy ?? 'propagate';
  if (p !== 'propagate' && p !== 'omit' && p !== 'raise') {
    throw new RangeError(`${name}: nanPolicy must be 'propagate', 'omit', or 'raise'`);
  }
  return p;
}

function logSumExp(vals: readonly number[]): number {
  let m = -Infinity;
  for (let i = 0; i < vals.length; i++) {
    if (vals[i] > m) m = vals[i];
  }
  if (!Number.isFinite(m)) return m;
  let s = 0;
  for (let i = 0; i < vals.length; i++) {
    s += Math.exp(vals[i] - m);
  }
  return m + Math.log(s);
}

/** Overflow-safe `log(var(exp(logx)))` matching SciPy `_morestats._log_var`. */
function logVarFromLogs(logx: readonly number[]): number {
  const n = logx.length;
  const logMean = logSumExp(logx) - Math.log(n);
  if (!Number.isFinite(logMean)) return -Infinity;
  const logTwoDiff = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const lx = logx[i];
    if (lx === logMean) {
      logTwoDiff[i] = -Infinity;
    } else {
      const hi = lx > logMean ? lx : logMean;
      const lo = lx > logMean ? logMean : lx;
      // log|exp(hi) - exp(lo)| = hi + log(1 - exp(lo - hi))
      logTwoDiff[i] = 2 * (hi + Math.log(-Math.expm1(lo - hi)));
    }
  }
  return logSumExp(logTwoDiff) - Math.log(n);
}

function popVariance(arr: readonly number[]): number {
  const n = arr.length;
  if (n === 0) return NaN;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += arr[i];
  const m = sum / n;
  if (!Number.isFinite(m)) return NaN;
  let ss = 0;
  let c = 0;
  for (let i = 0; i < n; i++) {
    const d = arr[i] - m;
    ss += d * d;
    c += d;
  }
  return Math.max(0, (ss - (c * c) / n) / n);
}

/** Element-wise Yeo–Johnson transformation for fixed `lmbda`. */
function yeojohnsonTransform(arr: readonly number[], lmbda: number): number[] {
  const n = arr.length;
  const out = new Array<number>(n);
  const nearZero = Math.abs(lmbda) < EPS;
  const nearTwo = Math.abs(lmbda - 2) < EPS;
  const twoMinus = 2 - lmbda;
  for (let i = 0; i < n; i++) {
    const v = arr[i];
    if (Number.isNaN(v)) {
      out[i] = NaN;
    } else if (v >= 0) {
      out[i] = nearZero ? Math.log1p(v) : Math.expm1(lmbda * Math.log1p(v)) / lmbda;
    } else {
      out[i] = nearTwo ? -Math.log1p(-v) : -Math.expm1(twoMinus * Math.log1p(-v)) / twoMinus;
    }
  }
  return out;
}

/**
 * Bounded 1-D minimization via Brent's method (`scipy.optimize.fminbound`),
 * guarding parabolic steps against non-finite objective values.
 */
function fminbound1d(
  fn: (x: number) => number,
  x1: number,
  x2: number,
  xtol = 1.48e-8,
  maxiter = 500
): number {
  let a = x1;
  let b = x2;
  let x = a + GOLDEN_COMPLEMENT * (b - a);
  let w = x;
  let v = x;
  let fx = fn(x);
  let fw = fx;
  let fv = fx;
  let d = 0;
  let e = 0;
  const sqrtEps = Math.sqrt(EPS);

  for (let iter = 0; iter < maxiter; iter++) {
    const xm = 0.5 * (a + b);
    const tol1 = sqrtEps * Math.abs(x) + xtol / 3;
    const tol2 = 2 * tol1;
    if (Math.abs(x - xm) <= tol2 - 0.5 * (b - a)) {
      return x;
    }

    let useGolden = true;
    if (Math.abs(e) > tol1 && Number.isFinite(fx) && Number.isFinite(fw) && Number.isFinite(fv)) {
      const r = (x - w) * (fx - fv);
      let q = (x - v) * (fx - fw);
      let p = (x - v) * q - (x - w) * r;
      q = 2 * (q - r);
      if (q > 0) p = -p;
      else q = -q;
      const eTemp = e;
      e = d;
      if (
        Number.isFinite(p) &&
        Number.isFinite(q) &&
        q > 0 &&
        Math.abs(p) < Math.abs(0.5 * q * eTemp) &&
        p > q * (a - x) &&
        p < q * (b - x)
      ) {
        d = p / q;
        const uTrial = x + d;
        if (uTrial - a < tol2 || b - uTrial < tol2) {
          d = x < xm ? tol1 : -tol1;
        }
        useGolden = false;
      }
    }

    if (useGolden) {
      e = x >= xm ? a - x : b - x;
      d = GOLDEN_COMPLEMENT * e;
    }

    const u = Math.abs(d) >= tol1 ? x + d : x + (d >= 0 ? tol1 : -tol1);
    const fu = fn(u);

    if (fu <= fx) {
      if (u >= x) a = x;
      else b = x;
      v = w;
      fv = fw;
      w = x;
      fw = fx;
      x = u;
      fx = fu;
    } else {
      if (u < x) a = u;
      else b = u;
      if (fu <= fw || w === x) {
        v = w;
        fv = fw;
        w = u;
        fw = fu;
      } else if (fu <= fv || v === x || v === w) {
        v = u;
        fv = fu;
      }
    }
  }
  return x;
}

/** Downhill bracket expansion matching `scipy.optimize.bracket`. */
function expandBracket(
  fn: (x: number) => number,
  xa0: number,
  xb0: number
): [number, number, number] {
  let xa = xa0;
  let xb = xb0;
  let fa = fn(xa);
  let fb = fn(xb);
  if (fa < fb) {
    const tx = xa;
    xa = xb;
    xb = tx;
    const tf = fa;
    fa = fb;
    fb = tf;
  }
  let xc = xb + GOLDEN_RATIO * (xb - xa);
  let fc = fn(xc);
  for (let iter = 0; iter < 100 && fc < fb; iter++) {
    const tmp1 = (xb - xa) * (fb - fc);
    const tmp2 = (xb - xc) * (fb - fa);
    const val = tmp2 - tmp1;
    const denom = Math.abs(val) < 1e-21 ? 2e-21 : 2 * val;
    let w = xb - ((xb - xc) * tmp2 - (xb - xa) * tmp1) / denom;
    const wlim = xb + 100 * (xc - xb);
    let fw: number;
    if ((w - xc) * (xb - w) > 0) {
      fw = fn(w);
      if (fw < fc) return [xb, w, xc];
      if (fw > fb) return [xa, xb, w];
      w = xc + GOLDEN_RATIO * (xc - xb);
      fw = fn(w);
    } else if ((w - wlim) * (wlim - xc) >= 0) {
      w = wlim;
      fw = fn(w);
    } else if ((w - wlim) * (xc - w) > 0) {
      fw = fn(w);
      if (fw < fc) {
        xb = xc;
        xc = w;
        w = xc + GOLDEN_RATIO * (xc - xb);
        fb = fc;
        fc = fw;
        fw = fn(w);
      }
    } else {
      w = xc + GOLDEN_RATIO * (xc - xb);
      fw = fn(w);
    }
    xa = xb;
    xb = xc;
    xc = w;
    fa = fb;
    fb = fc;
    fc = fw;
  }
  return [xa, xb, xc];
}

/** Unconstrained Brent minimization on a 2- or 3-point bracket (`scipy.optimize.brent`). */
function brentMinimize(fn: (x: number) => number, brack: YeoJohnsonBracket, tol = 1.48e-8): number {
  let xa: number;
  let xb: number;
  let xc: number;
  if (brack.length === 2) {
    [xa, xb, xc] = expandBracket(fn, brack[0], brack[1]);
  } else {
    [xa, xb, xc] = brack;
    const fa = fn(xa);
    const fb = fn(xb);
    const fc = fn(xc);
    if (!(fb < fa && fb < fc)) {
      [xa, xb, xc] = expandBracket(fn, xa, xc);
    }
  }
  const lo = Math.min(xa, xc);
  const hi = Math.max(xa, xc);
  return fminbound1d(fn, lo, hi, tol, 500);
}

/**
 * Yeo–Johnson log-likelihood function (`scipy.stats.yeojohnson_llf`).
 *
 * Computes the exact normal-model profile log-likelihood for transforming `data`
 * with parameter `lmb`. Uses log-domain variance calculation for all-nonnegative
 * and all-negative inputs to prevent floating-point overflow at extreme `lmb`.
 *
 * @param lmb - Yeo–Johnson transformation parameter `λ`.
 * @param data - Input sample.
 * @param opts - Optional `{ nanPolicy }`.
 */
export function yeojohnson_llf(
  lmb: number,
  data: DescriptiveVector,
  opts?: YeoJohnsonOptions
): number {
  if (typeof lmb !== 'number') {
    throw new TypeError('yeojohnson_llf: lmb must be a number');
  }
  const arr = readVec('yeojohnson_llf', data);
  const policy = readNanPolicy('yeojohnson_llf', opts?.nanPolicy);

  let clean = arr;
  if (hasNaN(arr)) {
    if (policy === 'raise') throw new RangeError('yeojohnson_llf: input contains NaN');
    if (policy === 'propagate') return NaN;
    clean = arr.filter((v) => !Number.isNaN(v));
  }
  if (clean.length === 0 || Number.isNaN(lmb)) return NaN;

  const n = clean.length;
  let allNonNeg = true;
  let allNeg = true;
  let jacSum = 0;
  for (let i = 0; i < n; i++) {
    const v = clean[i];
    if (v < 0) allNonNeg = false;
    else allNeg = false;
    jacSum += Math.sign(v) * Math.log1p(Math.abs(v));
  }

  let logvar: number;
  if (allNonNeg) {
    if (Math.abs(lmb) < EPS) {
      const logs = clean.map((v) => Math.log1p(v));
      const sigma = popVariance(logs);
      logvar = sigma >= SMALLEST_NORMAL ? Math.log(sigma) : -Infinity;
    } else {
      const scaled = clean.map((v) => lmb * Math.log1p(v));
      logvar = logVarFromLogs(scaled) - 2 * Math.log(Math.abs(lmb));
    }
  } else if (allNeg) {
    if (Math.abs(lmb - 2) < EPS) {
      const logs = clean.map((v) => Math.log1p(-v));
      const sigma = popVariance(logs);
      logvar = sigma >= SMALLEST_NORMAL ? Math.log(sigma) : -Infinity;
    } else {
      const twoMinus = 2 - lmb;
      const scaled = clean.map((v) => twoMinus * Math.log1p(-v));
      logvar = logVarFromLogs(scaled) - 2 * Math.log(Math.abs(twoMinus));
    }
  } else {
    const y = yeojohnsonTransform(clean, lmb);
    const sigma = popVariance(y);
    logvar = sigma >= SMALLEST_NORMAL ? Math.log(sigma) : -Infinity;
  }

  return (-n / 2) * logvar + (lmb - 1) * jacSum;
}

/**
 * Compute optimal Yeo–Johnson transformation parameter `λ` maximizing the
 * log-likelihood function (`scipy.stats.yeojohnson_normmax`).
 *
 * When `brack` is omitted, uses SciPy's overflow-safe adaptive search interval
 * with bounded Brent minimization (`xtol = 1.48e-8`). When `brack` is provided,
 * performs bracketed Brent minimization starting from `brack`.
 *
 * @param x - Input sample (must contain finite values).
 * @param brack - Optional initial bracket `[a, b]` or `[a, b, c]`.
 * @param opts - Optional `{ nanPolicy }`.
 */
export function yeojohnson_normmax(
  x: DescriptiveVector,
  brack?: YeoJohnsonBracket | null,
  opts?: YeoJohnsonOptions
): number {
  const arr = readVec('yeojohnson_normmax', x);
  const policy = readNanPolicy('yeojohnson_normmax', opts?.nanPolicy);

  let clean = arr;
  if (hasNaN(arr)) {
    if (policy === 'raise') throw new RangeError('yeojohnson_normmax: input contains NaN');
    if (policy === 'propagate') return NaN;
    clean = arr.filter((v) => !Number.isNaN(v));
  }
  if (clean.length === 0) return NaN;

  let maxAbs = 0;
  let allZero = true;
  let allNeg = true;
  let anyNeg = false;
  for (let i = 0; i < clean.length; i++) {
    const v = clean[i];
    if (!Number.isFinite(v)) {
      throw new RangeError('yeojohnson_normmax: Yeo-Johnson input must be finite');
    }
    if (v !== 0) allZero = false;
    if (v < 0) anyNeg = true;
    else allNeg = false;
    const av = Math.abs(v);
    if (av > maxAbs) maxAbs = av;
  }
  if (allZero) return 1.0;

  const negLlf = (lmbda: number): number => {
    const llf = yeojohnson_llf(lmbda, clean);
    if (!Number.isFinite(llf)) return Infinity;
    return -llf;
  };

  if (brack !== undefined && brack !== null) {
    if (
      !Array.isArray(brack) ||
      (brack.length !== 2 && brack.length !== 3) ||
      brack.some((b) => typeof b !== 'number' || !Number.isFinite(b))
    ) {
      throw new TypeError('yeojohnson_normmax: brack must be a [a, b] or [a, b, c] finite tuple');
    }
    return brentMinimize(negLlf, brack, 1.48e-8);
  }

  const log1pMaxX = Math.log1p(20 * maxAbs);
  const logEps = Math.log(EPS);
  const logTiny = (Math.log(SMALLEST_NORMAL) - logEps) / 2;
  const logMax = (Math.log(Number.MAX_VALUE) + logEps) / 2;
  let lb = logTiny / log1pMaxX;
  let ub = logMax / log1pMaxX;
  if (allNeg) {
    const nextLb = 2 - ub;
    const nextUb = 2 - lb;
    lb = nextLb;
    ub = nextUb;
  } else if (anyNeg) {
    lb = Math.max(2 - ub, lb);
    ub = Math.min(2 - lb, ub);
  }
  return fminbound1d(negLlf, lb, ub, 1.48e-8, 500);
}

/**
 * Yeo–Johnson power transformation with fixed `lmbda` (`scipy.stats.yeojohnson`).
 */
export function yeojohnson(x: DescriptiveVector, lmbda: number, opts?: YeoJohnsonOptions): number[];
/**
 * Yeo–Johnson power transformation with automatic MLE parameter selection
 * (`scipy.stats.yeojohnson`).
 */
export function yeojohnson(
  x: DescriptiveVector,
  lmbda?: null,
  opts?: YeoJohnsonOptions
): YeoJohnsonResult;
/**
 * Yeo–Johnson power transformation (`scipy.stats.yeojohnson`).
 *
 * Accepts positive, zero, and negative values. When `lmbda` is provided, returns
 * the transformed array directly; when `lmbda` is omitted or `null`, finds the
 * MLE `lmbda` via {@link yeojohnson_normmax} and returns `{ transformed, lmbda }`.
 *
 * @param x - Input sample.
 * @param lmbda - Optional fixed transformation parameter `λ`.
 * @param opts - Optional `{ nanPolicy }`.
 */
export function yeojohnson(
  x: DescriptiveVector,
  lmbda?: number | null,
  opts?: YeoJohnsonOptions
): number[] | YeoJohnsonResult {
  const arr = readVec('yeojohnson', x);
  const policy = readNanPolicy('yeojohnson', opts?.nanPolicy);

  if (lmbda !== undefined && lmbda !== null) {
    if (typeof lmbda !== 'number') {
      throw new TypeError('yeojohnson: lmbda must be a number or null');
    }
    if (arr.length === 0) return [];
    if (policy === 'raise' && hasNaN(arr)) {
      throw new RangeError('yeojohnson: input contains NaN');
    }
    return yeojohnsonTransform(arr, lmbda);
  }

  if (arr.length === 0) return { transformed: [], lmbda: NaN };
  const lmax = yeojohnson_normmax(arr, null, { nanPolicy: policy });
  const transformed = Number.isNaN(lmax) ? arr.map(() => NaN) : yeojohnsonTransform(arr, lmax);
  return { transformed, lmbda: lmax };
}

/** Filliben's uniform order-statistic medians (`scipy.stats._morestats._calc_uniform_order_statistic_medians`). */
function uniformOrderStatisticMedians(n: number): number[] {
  const v = new Array<number>(n);
  if (n === 1) {
    v[0] = 0.5;
    return v;
  }
  const hi = 0.5 ** (1 / n);
  v[n - 1] = hi;
  v[0] = 1 - hi;
  for (let k = 1; k < n - 1; k++) {
    v[k] = (k + 1 - 0.3175) / (n + 0.365);
  }
  return v;
}

function pearsonCorrelation(a: readonly number[], b: readonly number[]): number {
  const n = a.length;
  let ma = 0;
  let mb = 0;
  for (let i = 0; i < n; i++) {
    ma += a[i];
    mb += b[i];
  }
  ma /= n;
  mb /= n;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    const da = a[i] - ma;
    const db = b[i] - mb;
    sxx += da * da;
    syy += db * db;
    sxy += da * db;
  }
  const denom = Math.sqrt(sxx * syy);
  if (denom === 0) return 0;
  const r = sxy / denom;
  return r > 1 ? 1 : r < -1 ? -1 : r;
}

/**
 * Compute parameters for a Yeo–Johnson normality plot (`scipy.stats.yeojohnson_normplot`).
 *
 * Evaluates the normal probability-plot correlation coefficient (PPCC) of the
 * Yeo–Johnson transformed sample at `N` (default `80`) linearly spaced values of `λ`
 * across `[la, lb]`, using Filliben's order-statistic medians.
 *
 * @param x - Input sample.
 * @param la - Lower bound for `λ`.
 * @param lb - Upper bound for `λ` (`lb > la`).
 * @param N - Number of grid points (default `80`).
 */
export function yeojohnson_normplot(
  x: DescriptiveVector,
  la: number,
  lb: number,
  N = 80
): YeoJohnsonNormplotResult {
  const arr = readVec('yeojohnson_normplot', x);
  if (
    typeof la !== 'number' ||
    typeof lb !== 'number' ||
    !Number.isFinite(la) ||
    !Number.isFinite(lb)
  ) {
    throw new TypeError('yeojohnson_normplot: la and lb must be finite numbers');
  }
  if (!(lb > la)) {
    throw new RangeError('yeojohnson_normplot: lb must be strictly greater than la');
  }
  if (typeof N !== 'number' || !Number.isInteger(N) || N < 1) {
    throw new RangeError('yeojohnson_normplot: N must be a positive integer');
  }
  const n = arr.length;
  if (n === 0) return { lmbdas: [], ppcc: [] };

  const lmbdas = new Array<number>(N);
  if (N === 1) {
    lmbdas[0] = la;
  } else {
    const step = (lb - la) / (N - 1);
    for (let i = 0; i < N; i++) {
      lmbdas[i] = i === N - 1 ? lb : la + i * step;
    }
  }

  const u = uniformOrderStatisticMedians(n);
  const osm = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    osm[i] = normalQuantile(u[i]);
  }

  const ppcc = new Array<number>(N);
  const containsNaN = hasNaN(arr);
  for (let i = 0; i < N; i++) {
    if (containsNaN) {
      ppcc[i] = NaN;
      continue;
    }
    const z = yeojohnsonTransform(arr, lmbdas[i]).sort((p, q) => p - q);
    ppcc[i] = z.every(Number.isFinite) ? pearsonCorrelation(osm, z) : NaN;
  }

  return { lmbdas, ppcc };
}
