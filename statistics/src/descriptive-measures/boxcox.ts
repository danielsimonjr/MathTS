/**
 * Box-Cox power transformation family matching `scipy.stats`:
 * - `boxcox_llf` (Row 82): exact Box-Cox log-likelihood function
 * - `boxcox_normmax` (Row 83): optimal lambda by `'pearsonr'`, `'mle'`, or `'all'`
 * - `boxcox` (Row 26): transform with explicit or MLE lambda + optional profile-likelihood CI
 * - `boxcox_normplot` (Row 84): probability plot correlation coefficient across lambda grid
 *
 * @packageDocumentation
 */
import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { chiSquaredQuantile, normalQuantile } from '../distribution-functions/cdf-quantile.js';

type NumericSequence = readonly number[] | Float64Array | VectorMatrix;

/** Method selector for {@link boxcox_normmax}. */
export type BoxCoxNormmaxMethod = 'pearsonr' | 'mle' | 'all';

/** Options for {@link boxcox_normmax}. */
export interface BoxCoxNormmaxOptions {
  /** Initial bracket `[a, b]` for the 1-D optimizer (default `[-2, 2]`). */
  brack?: readonly [number, number];
  /** Optimization objective: `'pearsonr'` (default), `'mle'`, or `'all'`. */
  method?: BoxCoxNormmaxMethod;
}

/** Options for {@link boxcox}. */
export interface BoxCoxOptions {
  /** Explicit transformation parameter `lambda` (if omitted, estimated by MLE). */
  lmbda?: number;
  /** Two-sided significance level in `(0, 1)` for a `(1 - alpha)` profile-likelihood CI on `lambda`. */
  alpha?: number;
}

/** Result of {@link boxcox} when `lmbda` is estimated automatically. */
export interface BoxCoxResult {
  /** Box-Cox transformed sample values. */
  transformed: number[];
  /** Maximum-likelihood Box-Cox transformation parameter `lambda`. */
  lambda: number;
  /** Optional `(1 - alpha)` profile-likelihood confidence interval `[minLambda, maxLambda]`. */
  confidenceInterval?: [number, number];
}

/** Options for {@link boxcox_normplot}. */
export interface BoxCoxNormplotOptions {
  /** Number of evenly spaced `lambda` values between `la` and `lb` (default `80`). */
  N?: number;
}

/** Result of {@link boxcox_normplot}. */
export interface BoxCoxNormplotResult {
  /** Grid of `lambda` values evaluated. */
  lmbdas: number[];
  /** Probability plot correlation coefficients corresponding to `lmbdas`. */
  ppcc: number[];
}

const NORMMAX_KEYS = new Set(['brack', 'method']);
const BOXCOX_KEYS = new Set(['lmbda', 'alpha']);
const NORMPLOT_KEYS = new Set(['N']);

function assertKeys(fn: string, obj: object, allowed: ReadonlySet<string>): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) throw new TypeError(`${fn}: unknown option "${key}"`);
  }
}

function validatePositiveSample(fn: string, input: NumericSequence): number[] {
  const xs = numberVector(fn, input);
  if (xs.length === 0) throw new RangeError(`${fn}: data must be non-empty`);
  for (let i = 0; i < xs.length; i++) {
    const v = xs[i];
    if (!Number.isFinite(v) || v <= 0) {
      throw new RangeError(`${fn}: data must be strictly positive and finite`);
    }
  }
  return xs;
}

/**
 * Evaluate the Box-Cox transform `y = (x^lmb - 1) / lmb` (or `ln(x)` at `lmb === 0`),
 * using `expm1(lmb * logx) / lmb` for stability near 0.
 */
function transformLogArray(logx: readonly number[], lmb: number): number[] {
  const n = logx.length;
  const out = new Array<number>(n);
  if (lmb === 0) {
    for (let i = 0; i < n; i++) out[i] = logx[i];
    return out;
  }
  for (let i = 0; i < n; i++) {
    out[i] = Math.expm1(lmb * logx[i]) / lmb;
  }
  return out;
}

