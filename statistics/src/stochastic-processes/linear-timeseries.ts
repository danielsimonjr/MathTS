/**
 * Linear and conditional-heteroscedastic discrete-time stochastic processes:
 * AR, MA, ARMA, ARIMA, SARMA, SARIMA, FARIMA, ARCH, GARCH, and `TimeSeriesInvertibility`.
 *
 * All constructors return deeply frozen plain specification objects (`{ category: 'StochasticProcess', kind, ... }`)
 * exposing exact closed-form moments, autocovariances, spectral densities, stationarity, and invertibility.
 */

import { lgammaNumber } from '@danielsimonjr/mathts-core/internal';
import {
  requireStochasticFinite,
  assertStochasticFiniteVector,
  assertNonNegativeFinite,
  assertNonNegativeInteger,
  assertPositiveFinite,
  assertPositiveInteger,
  companionSpectralRadius,
  diffPoly,
  polyMultiply,
  seasonalDiffPoly,
  solveLinear,
} from './helpers.js';

/** Seasonal specification for {@link SARMAProcess}. */
export interface SARMASeasonalSpec {
  /** Seasonal period `s >= 1`. */
  readonly s: number;
  /** Seasonal AR coefficients `[alpha_1, ..., alpha_P]`. */
  readonly alpha: readonly number[];
  /** Seasonal MA coefficients `[beta_1, ..., beta_Q]`. */
  readonly beta: readonly number[];
}

/** Tuple or object seasonal specification for {@link SARMAProcess}. */
export type SARMASeasonalInput =
  SARMASeasonalSpec | readonly [number, readonly number[], readonly number[]];

/** Seasonal specification for {@link SARIMAProcess}. */
export interface SARIMASeasonalSpec {
  /** Seasonal period `s >= 1`. */
  readonly s: number;
  /** Seasonal AR coefficients `[alpha_1, ..., alpha_P]`. */
  readonly alpha: readonly number[];
  /** Seasonal differencing order `D >= 0`. */
  readonly D: number;
  /** Seasonal MA coefficients `[beta_1, ..., beta_Q]`. */
  readonly beta: readonly number[];
}

/** Tuple or object seasonal specification for {@link SARIMAProcess}. */
export type SARIMASeasonalInput =
  SARIMASeasonalSpec | readonly [number, readonly number[], number, readonly number[]];

/** Shared interface for linear discrete-time stochastic processes. */
export interface BaseLinearProcess<K extends string> {
  readonly category: 'StochasticProcess';
  readonly kind: K;
  readonly timeType: 'discrete';
  readonly c: number;
  readonly v: number;
  readonly isStationary: boolean;
  readonly isInvertible: boolean;
  /** Exact theoretical mean (stationary mean, or `NaN` for non-stationary integrated processes). */
  readonly mean: (t?: number) => number;
  /** Exact theoretical stationary variance (`NaN` if non-stationary). */
  readonly variance: (t?: number) => number;
  /** Exact theoretical covariance `Cov(X_s, X_t)`. */
  readonly covariance: (s: number, t: number) => number;
  /** Exact theoretical autocovariance at integer lag `h`. */
  readonly autocovariance: (lag: number) => number;
  /** Exact analytical power spectral density `S(omega)` at angular frequency `omega`. */
  readonly spectralDensity: (omega: number) => number;
}

/** Frozen specification of an autoregressive process AR(p). */
export interface ARProcessSpec extends BaseLinearProcess<'ARProcess'> {
  readonly a: readonly number[];
  readonly p: number;
  readonly init?: readonly number[];
}

/** Frozen specification of a moving-average process MA(q). */
export interface MAProcessSpec extends BaseLinearProcess<'MAProcess'> {
  readonly b: readonly number[];
  readonly q: number;
  readonly init?: readonly number[];
}

/** Frozen specification of an ARMA(p, q) process. */
export interface ARMAProcessSpec extends BaseLinearProcess<'ARMAProcess'> {
  readonly a: readonly number[];
  readonly b: readonly number[];
  readonly p: number;
  readonly q: number;
  readonly init?: readonly number[];
}

/** Frozen specification of an ARIMA(p, d, q) process. */
export interface ARIMAProcessSpec extends BaseLinearProcess<'ARIMAProcess'> {
  readonly a: readonly number[];
  readonly d: number;
  readonly b: readonly number[];
  readonly p: number;
  readonly q: number;
  readonly effectiveAR: readonly number[];
  readonly init?: readonly number[];
}

/** Frozen specification of a seasonal ARMA process. */
export interface SARMAProcessSpec extends BaseLinearProcess<'SARMAProcess'> {
  readonly a: readonly number[];
  readonly b: readonly number[];
  readonly seasonal: SARMASeasonalSpec;
  readonly effectiveAR: readonly number[];
  readonly effectiveMA: readonly number[];
  readonly init?: readonly number[];
}

/** Frozen specification of a seasonal ARIMA process. */
export interface SARIMAProcessSpec extends BaseLinearProcess<'SARIMAProcess'> {
  readonly a: readonly number[];
  readonly d: number;
  readonly b: readonly number[];
  readonly seasonal: SARIMASeasonalSpec;
  readonly effectiveAR: readonly number[];
  readonly effectiveMA: readonly number[];
  readonly totalDiffPoly: readonly number[];
  readonly init?: readonly number[];
}

/** Frozen specification of a fractionally integrated ARMA process FARIMA(p, d, q). */
export interface FARIMAProcessSpec extends BaseLinearProcess<'FARIMAProcess'> {
  readonly a: readonly number[];
  readonly d: number;
  readonly b: readonly number[];
  readonly p: number;
  readonly q: number;
  readonly init?: readonly number[];
}

/** Frozen specification of an ARCH(q) conditional heteroscedasticity process. */
export interface ARCHProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'ARCHProcess';
  readonly timeType: 'discrete';
  readonly kappa: number;
  readonly alpha: readonly number[];
  readonly q: number;
  readonly isStationary: boolean;
  readonly init?: readonly number[];
  /** Exact theoretical unconditional mean (`0`). */
  readonly mean: (t?: number) => number;
  /** Exact unconditional variance `kappa / (1 - sum(alpha))` (or `Infinity` if non-stationary). */
  readonly variance: (t?: number) => number;
  /** Exact covariance (`variance()` when `s === t`, `0` otherwise for martingale-difference ARCH). */
  readonly covariance: (s: number, t: number) => number;
  /** Exact excess-or-total kurtosis for stationary ARCH(1) (`3(1 - a^2)/(1 - 3a^2)` when `3a^2 < 1`). */
  readonly kurtosis: () => number;
}