/**
 * Compute Filliben's uniform order-statistic medians mapped to standard normal quantiles,
 * matching `scipy.stats._morestats._calc_uniform_order_statistic_medians`.
 */
function fillibenNormalOsm(n: number): number[] {
  const u = new Array<number>(n);
  if (n === 1) return [0];
  u[n - 1] = Math.pow(0.5, 1 / n);
  u[0] = 1 - u[n - 1];
  for (let i = 2; i < n; i++) {
    u[i - 1] = (i - 0.3175) / (n + 0.365);
  }
  const z = new Array<number>(n);
  for (let i = 0; i < n; i++) z[i] = normalQuantile(u[i]);
  return z;
}

function pearsonCorr(a: readonly number[], b: readonly number[]): number {
  const n = a.length;
  let ma = 0;
  let mb = 0;
  for (let i = 0; i < n; i++) {
    ma += a[i];
    mb += b[i];
  }
  ma /= n;
  mb /= n;
  let sab = 0;
  let saa = 0;
  let sbb = 0;
  for (let i = 0; i < n; i++) {
    const da = a[i] - ma;
    const db = b[i] - mb;
    sab += da * db;
    saa += da * da;
    sbb += db * db;
  }
  const denom = Math.sqrt(saa * sbb);
  if (!(denom > 0) || !Number.isFinite(denom)) return NaN;
  return sab / denom;
}

/**
 * Downhill bracket expansion (matching `scipy.optimize.bracket`) followed by
 * Brent's 1-D parabolic/golden-section minimization.
 */
function brentMinimize(
  f: (x: number) => number,
  xaInit: number,
  xbInit: number,
  tol = 1e-11,
  maxIter = 500
): number {
  const GOLD = 1.6180339887498949;
  const CGOLD = 0.3819660112501051;
  const GROW_LIMIT = 110.0;
  const TINY = 1e-21;

  let xa = xaInit;
  let xb = xbInit;
  let fa = f(xa);
  let fb = f(xb);
  if (fa < fb) {
    [xa, xb] = [xb, xa];
    [fa, fb] = [fb, fa];
  }
  let xc = xb + GOLD * (xb - xa);
  let fc = f(xc);
  let iter = 0;
  while (fc < fb && iter < 200) {
    iter++;
    const tmp1 = (xb - xa) * (fb - fc);
    const tmp2 = (xb - xc) * (fb - fa);
    const val = tmp2 - tmp1;
    const denom = Math.abs(val) < TINY ? 2 * TINY : 2 * val;
    let w = xb - ((xb - xc) * tmp2 - (xb - xa) * tmp1) / denom;
    const wlim = xb + GROW_LIMIT * (xc - xb);
    let fw: number;
    if ((w - xc) * (xb - w) > 0) {
      fw = f(w);
      if (fw < fc) {
        xa = xb;
        xb = w;
        fa = fb;
        fb = fw;
        break;
      } else if (fw > fb) {
        xc = w;
        fc = fw;
        break;
      }
      w = xc + GOLD * (xc - xb);
      fw = f(w);
    } else if ((w - wlim) * (wlim - xc) >= 0) {
      w = wlim;
      fw = f(w);
    } else if ((w - wlim) * (xc - w) > 0) {
      fw = f(w);
      if (fw < fc) {
        xb = xc;
        xc = w;
        w = xc + GOLD * (xc - xb);
        fb = fc;
        fc = fw;
        fw = f(w);
      }
    } else {
      w = xc + GOLD * (xc - xb);
      fw = f(w);
    }
    xa = xb;
    xb = xc;
    xc = w;
    fa = fb;
    fb = fc;
    fc = fw;
    if (!Number.isFinite(xc) || Math.abs(xc) > 1e6) break;
  }

  let a = xa < xc ? xa : xc;
  let b = xa < xc ? xc : xa;
  let x = xb;
  let w = x;
  let v = x;
  let fx = fb;
  let fw = fx;
  let fv = fx;
  let d = 0;
  let e = 0;

  for (let i = 0; i < maxIter; i++) {
    const xm = 0.5 * (a + b);
    const tol1 = tol * Math.abs(x) + 1e-12;
    const tol2 = 2 * tol1;
    if (Math.abs(x - xm) <= tol2 - 0.5 * (b - a)) {
      return x;
    }
    let useGolden = true;
    let u = x;
    if (Math.abs(e) > tol1) {
      const r = (x - w) * (fx - fv);
      let q = (x - v) * (fx - fw);
      let p = (x - v) * q - (x - w) * r;
      q = 2 * (q - r);
      if (q > 0) p = -p;
      else q = -q;
      const etemp = e;
      e = d;
      if (Math.abs(p) < Math.abs(0.5 * q * etemp) && p > q * (a - x) && p < q * (b - x)) {
        d = p / q;
        u = x + d;
        if (u - a < tol2 || b - u < tol2) {
          d = x < xm ? tol1 : -tol1;
        }
        useGolden = false;
      }
    }
    if (useGolden) {
      e = x >= xm ? a - x : b - x;
      d = CGOLD * e;
    }
    u = Math.abs(d) >= tol1 ? x + d : x + (d >= 0 ? tol1 : -tol1);
    const fu = f(u);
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

/** Brent's root finder (`brentq`) on `[a, b]` with `f(a) * f(b) <= 0`. */
function brentRoot(
  f: (x: number) => number,
  aInit: number,
  bInit: number,
  tol = 1e-11,
  maxIter = 200
): number {
  let a = aInit;
  let b = bInit;
  let fa = f(a);
  let fb = f(b);
  if (fa === 0) return a;
  if (fb === 0) return b;
  let c = a;
  let fc = fa;
  let d = b - a;
  let e = d;
  for (let i = 0; i < maxIter; i++) {
    if ((fb > 0 && fc > 0) || (fb < 0 && fc < 0)) {
      c = a;
      fc = fa;
      d = b - a;
      e = d;
    }
    if (Math.abs(fc) < Math.abs(fb)) {
      a = b;
      b = c;
      c = a;
      fa = fb;
      fb = fc;
      fc = fa;
    }
    const tol1 = 2 * 2.220446049250313e-16 * Math.abs(b) + 0.5 * tol;
    const xm = 0.5 * (c - b);
    if (Math.abs(xm) <= tol1 || fb === 0) return b;
    if (Math.abs(e) >= tol1 && Math.abs(fa) > Math.abs(fb)) {
      const s = fb / fa;
      let p: number;
      let q: number;
      if (a === c) {
        p = 2 * xm * s;
        q = 1 - s;
      } else {
        const q1 = fa / fc;
        const r = fb / fc;
        p = s * (2 * xm * q1 * (q1 - r) - (b - a) * (r - 1));
        q = (q1 - 1) * (r - 1) * (s - 1);
      }
      if (p > 0) q = -q;
      else p = -p;
      if (2 * p < Math.min(3 * xm * q - Math.abs(tol1 * q), Math.abs(e * q))) {
        e = d;
        d = p / q;
      } else {
        d = xm;
        e = d;
      }
    } else {
      d = xm;
      e = d;
    }
    a = b;
    fa = fb;
    b += Math.abs(d) > tol1 ? d : xm >= 0 ? tol1 : -tol1;
    fb = f(b);
  }
  return b;
}

function boxcoxLlfFromLog(lmb: number, logx: readonly number[], sumLogx: number): number {
  const n = logx.length;
  const y = transformLogArray(logx, lmb);
  let meanY = 0;
  for (let i = 0; i < n; i++) {
    if (!Number.isFinite(y[i])) return Number.NEGATIVE_INFINITY;
    meanY += y[i];
  }
  meanY /= n;
  let ss = 0;
  for (let i = 0; i < n; i++) {
    const d = y[i] - meanY;
    ss += d * d;
  }
  const variance = ss / n;
  if (!(variance > 0) || !Number.isFinite(variance)) {
    return Number.NEGATIVE_INFINITY;
  }
  return (lmb - 1) * sumLogx - 0.5 * n * Math.log(variance);
}

/**
 * Compute the Box-Cox log-likelihood function at `lmb`, matching `scipy.stats.boxcox_llf`.
 *
 * `llf(lmb) = (lmb - 1) * sum(ln(x)) - (N / 2) * ln(var(y))` where `y` is the Box-Cox
 * transform of `data` and `var` uses `ddof = 0`.
 *
 * @param lmb - Transformation exponent `lambda`
 * @param data - Strictly positive sample vector
 * @returns Box-Cox log-likelihood value
 * @throws TypeError when `lmb` is not a number
 * @throws RangeError when `data` is empty or contains non-positive/non-finite entries
 */
export function boxcox_llf(lmb: number, data: NumericSequence): number {
  if (typeof lmb !== 'number') {
    throw new TypeError('boxcox_llf: lmb must be a number');
  }
  if (Number.isNaN(lmb)) return NaN;
  const xs = validatePositiveSample('boxcox_llf', data);
  const logx = new Array<number>(xs.length);
  let sumLogx = 0;
  for (let i = 0; i < xs.length; i++) {
    const lx = Math.log(xs[i]);
    logx[i] = lx;
    sumLogx += lx;
  }
  return boxcoxLlfFromLog(lmb, logx, sumLogx);
}

function normmaxPearsonr(sortedLogx: readonly number[], brack: readonly [number, number]): number {
  const z = fillibenNormalOsm(sortedLogx.length);
  const negCorr = (lmb: number): number => {
    const y = transformLogArray(sortedLogx, lmb);
    const r = pearsonCorr(z, y);
    return Number.isFinite(r) ? -r : 1;
  };
  return brentMinimize(negCorr, brack[0], brack[1]);
}

function normmaxMle(
  logx: readonly number[],
  sumLogx: number,
  brack: readonly [number, number]
): number {
  const negLlf = (lmb: number): number => {
    const val = boxcoxLlfFromLog(lmb, logx, sumLogx);
    return Number.isFinite(val) ? -val : 1e300;
  };
  return brentMinimize(negLlf, brack[0], brack[1]);
}

/**
 * Compute the optimal Box-Cox transformation parameter `lambda` for strictly positive data,
 * matching `scipy.stats.boxcox_normmax`.
 *
 * @param x - Strictly positive sample vector (at least 2 distinct values)
 * @param opts - Optional `{ brack, method }` where `method` is `'pearsonr'` (default), `'mle'`, or `'all'`
 * @returns Optimal `lambda` (or `[pearsonrLambda, mleLambda]` when `method: 'all'`)
 */
export function boxcox_normmax(
  x: NumericSequence,
  opts?: BoxCoxNormmaxOptions & { method?: 'pearsonr' | 'mle' }
): number;
export function boxcox_normmax(
  x: NumericSequence,
  opts: BoxCoxNormmaxOptions & { method: 'all' }
): [number, number];
export function boxcox_normmax(
  x: NumericSequence,
  opts?: BoxCoxNormmaxOptions
): number | [number, number] {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('boxcox_normmax: options must be a plain object');
    }
    assertKeys('boxcox_normmax', opts, NORMMAX_KEYS);
  }
  const method: BoxCoxNormmaxMethod = opts?.method ?? 'pearsonr';
  if (method !== 'pearsonr' && method !== 'mle' && method !== 'all') {
    throw new TypeError("boxcox_normmax: method must be 'pearsonr', 'mle', or 'all'");
  }
  const brack: readonly [number, number] = opts?.brack ?? [-2, 2];
  if (
    !Array.isArray(brack) ||
    brack.length !== 2 ||
    typeof brack[0] !== 'number' ||
    typeof brack[1] !== 'number' ||
    !Number.isFinite(brack[0]) ||
    !Number.isFinite(brack[1]) ||
    brack[0] === brack[1]
  ) {
    throw new RangeError('boxcox_normmax: brack must be a pair of distinct finite numbers');
  }

  const xs = validatePositiveSample('boxcox_normmax', x);
  if (xs.length < 2) {
    throw new RangeError('boxcox_normmax: data must contain at least 2 observations');
  }
  const logx = new Array<number>(xs.length);
  let sumLogx = 0;
  let allSame = true;
  for (let i = 0; i < xs.length; i++) {
    if (xs[i] !== xs[0]) allSame = false;
    const lx = Math.log(xs[i]);
    logx[i] = lx;
    sumLogx += lx;
  }
  if (allSame) {
    throw new RangeError('boxcox_normmax: data must not be constant');
  }

  if (method === 'mle') {
    return normmaxMle(logx, sumLogx, brack);
  }
  const sortedLogx = [...logx].sort((a, b) => a - b);
  if (method === 'pearsonr') {
    return normmaxPearsonr(sortedLogx, brack);
  }
  return [normmaxPearsonr(sortedLogx, brack), normmaxMle(logx, sumLogx, brack)];
}