/** Frozen specification of a GARCH(p, q) conditional heteroscedasticity process. */
export interface GARCHProcessSpec {
  readonly category: 'StochasticProcess';
  readonly kind: 'GARCHProcess';
  readonly timeType: 'discrete';
  readonly kappa: number;
  readonly alpha: readonly number[];
  readonly beta: readonly number[];
  readonly q: number;
  readonly p: number;
  readonly isStationary: boolean;
  readonly init?: readonly number[];
  /** Exact theoretical unconditional mean (`0`). */
  readonly mean: (t?: number) => number;
  /** Exact unconditional variance `kappa / (1 - sum(alpha) - sum(beta))`. */
  readonly variance: (t?: number) => number;
  /** Exact covariance (`variance()` when `s === t`, `0` otherwise). */
  readonly covariance: (s: number, t: number) => number;
  /** Exact fourth-moment kurtosis for stationary GARCH(1, 1) when finite. */
  readonly kurtosis: () => number;
}

/** Union of all linear and volatility time-series process specifications. */
export type LinearTimeSeriesProcess =
  | ARProcessSpec
  | MAProcessSpec
  | ARMAProcessSpec
  | ARIMAProcessSpec
  | SARMAProcessSpec
  | SARIMAProcessSpec
  | FARIMAProcessSpec
  | ARCHProcessSpec
  | GARCHProcessSpec;

// ---------------------------------------------------------------------------
// Exact ARMA / SARMA / FARIMA mathematical kernels
// ---------------------------------------------------------------------------

/**
 * Compute infinite-order MA weights `psi[0..maxOrder]` for ARMA(a, b):
 * `psi[0] = 1`, `psi[k] = b_k + sum_{i=1}^{min(p, k)} a_i * psi[k - i]`.
 */
export function armaPsiWeights(
  a: readonly number[],
  b: readonly number[],
  maxOrder: number
): number[] {
  const p = a.length;
  const q = b.length;
  const psi = new Array<number>(maxOrder + 1).fill(0);
  psi[0] = 1;
  for (let k = 1; k <= maxOrder; k++) {
    let val = k <= q ? b[k - 1] : 0;
    const lim = Math.min(p, k);
    for (let i = 1; i <= lim; i++) {
      val += a[i - 1] * psi[k - i];
    }
    psi[k] = val;
  }
  return psi;
}

/**
 * Compute exact theoretical autocovariances `gamma[0..maxLag]` for a stationary ARMA(a, b, v).
 * Solves the exact `(p + 1) x (p + 1)` linear system for `gamma[0..p]` and recurses for `k > p`.
 */
export function armaAutocovarianceVector(
  a: readonly number[],
  b: readonly number[],
  v: number,
  maxLag: number
): number[] {
  const hMax = Math.max(0, Math.floor(maxLag));
  const p = a.length;
  const q = b.length;
  const out = new Array<number>(hMax + 1).fill(0);

  // Pure MA(q) fast exact path
  if (p === 0) {
    for (let h = 0; h <= Math.min(hMax, q); h++) {
      let s = 0;
      for (let j = 0; j <= q - h; j++) {
        const bj = j === 0 ? 1 : b[j - 1];
        const bjh = j + h === 0 ? 1 : b[j + h - 1];
        s += bj * bjh;
      }
      out[h] = v * s;
    }
    return out;
  }

  const psi = armaPsiWeights(a, b, Math.max(p, q));
  const m = p + 1;
  const M: number[][] = Array.from({ length: m }, () => new Array<number>(m).fill(0));
  const rhs = new Array<number>(m).fill(0);

  for (let k = 0; k <= p; k++) {
    M[k][k] += 1;
    for (let i = 1; i <= p; i++) {
      M[k][Math.abs(k - i)] -= a[i - 1];
    }
    if (k <= q) {
      let s = 0;
      for (let j = k; j <= q; j++) {
        const bj = j === 0 ? 1 : b[j - 1];
        s += bj * psi[j - k];
      }
      rhs[k] = v * s;
    }
  }

  const gammaBase = solveLinear(M, rhs);
  const full = new Array<number>(Math.max(m, hMax + 1)).fill(0);
  for (let k = 0; k <= p; k++) full[k] = gammaBase[k];
  for (let k = p + 1; k <= hMax; k++) {
    let val = 0;
    for (let i = 1; i <= p; i++) {
      val += a[i - 1] * full[k - i];
    }
    if (k <= q) {
      let maTerm = 0;
      for (let j = k; j <= q; j++) {
        const bj = j === 0 ? 1 : b[j - 1];
        maTerm += bj * psi[j - k];
      }
      val += v * maTerm;
    }
    full[k] = val;
  }

  for (let k = 0; k <= hMax; k++) out[k] = full[k];
  return out;
}

/** Exact analytical power spectral density `S(omega)` of ARMA(a, b, v) with Wolfram `1/(2*pi)` scaling. */
export function armaSpectralDensity(
  a: readonly number[],
  b: readonly number[],
  v: number,
  omega: number
): number {
  let arRe = 1;
  let arIm = 0;
  for (let i = 0; i < a.length; i++) {
    const angle = (i + 1) * omega;
    arRe -= a[i] * Math.cos(angle);
    arIm += a[i] * Math.sin(angle);
  }
  let maRe = 1;
  let maIm = 0;
  for (let j = 0; j < b.length; j++) {
    const angle = (j + 1) * omega;
    maRe += b[j] * Math.cos(angle);
    maIm -= b[j] * Math.sin(angle);
  }
  const num = maRe * maRe + maIm * maIm;
  const den = arRe * arRe + arIm * arIm;
  if (den === 0) return Number.POSITIVE_INFINITY;
  return (v / (2 * Math.PI)) * (num / den);
}

/**
 * Expand seasonal AR/MA polynomials `(1 - sum a_i B^i)(1 - sum alpha_k B^{ks})`
 * and `(1 + sum b_j B^j)(1 + sum beta_l B^{ls})` into equivalent ARMA coefficient arrays.
 */
export function expandSeasonalPolys(
  a: readonly number[],
  b: readonly number[],
  s: number,
  alpha: readonly number[],
  beta: readonly number[]
): { readonly effectiveAR: readonly number[]; readonly effectiveMA: readonly number[] } {
  const arPoly = [1, ...a.map((v) => -v)];
  const sarPoly = new Array<number>(alpha.length * s + 1).fill(0);
  sarPoly[0] = 1;
  for (let k = 0; k < alpha.length; k++) {
    sarPoly[(k + 1) * s] = -alpha[k];
  }
  const prodAR = polyMultiply(arPoly, sarPoly);
  const effectiveAR = prodAR.slice(1).map((v) => -v);

  const maPoly = [1, ...b];
  const smaPoly = new Array<number>(beta.length * s + 1).fill(0);
  smaPoly[0] = 1;
  for (let l = 0; l < beta.length; l++) {
    smaPoly[(l + 1) * s] = beta[l];
  }
  const prodMA = polyMultiply(maPoly, smaPoly);
  const effectiveMA = prodMA.slice(1);

  return {
    effectiveAR: Object.freeze(effectiveAR),
    effectiveMA: Object.freeze(effectiveMA),
  };
}

/**
 * Compute binomial fractional integration weights `w[k]` for `(1 - B)^(-d) = sum w[k] B^k`.
 * Satisfies `w[0] = 1`, `w[k] = w[k - 1] * (k - 1 + d) / k`.
 */