function findConfidenceInterval(
  logx: readonly number[],
  sumLogx: number,
  lmax: number,
  alpha: number
): [number, number] {
  const llfMax = boxcoxLlfFromLog(lmax, logx, sumLogx);
  const target = llfMax - 0.5 * chiSquaredQuantile(1 - alpha, 1);
  const diff = (lmb: number): number => boxcoxLlfFromLog(lmb, logx, sumLogx) - target;

  let lo = lmax - 0.5;
  let step = 0.5;
  while (diff(lo) > 0 && Math.abs(lo) < 1e4) {
    step *= 2;
    lo = lmax - step;
  }
  let hi = lmax + 0.5;
  step = 0.5;
  while (diff(hi) > 0 && Math.abs(hi) < 1e4) {
    step *= 2;
    hi = lmax + step;
  }
  const left = diff(lo) <= 0 ? brentRoot(diff, lo, lmax) : Number.NEGATIVE_INFINITY;
  const right = diff(hi) <= 0 ? brentRoot(diff, lmax, hi) : Number.POSITIVE_INFINITY;
  return [left, right];
}

/**
 * Box-Cox power transformation, matching `scipy.stats.boxcox`.
 *
 * - When `lmbda` is provided (as 2nd numeric argument or `{ lmbda }`), returns the
 *   transformed `number[]`.
 * - When `lmbda` is omitted, finds the MLE `lambda` maximizing {@link boxcox_llf} and
 *   returns `{ transformed, lambda, confidenceInterval? }`.
 *
 * @param x - Strictly positive sample vector
 * @param lmbdaOrOpts - Optional explicit `lambda` or options `{ lmbda?, alpha? }`
 * @returns Transformed array (explicit `lmbda`) or `{ transformed, lambda, confidenceInterval? }`
 */
export function boxcox(x: NumericSequence, lmbda: number): number[];
export function boxcox(x: NumericSequence, opts: { lmbda: number }): number[];
export function boxcox(x: NumericSequence, opts?: { alpha?: number }): BoxCoxResult;
export function boxcox(
  x: NumericSequence,
  lmbdaOrOpts?: number | BoxCoxOptions
): number[] | BoxCoxResult {
  let lmbda: number | undefined;
  let alpha: number | undefined;

  if (typeof lmbdaOrOpts === 'number') {
    lmbda = lmbdaOrOpts;
  } else if (lmbdaOrOpts !== undefined) {
    if (lmbdaOrOpts === null || typeof lmbdaOrOpts !== 'object' || Array.isArray(lmbdaOrOpts)) {
      throw new TypeError('boxcox: second argument must be a number or options object');
    }
    assertKeys('boxcox', lmbdaOrOpts, BOXCOX_KEYS);
    lmbda = lmbdaOrOpts.lmbda;
    alpha = lmbdaOrOpts.alpha;
  }

  const xs = validatePositiveSample('boxcox', x);
  const logx = new Array<number>(xs.length);
  let sumLogx = 0;
  for (let i = 0; i < xs.length; i++) {
    const lx = Math.log(xs[i]);
    logx[i] = lx;
    sumLogx += lx;
  }

  if (lmbda !== undefined) {
    if (typeof lmbda !== 'number' || !Number.isFinite(lmbda)) {
      throw new RangeError('boxcox: lmbda must be a finite number');
    }
    return transformLogArray(logx, lmbda);
  }

  if (xs.length < 2) {
    throw new RangeError('boxcox: data must contain at least 2 observations to estimate lambda');
  }
  let allSame = true;
  for (let i = 1; i < xs.length; i++) {
    if (xs[i] !== xs[0]) {
      allSame = false;
      break;
    }
  }
  if (allSame) {
    throw new RangeError('boxcox: data must not be constant when estimating lambda');
  }

  const bestLambda = normmaxMle(logx, sumLogx, [-2, 2]);
  const transformed = transformLogArray(logx, bestLambda);

  if (alpha !== undefined) {
    if (typeof alpha !== 'number' || !Number.isFinite(alpha) || alpha <= 0 || alpha >= 1) {
      throw new RangeError('boxcox: alpha must be strictly in (0, 1)');
    }
    const confidenceInterval = findConfidenceInterval(logx, sumLogx, bestLambda, alpha);
    return { transformed, lambda: bestLambda, confidenceInterval };
  }
  return { transformed, lambda: bestLambda };
}