export function fractionalWeights(d: number, maxOrder: number): number[] {
  const w = new Array<number>(maxOrder + 1);
  w[0] = 1;
  for (let k = 1; k <= maxOrder; k++) {
    w[k] = (w[k - 1] * (k - 1 + d)) / k;
  }
  return w;
}

/**
 * Exact autocovariance of pure ARFIMA(0, d, 0) for `-0.5 < d < 0.5`:
 * `gamma(0) = v * Gamma(1 - 2d) / Gamma(1 - d)^2`,
 * `gamma(h) = gamma(0) * prod_{k=1}^h (k - 1 + d) / (k - d)`.
 */
export function pureArfimaAutocovariance(d: number, v: number, maxLag: number): number[] {
  const hMax = Math.max(0, Math.floor(maxLag));
  const out = new Array<number>(hMax + 1);
  const logG0 = lgammaNumber(1 - 2 * d) - 2 * lgammaNumber(1 - d);
  out[0] = v * Math.exp(logG0);
  for (let k = 1; k <= hMax; k++) {
    out[k] = (out[k - 1] * (k - 1 + d)) / (k - d);
  }
  return out;
}

/**
 * Compute autocovariance `gamma(lag)` of a stationary FARIMA(p, d, q) with `-0.5 < d < 0.5`.
 * Exact closed form when `p === 0 && q === 0`; Sowell/MA-convolution for general `(p, d, q)`.
 */
export function farimaAutocovariance(
  a: readonly number[],
  d: number,
  b: readonly number[],
  v: number,
  lag: number
): number {
  const h = Math.abs(Math.trunc(lag));
  if (!(d > -0.5 && d < 0.5)) return Number.NaN;
  if (a.length === 0 && b.length === 0) {
    return pureArfimaAutocovariance(d, v, h)[h];
  }
  if (a.length === 0) {
    // Pure fractional MA(q): exact convolution of MA autocovariance with ARFIMA(0, d, 0)
    const q = b.length;
    const base = pureArfimaAutocovariance(d, 1, h + q);
    const maCov = armaAutocovarianceVector([], b, v, q);
    let total = maCov[0] * base[h];
    for (let j = 1; j <= q; j++) {
      total += maCov[j] * (base[h + j] + base[Math.abs(h - j)]);
    }
    return total;
  }
  // General stationary FARIMA(p, d, q): convolve exact ARMA autocovariance with exact ARFIMA(0, d, 0)
  // ARMA autocovariance decays exponentially, so M = 200 captures full double precision.
  const M = 250;
  const armaCov = armaAutocovarianceVector(a, b, v, M);
  const fracCov = pureArfimaAutocovariance(d, 1, h + M);
  let total = armaCov[0] * fracCov[h];
  for (let k = 1; k <= M; k++) {
    const ck = armaCov[k];
    if (Math.abs(ck) < 1e-18 * Math.abs(armaCov[0])) break;
    total += ck * (fracCov[h + k] + fracCov[Math.abs(h - k)]);
  }
  return total;
}

/** Exact Gaussian conditional log-likelihood for GARCH(p, q) given series `x`. */
export function garchLogLikelihood(
  x: readonly number[],
  kappa: number,
  alpha: readonly number[],
  beta: readonly number[]
): number {
  const n = x.length;
  if (kappa <= 0 || !Number.isFinite(kappa)) return Number.NEGATIVE_INFINITY;
  let sumAlpha = 0;
  for (const a of alpha) {
    if (a < 0 || !Number.isFinite(a)) return Number.NEGATIVE_INFINITY;
    sumAlpha += a;
  }
  let sumBeta = 0;
  for (const b of beta) {
    if (b < 0 || !Number.isFinite(b)) return Number.NEGATIVE_INFINITY;
    sumBeta += b;
  }
  if (sumAlpha + sumBeta >= 1 - 1e-9) return Number.NEGATIVE_INFINITY;

  // Initialize variance at sample variance or unconditional variance
  let sampleVar = 0;
  for (let i = 0; i < n; i++) sampleVar += x[i] * x[i];
  sampleVar = n > 0 ? sampleVar / n : kappa / (1 - sumAlpha - sumBeta);
  const initVar = Math.max(1e-12, Math.min(sampleVar, kappa / (1 - sumAlpha - sumBeta)));

  const h = new Array<number>(n);
  const log2Pi = Math.log(2 * Math.PI);
  let ll = 0;
  const q = alpha.length;
  const p = beta.length;

  for (let t = 0; t < n; t++) {
    let ht = kappa;
    for (let i = 0; i < q; i++) {
      const idx = t - 1 - i;
      const xSq = idx >= 0 ? x[idx] * x[idx] : initVar;
      ht += alpha[i] * xSq;
    }
    for (let j = 0; j < p; j++) {
      const idx = t - 1 - j;
      const hPrev = idx >= 0 ? h[idx] : initVar;
      ht += beta[j] * hPrev;
    }
    if (!(ht > 1e-30) || !Number.isFinite(ht)) return Number.NEGATIVE_INFINITY;
    h[t] = ht;
    ll += -0.5 * (log2Pi + Math.log(ht) + (x[t] * x[t]) / ht);
  }
  return ll;
}

// ---------------------------------------------------------------------------
// Helper to normalize seasonal specs
// ---------------------------------------------------------------------------

function normalizeSARMASeasonal(input: SARMASeasonalInput, fn: string): SARMASeasonalSpec {
  if (Array.isArray(input)) {
    if (input.length !== 3) {
      throw new TypeError(`${fn}: seasonal tuple must be [s, alpha, beta]`);
    }
    const s = assertPositiveInteger(input[0], 'seasonal.s', fn);
    const alpha = assertStochasticFiniteVector(input[1], 'seasonal.alpha', fn, 0);
    const beta = assertStochasticFiniteVector(input[2], 'seasonal.beta', fn, 0);
    return Object.freeze({ s, alpha, beta });
  }
  if (typeof input === 'object' && input !== null) {
    const spec = input as Partial<SARMASeasonalSpec>;
    const s = assertPositiveInteger(spec.s, 'seasonal.s', fn);
    const alpha = assertStochasticFiniteVector(spec.alpha ?? [], 'seasonal.alpha', fn, 0);
    const beta = assertStochasticFiniteVector(spec.beta ?? [], 'seasonal.beta', fn, 0);
    return Object.freeze({ s, alpha, beta });
  }
  throw new TypeError(
    `${fn}: seasonal specification must be [s, alpha, beta] or { s, alpha, beta }`
  );
}

function normalizeSARIMASeasonal(input: SARIMASeasonalInput, fn: string): SARIMASeasonalSpec {
  if (Array.isArray(input)) {
    if (input.length !== 4) {
      throw new TypeError(`${fn}: seasonal tuple must be [s, alpha, D, beta]`);
    }
    const s = assertPositiveInteger(input[0], 'seasonal.s', fn);
    const alpha = assertStochasticFiniteVector(input[1], 'seasonal.alpha', fn, 0);
    const D = assertNonNegativeInteger(input[2], 'seasonal.D', fn);
    const beta = assertStochasticFiniteVector(input[3], 'seasonal.beta', fn, 0);
    return Object.freeze({ s, alpha, D, beta });
  }
  if (typeof input === 'object' && input !== null) {
    const spec = input as Partial<SARIMASeasonalSpec>;
    const s = assertPositiveInteger(spec.s, 'seasonal.s', fn);
    const alpha = assertStochasticFiniteVector(spec.alpha ?? [], 'seasonal.alpha', fn, 0);
    const D = assertNonNegativeInteger(spec.D ?? 0, 'seasonal.D', fn);
    const beta = assertStochasticFiniteVector(spec.beta ?? [], 'seasonal.beta', fn, 0);
    return Object.freeze({ s, alpha, D, beta });
  }
  throw new TypeError(
    `${fn}: seasonal specification must be [s, alpha, D, beta] or { s, alpha, D, beta }`
  );
}

// ---------------------------------------------------------------------------
// Public Constructors
// ---------------------------------------------------------------------------

/**
 * Construct an autoregressive process `AR(p)`:
 * `X_t = c + sum_{i=1}^p a_i X_{t-i} + eps_t`, `eps_t ~ N(0, v)`.
 *
 * Accepts Wolfram positional conventions `ARProcess(a, v[, init])` or `ARProcess(c, a, v[, init])`.
 */
export function ARProcess(a: readonly number[], v: number, init?: readonly number[]): ARProcessSpec;
export function ARProcess(
  c: number,
  a: readonly number[],
  v: number,
  init?: readonly number[]
): ARProcessSpec;
export function ARProcess(
  arg0: number | readonly number[],
  arg1: readonly number[] | number,
  arg2?: number | readonly number[],
  arg3?: readonly number[]
): ARProcessSpec {
  let c: number;
  let aRaw: unknown;
  let vRaw: unknown;
  let initRaw: unknown;

  if (typeof arg0 === 'number') {
    c = requireStochasticFinite(arg0, 'c', 'ARProcess');
    aRaw = arg1;
    vRaw = arg2;
    initRaw = arg3;
  } else {
    c = 0;
    aRaw = arg0;
    vRaw = arg1;
    initRaw = arg2;
  }

  const a = assertStochasticFiniteVector(aRaw, 'a', 'ARProcess', 0);
  const v = assertPositiveFinite(vRaw, 'v', 'ARProcess');
  const init =
    initRaw !== undefined
      ? assertStochasticFiniteVector(initRaw, 'init', 'ARProcess', 0)
      : undefined;
  const isStationary = companionSpectralRadius(a, -1) < 1 - 1e-12;
  const arSum = a.reduce((acc, x) => acc + x, 0);
  const statMean = isStationary ? c / (1 - arSum) : Number.NaN;
  const baseCov = isStationary ? armaAutocovarianceVector(a, [], v, Math.max(a.length, 4)) : null;

  const autocovariance = (lag: number): number => {
    const h = Math.abs(requireStochasticFinite(lag, 'lag', 'ARProcess.autocovariance'));
    if (!Number.isInteger(h)) {
      throw new RangeError('ARProcess.autocovariance: lag must be an integer');
    }
    if (!isStationary) return Number.NaN;
    if (baseCov && h < baseCov.length) return baseCov[h];
    return armaAutocovarianceVector(a, [], v, h)[h];
  };

  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'ARProcess',
    timeType: 'discrete',
    c,
    a,
    v,
    p: a.length,
    isStationary,
    isInvertible: true,
    ...(init !== undefined ? { init } : {}),
    mean: () => statMean,
    variance: () => (isStationary ? autocovariance(0) : Number.NaN),
    covariance: (s: number, t: number) => autocovariance(Math.abs(t - s)),
    autocovariance,
    spectralDensity: (omega: number) =>
      armaSpectralDensity(
        a,
        [],
        v,
        requireStochasticFinite(omega, 'omega', 'ARProcess.spectralDensity')
      ),
  });
}

/**
 * Construct a moving-average process `MA(q)`:
 * `X_t = c + eps_t + sum_{j=1}^q b_j eps_{t-j}`, `eps_t ~ N(0, v)`.
 *
 * Accepts `MAProcess(b, v[, init])` or `MAProcess(c, b, v[, init])`.
 */
export function MAProcess(b: readonly number[], v: number, init?: readonly number[]): MAProcessSpec;
export function MAProcess(
  c: number,
  b: readonly number[],
  v: number,
  init?: readonly number[]
): MAProcessSpec;
export function MAProcess(
  arg0: number | readonly number[],
  arg1: readonly number[] | number,
  arg2?: number | readonly number[],
  arg3?: readonly number[]
): MAProcessSpec {
  let c: number;
  let bRaw: unknown;
  let vRaw: unknown;
  let initRaw: unknown;

  if (typeof arg0 === 'number') {
    c = requireStochasticFinite(arg0, 'c', 'MAProcess');
    bRaw = arg1;
    vRaw = arg2;
    initRaw = arg3;
  } else {
    c = 0;
    bRaw = arg0;
    vRaw = arg1;
    initRaw = arg2;
  }

  const b = assertStochasticFiniteVector(bRaw, 'b', 'MAProcess', 0);
  const v = assertPositiveFinite(vRaw, 'v', 'MAProcess');
  const init =
    initRaw !== undefined
      ? assertStochasticFiniteVector(initRaw, 'init', 'MAProcess', 0)
      : undefined;
  const isInvertible = companionSpectralRadius(b, 1) < 1 - 1e-12;
  const covVec = armaAutocovarianceVector([], b, v, b.length);

  const autocovariance = (lag: number): number => {
    const h = Math.abs(requireStochasticFinite(lag, 'lag', 'MAProcess.autocovariance'));
    if (!Number.isInteger(h)) {
      throw new RangeError('MAProcess.autocovariance: lag must be an integer');
    }
    return h <= b.length ? covVec[h] : 0;
  };

  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'MAProcess',
    timeType: 'discrete',
    c,
    b,
    v,
    q: b.length,
    isStationary: true,
    isInvertible,
    ...(init !== undefined ? { init } : {}),
    mean: () => c,
    variance: () => covVec[0],
    covariance: (s: number, t: number) => autocovariance(Math.abs(t - s)),
    autocovariance,
    spectralDensity: (omega: number) =>
      armaSpectralDensity(
        [],
        b,
        v,
        requireStochasticFinite(omega, 'omega', 'MAProcess.spectralDensity')
      ),
  });
}

/**
 * Construct an autoregressive moving-average process `ARMA(p, q)`:
 * `X_t = c + sum_{i=1}^p a_i X_{t-i} + eps_t + sum_{j=1}^q b_j eps_{t-j}`, `eps_t ~ N(0, v)`.
 *
 * Accepts `ARMAProcess(a, b, v[, init])` or `ARMAProcess(c, a, b, v[, init])`.
 */