/**
 * Compute parameters for a Box-Cox normality plot (`lmbdas` vs probability plot
 * correlation coefficient `ppcc`), matching `scipy.stats.boxcox_normplot`.
 *
 * @param x - Strictly positive sample vector (at least 2 observations)
 * @param la - Lower bound of `lambda` grid
 * @param lb - Upper bound of `lambda` grid
 * @param opts - Optional `{ N }` grid point count (default `80`)
 * @returns `{ lmbdas, ppcc }`
 */
export function boxcox_normplot(
  x: NumericSequence,
  la: number,
  lb: number,
  opts?: BoxCoxNormplotOptions
): BoxCoxNormplotResult {
  if (
    typeof la !== 'number' ||
    typeof lb !== 'number' ||
    !Number.isFinite(la) ||
    !Number.isFinite(lb)
  ) {
    throw new RangeError('boxcox_normplot: la and lb must be finite numbers');
  }
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('boxcox_normplot: options must be a plain object');
    }
    assertKeys('boxcox_normplot', opts, NORMPLOT_KEYS);
  }
  const N = opts?.N ?? 80;
  if (!Number.isInteger(N) || N < 1) {
    throw new RangeError('boxcox_normplot: N must be a positive integer');
  }

  const xs = validatePositiveSample('boxcox_normplot', x);
  if (xs.length < 2) {
    throw new RangeError('boxcox_normplot: data must contain at least 2 observations');
  }
  const sortedLogx = xs.map((v) => Math.log(v)).sort((a, b) => a - b);
  const z = fillibenNormalOsm(sortedLogx.length);

  const lmbdas = new Array<number>(N);
  const ppcc = new Array<number>(N);
  for (let i = 0; i < N; i++) {
    const lmb = N === 1 ? la : la + ((lb - la) * i) / (N - 1);
    lmbdas[i] = lmb;
    const y = transformLogArray(sortedLogx, lmb);
    ppcc[i] = pearsonCorr(z, y);
  }
  return { lmbdas, ppcc };
}