export function ARMAProcess(
  a: readonly number[],
  b: readonly number[],
  v: number,
  init?: readonly number[]
): ARMAProcessSpec;
export function ARMAProcess(
  c: number,
  a: readonly number[],
  b: readonly number[],
  v: number,
  init?: readonly number[]
): ARMAProcessSpec;
export function ARMAProcess(
  arg0: number | readonly number[],
  arg1: readonly number[],
  arg2: readonly number[] | number,
  arg3?: number | readonly number[],
  arg4?: readonly number[]
): ARMAProcessSpec {
  let c: number;
  let aRaw: unknown;
  let bRaw: unknown;
  let vRaw: unknown;
  let initRaw: unknown;

  if (typeof arg0 === 'number') {
    c = requireStochasticFinite(arg0, 'c', 'ARMAProcess');
    aRaw = arg1;
    bRaw = arg2;
    vRaw = arg3;
    initRaw = arg4;
  } else {
    c = 0;
    aRaw = arg0;
    bRaw = arg1;
    vRaw = arg2;
    initRaw = arg3;
  }

  const a = assertStochasticFiniteVector(aRaw, 'a', 'ARMAProcess', 0);
  const b = assertStochasticFiniteVector(bRaw, 'b', 'ARMAProcess', 0);
  const v = assertPositiveFinite(vRaw, 'v', 'ARMAProcess');
  const init =
    initRaw !== undefined
      ? assertStochasticFiniteVector(initRaw, 'init', 'ARMAProcess', 0)
      : undefined;
  const isStationary = companionSpectralRadius(a, -1) < 1 - 1e-12;
  const isInvertible = companionSpectralRadius(b, 1) < 1 - 1e-12;
  const arSum = a.reduce((acc, x) => acc + x, 0);
  const statMean = isStationary ? c / (1 - arSum) : Number.NaN;
  const baseCov = isStationary
    ? armaAutocovarianceVector(a, b, v, Math.max(a.length, b.length, 4))
    : null;

  const autocovariance = (lag: number): number => {
    const h = Math.abs(requireStochasticFinite(lag, 'lag', 'ARMAProcess.autocovariance'));
    if (!Number.isInteger(h)) {
      throw new RangeError('ARMAProcess.autocovariance: lag must be an integer');
    }
    if (!isStationary) return Number.NaN;
    if (baseCov && h < baseCov.length) return baseCov[h];
    return armaAutocovarianceVector(a, b, v, h)[h];
  };

  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'ARMAProcess',
    timeType: 'discrete',
    c,
    a,
    b,
    v,
    p: a.length,
    q: b.length,
    isStationary,
    isInvertible,
    ...(init !== undefined ? { init } : {}),
    mean: () => statMean,
    variance: () => (isStationary ? autocovariance(0) : Number.NaN),
    covariance: (s: number, t: number) => autocovariance(Math.abs(t - s)),
    autocovariance,
    spectralDensity: (omega: number) =>
      armaSpectralDensity(
        a,
        b,
        v,
        requireStochasticFinite(omega, 'omega', 'ARMAProcess.spectralDensity')
      ),
  });
}

/**
 * Construct an autoregressive integrated moving-average process `ARIMA(p, d, q)`:
 * `(1 - sum a_i B^i)(1 - B)^d X_t = c + (1 + sum b_j B^j) eps_t`, `eps_t ~ N(0, v)`.
 *
 * Accepts `ARIMAProcess(a, d, b, v[, init])` or `ARIMAProcess(c, a, d, b, v[, init])`.
 */
export function ARIMAProcess(
  a: readonly number[],
  d: number,
  b: readonly number[],
  v: number,
  init?: readonly number[]
): ARIMAProcessSpec;
export function ARIMAProcess(
  c: number,
  a: readonly number[],
  d: number,
  b: readonly number[],
  v: number,
  init?: readonly number[]
): ARIMAProcessSpec;
export function ARIMAProcess(
  arg0: number | readonly number[],
  arg1: number | readonly number[],
  arg2: readonly number[] | number,
  arg3: number | readonly number[],
  arg4?: number | readonly number[],
  arg5?: readonly number[]
): ARIMAProcessSpec {
  let c: number;
  let aRaw: unknown;
  let dRaw: unknown;
  let bRaw: unknown;
  let vRaw: unknown;
  let initRaw: unknown;

  if (typeof arg0 === 'number') {
    c = requireStochasticFinite(arg0, 'c', 'ARIMAProcess');
    aRaw = arg1;
    dRaw = arg2;
    bRaw = arg3;
    vRaw = arg4;
    initRaw = arg5;
  } else {
    c = 0;
    aRaw = arg0;
    dRaw = arg1;
    bRaw = arg2;
    vRaw = arg3;
    initRaw = arg4;
  }

  const a = assertStochasticFiniteVector(aRaw, 'a', 'ARIMAProcess', 0);
  const d = assertNonNegativeInteger(dRaw, 'd', 'ARIMAProcess');
  const b = assertStochasticFiniteVector(bRaw, 'b', 'ARIMAProcess', 0);
  const v = assertPositiveFinite(vRaw, 'v', 'ARIMAProcess');
  const init =
    initRaw !== undefined
      ? assertStochasticFiniteVector(initRaw, 'init', 'ARIMAProcess', 0)
      : undefined;

  const arPoly = [1, ...a.map((val) => -val)];
  const totalARPoly = polyMultiply(arPoly, diffPoly(d));
  const effectiveAR = Object.freeze(totalARPoly.slice(1).map((val) => -val));
  const isStationary = d === 0 && companionSpectralRadius(a, -1) < 1 - 1e-12;
  const isInvertible = companionSpectralRadius(b, 1) < 1 - 1e-12;
  const arSum = a.reduce((acc, x) => acc + x, 0);
  const statMean = isStationary ? c / (1 - arSum) : Number.NaN;

  const autocovariance = (lag: number): number => {
    const h = Math.abs(requireStochasticFinite(lag, 'lag', 'ARIMAProcess.autocovariance'));
    if (!Number.isInteger(h)) {
      throw new RangeError('ARIMAProcess.autocovariance: lag must be an integer');
    }
    if (!isStationary) return Number.NaN;
    return armaAutocovarianceVector(a, b, v, h)[h];
  };

  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'ARIMAProcess',
    timeType: 'discrete',
    c,
    a,
    d,
    b,
    v,
    p: a.length,
    q: b.length,
    effectiveAR,
    isStationary,
    isInvertible,
    ...(init !== undefined ? { init } : {}),
    mean: () => statMean,
    variance: () => (isStationary ? autocovariance(0) : Number.NaN),
    covariance: (s: number, t: number) => autocovariance(Math.abs(t - s)),
    autocovariance,
    spectralDensity: (omega: number) => {
      const w = requireStochasticFinite(omega, 'omega', 'ARIMAProcess.spectralDensity');
      const base = armaSpectralDensity(a, b, v, w);
      if (d === 0) return base;
      const diffModSq = 4 * Math.sin(w / 2) * Math.sin(w / 2);
      if (diffModSq < 1e-28) return Number.POSITIVE_INFINITY;
      return base / Math.pow(diffModSq, d);
    },
  });
}

/**
 * Construct a seasonal ARMA process `SARMA(p, q)(P, Q)_s`:
 * `(1 - sum a_i B^i)(1 - sum alpha_k B^{ks}) X_t = c + (1 + sum b_j B^j)(1 + sum beta_l B^{ls}) eps_t`.
 *
 * Accepts `SARMAProcess(a, b, seasonal, v[, init])` or `SARMAProcess(c, a, b, seasonal, v[, init])`.
 */
export function SARMAProcess(
  a: readonly number[],
  b: readonly number[],
  seasonal: SARMASeasonalInput,
  v: number,
  init?: readonly number[]
): SARMAProcessSpec;
export function SARMAProcess(
  c: number,
  a: readonly number[],
  b: readonly number[],
  seasonal: SARMASeasonalInput,
  v: number,
  init?: readonly number[]
): SARMAProcessSpec;
export function SARMAProcess(
  arg0: number | readonly number[],
  arg1: readonly number[],
  arg2: readonly number[] | SARMASeasonalInput,
  arg3: SARMASeasonalInput | number,
  arg4?: number | readonly number[],
  arg5?: readonly number[]
): SARMAProcessSpec {
  let c: number;
  let aRaw: unknown;
  let bRaw: unknown;
  let seasonalRaw: SARMASeasonalInput;
  let vRaw: unknown;
  let initRaw: unknown;

  if (typeof arg0 === 'number') {
    c = requireStochasticFinite(arg0, 'c', 'SARMAProcess');
    aRaw = arg1;
    bRaw = arg2;
    seasonalRaw = arg3 as SARMASeasonalInput;
    vRaw = arg4;
    initRaw = arg5;
  } else {
    c = 0;
    aRaw = arg0;
    bRaw = arg1;
    seasonalRaw = arg2 as SARMASeasonalInput;
    vRaw = arg3;
    initRaw = arg4;
  }

  const a = assertStochasticFiniteVector(aRaw, 'a', 'SARMAProcess', 0);
  const b = assertStochasticFiniteVector(bRaw, 'b', 'SARMAProcess', 0);
  const seasonal = normalizeSARMASeasonal(seasonalRaw, 'SARMAProcess');
  const v = assertPositiveFinite(vRaw, 'v', 'SARMAProcess');
  const init =
    initRaw !== undefined
      ? assertStochasticFiniteVector(initRaw, 'init', 'SARMAProcess', 0)
      : undefined;

  const { effectiveAR, effectiveMA } = expandSeasonalPolys(
    a,
    b,
    seasonal.s,
    seasonal.alpha,
    seasonal.beta
  );
  const isStationary =
    companionSpectralRadius(a, -1) < 1 - 1e-12 &&
    companionSpectralRadius(seasonal.alpha, -1) < 1 - 1e-12;
  const isInvertible =
    companionSpectralRadius(b, 1) < 1 - 1e-12 &&
    companionSpectralRadius(seasonal.beta, 1) < 1 - 1e-12;
  const arSum = effectiveAR.reduce((acc, x) => acc + x, 0);
  const statMean = isStationary ? c / (1 - arSum) : Number.NaN;

  const autocovariance = (lag: number): number => {
    const h = Math.abs(requireStochasticFinite(lag, 'lag', 'SARMAProcess.autocovariance'));
    if (!Number.isInteger(h)) {
      throw new RangeError('SARMAProcess.autocovariance: lag must be an integer');
    }
    if (!isStationary) return Number.NaN;
    return armaAutocovarianceVector(effectiveAR, effectiveMA, v, h)[h];
  };

  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'SARMAProcess',
    timeType: 'discrete',
    c,
    a,
    b,
    seasonal,
    v,
    effectiveAR,
    effectiveMA,
    isStationary,
    isInvertible,
    ...(init !== undefined ? { init } : {}),
    mean: () => statMean,
    variance: () => (isStationary ? autocovariance(0) : Number.NaN),
    covariance: (s: number, t: number) => autocovariance(Math.abs(t - s)),
    autocovariance,
    spectralDensity: (omega: number) =>
      armaSpectralDensity(
        effectiveAR,
        effectiveMA,
        v,
        requireStochasticFinite(omega, 'omega', 'SARMAProcess.spectralDensity')
      ),
  });
}

/**
 * Construct a seasonal ARIMA process `SARIMA(p, d, q)(P, D, Q)_s`:
 * `(1 - sum a_i B^i)(1 - sum alpha_k B^{ks})(1 - B)^d (1 - B^s)^D X_t = c + (1 + sum b_j B^j)(1 + sum beta_l B^{ls}) eps_t`.
 *
 * Accepts `SARIMAProcess(a, d, b, seasonal, v[, init])` or `SARIMAProcess(c, a, d, b, seasonal, v[, init])`.
 */
export function SARIMAProcess(
  a: readonly number[],
  d: number,
  b: readonly number[],
  seasonal: SARIMASeasonalInput,
  v: number,
  init?: readonly number[]
): SARIMAProcessSpec;
export function SARIMAProcess(
  c: number,
  a: readonly number[],
  d: number,
  b: readonly number[],
  seasonal: SARIMASeasonalInput,
  v: number,
  init?: readonly number[]
): SARIMAProcessSpec;
export function SARIMAProcess(
  arg0: number | readonly number[],
  arg1: number | readonly number[],
  arg2: readonly number[] | number,
  arg3: SARIMASeasonalInput | readonly number[],
  arg4: number | SARIMASeasonalInput,
  arg5?: number | readonly number[],
  arg6?: readonly number[]
): SARIMAProcessSpec {
  let c: number;
  let aRaw: unknown;
  let dRaw: unknown;
  let bRaw: unknown;
  let seasonalRaw: SARIMASeasonalInput;
  let vRaw: unknown;
  let initRaw: unknown;

  if (typeof arg0 === 'number') {
    c = requireStochasticFinite(arg0, 'c', 'SARIMAProcess');
    aRaw = arg1;
    dRaw = arg2;
    bRaw = arg3;
    seasonalRaw = arg4 as SARIMASeasonalInput;
    vRaw = arg5;
    initRaw = arg6;
  } else {
    c = 0;
    aRaw = arg0;
    dRaw = arg1;
    bRaw = arg2;
    seasonalRaw = arg3 as SARIMASeasonalInput;
    vRaw = arg4;
    initRaw = arg5;
  }

  const a = assertStochasticFiniteVector(aRaw, 'a', 'SARIMAProcess', 0);
  const d = assertNonNegativeInteger(dRaw, 'd', 'SARIMAProcess');
  const b = assertStochasticFiniteVector(bRaw, 'b', 'SARIMAProcess', 0);
  const seasonal = normalizeSARIMASeasonal(seasonalRaw, 'SARIMAProcess');
  const v = assertPositiveFinite(vRaw, 'v', 'SARIMAProcess');
  const init =
    initRaw !== undefined
      ? assertStochasticFiniteVector(initRaw, 'init', 'SARIMAProcess', 0)
      : undefined;

  const { effectiveAR: statAR, effectiveMA } = expandSeasonalPolys(
    a,
    b,
    seasonal.s,
    seasonal.alpha,
    seasonal.beta
  );
  const totalDiff = polyMultiply(diffPoly(d), seasonalDiffPoly(seasonal.s, seasonal.D));
  const fullARPoly = polyMultiply([1, ...statAR.map((val) => -val)], totalDiff);
  const effectiveAR = Object.freeze(fullARPoly.slice(1).map((val) => -val));
  const isStationary =
    d === 0 &&
    seasonal.D === 0 &&
    companionSpectralRadius(a, -1) < 1 - 1e-12 &&
    companionSpectralRadius(seasonal.alpha, -1) < 1 - 1e-12;
  const isInvertible =
    companionSpectralRadius(b, 1) < 1 - 1e-12 &&
    companionSpectralRadius(seasonal.beta, 1) < 1 - 1e-12;
  const arSum = statAR.reduce((acc, x) => acc + x, 0);
  const statMean = isStationary ? c / (1 - arSum) : Number.NaN;

  const autocovariance = (lag: number): number => {
    const h = Math.abs(requireStochasticFinite(lag, 'lag', 'SARIMAProcess.autocovariance'));
    if (!Number.isInteger(h)) {
      throw new RangeError('SARIMAProcess.autocovariance: lag must be an integer');
    }
    if (!isStationary) return Number.NaN;
    return armaAutocovarianceVector(statAR, effectiveMA, v, h)[h];
  };

  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'SARIMAProcess',
    timeType: 'discrete',
    c,
    a,
    d,
    b,
    seasonal,
    v,
    effectiveAR,
    effectiveMA,
    totalDiffPoly: Object.freeze(totalDiff),
    isStationary,
    isInvertible,
    ...(init !== undefined ? { init } : {}),
    mean: () => statMean,
    variance: () => (isStationary ? autocovariance(0) : Number.NaN),
    covariance: (s: number, t: number) => autocovariance(Math.abs(t - s)),
    autocovariance,
    spectralDensity: (omega: number) => {
      const w = requireStochasticFinite(omega, 'omega', 'SARIMAProcess.spectralDensity');
      const base = armaSpectralDensity(statAR, effectiveMA, v, w);
      const nonSeasBase = 4 * Math.sin(w / 2) * Math.sin(w / 2);
      if (d > 0 && nonSeasBase < 1e-28) return Number.POSITIVE_INFINITY;
      const seasBase = 4 * Math.sin((seasonal.s * w) / 2) * Math.sin((seasonal.s * w) / 2);
      if (seasonal.D > 0 && seasBase < 1e-28) return Number.POSITIVE_INFINITY;
      const nonSeasDen = d === 0 ? 1 : Math.pow(nonSeasBase, d);
      const seasDen = seasonal.D === 0 ? 1 : Math.pow(seasBase, seasonal.D);
      const den = nonSeasDen * seasDen;
      if (den === 0) return Number.POSITIVE_INFINITY;
      return base / den;
    },
  });
}

/**
 * Construct a fractionally integrated ARMA process `FARIMA(p, d, q)`:
 * `(1 - sum a_i B^i)(1 - B)^d X_t = c + (1 + sum b_j B^j) eps_t`, `eps_t ~ N(0, v)`.
 *
 * Weakly stationary when `-0.5 < d < 0.5` and all AR roots lie outside the unit circle;
 * invertible when `d > -0.5` and all MA roots lie outside the unit circle.
 */
export function FARIMAProcess(
  a: readonly number[],
  d: number,
  b: readonly number[],
  v: number,
  init?: readonly number[]
): FARIMAProcessSpec;
export function FARIMAProcess(
  c: number,
  a: readonly number[],
  d: number,
  b: readonly number[],
  v: number,
  init?: readonly number[]
): FARIMAProcessSpec;
export function FARIMAProcess(
  arg0: number | readonly number[],
  arg1: number | readonly number[],
  arg2: readonly number[] | number,
  arg3: number | readonly number[],
  arg4?: number | readonly number[],
  arg5?: readonly number[]
): FARIMAProcessSpec {
  let c: number;
  let aRaw: unknown;
  let dRaw: unknown;
  let bRaw: unknown;
  let vRaw: unknown;
  let initRaw: unknown;

  if (typeof arg0 === 'number') {
    c = requireStochasticFinite(arg0, 'c', 'FARIMAProcess');
    aRaw = arg1;
    dRaw = arg2;
    bRaw = arg3;
    vRaw = arg4;
    initRaw = arg5;
  } else {
    c = 0;
    aRaw = arg0;
    dRaw = arg1;
    bRaw = arg2;
    vRaw = arg3;
    initRaw = arg4;
  }

  const a = assertStochasticFiniteVector(aRaw, 'a', 'FARIMAProcess', 0);
  const d = requireStochasticFinite(dRaw, 'd', 'FARIMAProcess');
  const b = assertStochasticFiniteVector(bRaw, 'b', 'FARIMAProcess', 0);
  const v = assertPositiveFinite(vRaw, 'v', 'FARIMAProcess');
  const init =
    initRaw !== undefined
      ? assertStochasticFiniteVector(initRaw, 'init', 'FARIMAProcess', 0)
      : undefined;

  const isStationary = d > -0.5 && d < 0.5 && companionSpectralRadius(a, -1) < 1 - 1e-12;
  const isInvertible = d > -0.5 && companionSpectralRadius(b, 1) < 1 - 1e-12;
  const arSum = a.reduce((acc, x) => acc + x, 0);
  const statMean = isStationary
    ? d === 0
      ? c / (1 - arSum)
      : c === 0
        ? 0
        : Number.NaN
    : Number.NaN;

  const autocovariance = (lag: number): number => {
    const h = Math.abs(requireStochasticFinite(lag, 'lag', 'FARIMAProcess.autocovariance'));
    if (!Number.isInteger(h)) {
      throw new RangeError('FARIMAProcess.autocovariance: lag must be an integer');
    }
    if (!isStationary) return Number.NaN;
    return farimaAutocovariance(a, d, b, v, h);
  };

  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'FARIMAProcess',
    timeType: 'discrete',
    c,
    a,
    d,
    b,
    v,
    p: a.length,
    q: b.length,
    isStationary,
    isInvertible,
    ...(init !== undefined ? { init } : {}),
    mean: () => statMean,
    variance: () => (isStationary ? autocovariance(0) : Number.NaN),
    covariance: (s: number, t: number) => autocovariance(Math.abs(t - s)),
    autocovariance,
    spectralDensity: (omega: number) => {
      const w = requireStochasticFinite(omega, 'omega', 'FARIMAProcess.spectralDensity');
      const base = armaSpectralDensity(a, b, v, w);
      const s2 = 4 * Math.sin(w / 2) * Math.sin(w / 2);
      if (s2 < 1e-28) return d > 0 ? Number.POSITIVE_INFINITY : d < 0 ? 0 : base;
      return base * Math.pow(s2, -d);
    },
  });
}

/**
 * Construct an autoregressive conditional heteroscedasticity process `ARCH(q)`:
 * `X_t = sigma_t * eps_t`, `sigma_t^2 = kappa + sum_{i=1}^q alpha_i X_{t-i}^2`, `eps_t ~ N(0, 1)`.
 */
export function ARCHProcess(
  kappa: number,
  alpha: readonly number[],
  init?: readonly number[]
): ARCHProcessSpec {
  const k = assertPositiveFinite(kappa, 'kappa', 'ARCHProcess');
  const aVec = assertStochasticFiniteVector(alpha, 'alpha', 'ARCHProcess', 1);
  for (let i = 0; i < aVec.length; i++) {
    assertNonNegativeFinite(aVec[i], `alpha[${i}]`, 'ARCHProcess');
  }
  const initVec =
    init !== undefined ? assertStochasticFiniteVector(init, 'init', 'ARCHProcess', 0) : undefined;
  const alphaSum = aVec.reduce((acc, x) => acc + x, 0);
  const isStationary = alphaSum < 1;
  const uncondVar = isStationary ? k / (1 - alphaSum) : Number.POSITIVE_INFINITY;

  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'ARCHProcess',
    timeType: 'discrete',
    kappa: k,
    alpha: aVec,
    q: aVec.length,
    isStationary,
    ...(initVec !== undefined ? { init: initVec } : {}),
    mean: () => 0,
    variance: () => uncondVar,
    covariance: (s: number, t: number) => {
      requireStochasticFinite(s, 's', 'ARCHProcess.covariance');
      requireStochasticFinite(t, 't', 'ARCHProcess.covariance');
      return s === t ? uncondVar : 0;
    },
    kurtosis: () => {
      if (aVec.length === 1) {
        const a1 = aVec[0];
        return 3 * a1 * a1 < 1 ? (3 * (1 - a1 * a1)) / (1 - 3 * a1 * a1) : Number.POSITIVE_INFINITY;
      }
      return Number.NaN;
    },
  });
}

/**
 * Construct a generalized autoregressive conditional heteroscedasticity process `GARCH(p, q)`:
 * `X_t = sigma_t * eps_t`,
 * `sigma_t^2 = kappa + sum_{i=1}^q alpha_i X_{t-i}^2 + sum_{j=1}^p beta_j sigma_{t-j}^2`.
 */
export function GARCHProcess(
  kappa: number,
  alpha: readonly number[],
  beta: readonly number[],
  init?: readonly number[]
): GARCHProcessSpec {
  const k = assertPositiveFinite(kappa, 'kappa', 'GARCHProcess');
  const aVec = assertStochasticFiniteVector(alpha, 'alpha', 'GARCHProcess', 1);
  const bVec = assertStochasticFiniteVector(beta, 'beta', 'GARCHProcess', 0);
  for (let i = 0; i < aVec.length; i++) {
    assertNonNegativeFinite(aVec[i], `alpha[${i}]`, 'GARCHProcess');
  }
  for (let j = 0; j < bVec.length; j++) {
    assertNonNegativeFinite(bVec[j], `beta[${j}]`, 'GARCHProcess');
  }
  const initVec =
    init !== undefined ? assertStochasticFiniteVector(init, 'init', 'GARCHProcess', 0) : undefined;
  const totalPersistence =
    aVec.reduce((acc, x) => acc + x, 0) + bVec.reduce((acc, x) => acc + x, 0);
  const isStationary = totalPersistence < 1;
  const uncondVar = isStationary ? k / (1 - totalPersistence) : Number.POSITIVE_INFINITY;

  return Object.freeze({
    category: 'StochasticProcess',
    kind: 'GARCHProcess',
    timeType: 'discrete',
    kappa: k,
    alpha: aVec,
    beta: bVec,
    q: aVec.length,
    p: bVec.length,
    isStationary,
    ...(initVec !== undefined ? { init: initVec } : {}),
    mean: () => 0,
    variance: () => uncondVar,
    covariance: (s: number, t: number) => {
      requireStochasticFinite(s, 's', 'GARCHProcess.covariance');
      requireStochasticFinite(t, 't', 'GARCHProcess.covariance');
      return s === t ? uncondVar : 0;
    },
    kurtosis: () => {
      if (aVec.length === 1 && bVec.length === 1) {
        const a1 = aVec[0];
        const b1 = bVec[0];
        const ab = a1 + b1;
        const den = 1 - ab * ab - 2 * a1 * a1;
        return den > 0 ? (3 * (1 - ab * ab)) / den : Number.POSITIVE_INFINITY;
      }
      if (aVec.length === 1 && bVec.length === 0) {
        const a1 = aVec[0];
        return 3 * a1 * a1 < 1 ? (3 * (1 - a1 * a1)) / (1 - 3 * a1 * a1) : Number.POSITIVE_INFINITY;
      }
      return Number.NaN;
    },
  });
}

/**
 * Test whether a linear time-series process (or raw MA coefficient vector `[b_1, ..., b_q]`)
 * is invertible — i.e., all roots of the moving-average characteristic polynomial
 * `1 + sum_{j=1}^q b_j z^j = 0` lie strictly outside the unit circle (`|z| > 1`),
 * and `d > -0.5` for `FARIMAProcess`.
 */
export function TimeSeriesInvertibility(
  processOrMaCoeffs: LinearTimeSeriesProcess | readonly number[]
): boolean {
  if (Array.isArray(processOrMaCoeffs)) {
    const b = assertStochasticFiniteVector(processOrMaCoeffs, 'b', 'TimeSeriesInvertibility', 0);
    return companionSpectralRadius(b, 1) < 1 - 1e-12;
  }
  if (typeof processOrMaCoeffs !== 'object' || processOrMaCoeffs === null) {
    throw new TypeError(
      'TimeSeriesInvertibility: expected a linear time-series process or MA coefficient array'
    );
  }
  if (!('category' in processOrMaCoeffs) || processOrMaCoeffs.category !== 'StochasticProcess') {
    throw new TypeError(
      'TimeSeriesInvertibility: expected a linear time-series process or MA coefficient array'
    );
  }
  const proc = processOrMaCoeffs;
  switch (proc.kind) {
    case 'ARProcess':
      return true;
    case 'MAProcess':
    case 'ARMAProcess':
    case 'ARIMAProcess':
    case 'SARMAProcess':
    case 'SARIMAProcess':
    case 'FARIMAProcess':
      return proc.isInvertible;
    case 'ARCHProcess':
    case 'GARCHProcess':
      return true;
    default:
      throw new TypeError('TimeSeriesInvertibility: unsupported process kind');
  }
}
