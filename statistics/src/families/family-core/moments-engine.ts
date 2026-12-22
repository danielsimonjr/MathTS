import { type f64 } from '../types.js';
import { quadGK } from './quadrature.js';

/** Representation kind for {@link momentConvert}. */
export type MomentRepresentation = 'raw' | 'central' | 'cumulant' | 'factorial';

/** Options for {@link momentConvert}. */
export interface MomentConvertOptions {
  /** Distribution mean (first raw moment), required when converting from `'central'` to `'raw'`, `'cumulant'`, or `'factorial'` if non-zero (default `0`). */
  mean?: f64;
}

/** Exact binomial coefficient C(n, k) for non-negative integers. */
export function chooseInt(n: number, k: number): f64 {
  if (k < 0 || k > n) return 0;
  const kk = k < n - k ? k : n - k;
  let r = 1;
  for (let i = 0; i < kk; i++) r = (r * (n - i)) / (i + 1);
  return r;
}

/**
 * Signed Stirling numbers of the first kind `s(n, k)` table up to order `maxN`.
 * Satisfies `x(x-1)...(x-n+1) = sum_{k=0}^n s(n, k) x^k`.
 */
export function stirlingFirstTable(maxN: number): number[][] {
  const s: number[][] = Array.from({ length: maxN + 1 }, () => new Array<number>(maxN + 1).fill(0));
  s[0][0] = 1;
  for (let n = 1; n <= maxN; n++) {
    for (let k = 1; k <= n; k++) {
      s[n][k] = s[n - 1][k - 1] - (n - 1) * s[n - 1][k];
    }
  }
  return s;
}

/**
 * Stirling numbers of the second kind `S(n, k)` table up to order `maxN`.
 * Satisfies `x^n = sum_{k=0}^n S(n, k) x(x-1)...(x-k+1)`.
 */
export function stirlingSecondTable(maxN: number): number[][] {
  const S: number[][] = Array.from({ length: maxN + 1 }, () => new Array<number>(maxN + 1).fill(0));
  S[0][0] = 1;
  for (let n = 1; n <= maxN; n++) {
    for (let k = 1; k <= n; k++) {
      S[n][k] = k * S[n - 1][k] + S[n - 1][k - 1];
    }
  }
  return S;
}

/**
 * Convert raw moments `[m_1, ..., m_r]` to central moments `[0, mu_2, ..., mu_r]`.
 */
export function rawToCentralMoments(raw: readonly f64[]): f64[] {
  const r = raw.length;
  if (r === 0) return [];
  const mu = raw[0];
  const m = [1, ...raw];
  const out = new Array<f64>(r);
  out[0] = 0;
  for (let n = 2; n <= r; n++) {
    let sum = 0;
    for (let k = 0; k <= n; k++) {
      sum += chooseInt(n, k) * Math.pow(-mu, n - k) * m[k];
    }
    out[n - 1] = sum;
  }
  return out;
}

/**
 * Convert central moments `[mu_1, mu_2, ..., mu_r]` (with `mu_1 = 0`) and `mean` to raw moments `[m_1, ..., m_r]`.
 */
export function centralToRawMoments(central: readonly f64[], mean = 0): f64[] {
  const r = central.length;
  if (r === 0) return [];
  const c = [1, 0, ...central.slice(1)];
  const out = new Array<f64>(r);
  out[0] = mean;
  for (let n = 2; n <= r; n++) {
    let sum = 0;
    for (let k = 0; k <= n; k++) {
      sum += chooseInt(n, k) * Math.pow(mean, n - k) * c[k];
    }
    out[n - 1] = sum;
  }
  return out;
}

/**
 * Convert raw moments `[m_1, ..., m_r]` to cumulants `[k_1, ..., k_r]`.
 */
export function rawToCumulants(raw: readonly f64[]): f64[] {
  const r = raw.length;
  const kappa = new Array<f64>(r);
  for (let n = 1; n <= r; n++) {
    let acc = raw[n - 1];
    for (let k = 1; k < n; k++) {
      acc -= chooseInt(n - 1, k - 1) * kappa[k - 1] * raw[n - k - 1];
    }
    kappa[n - 1] = acc;
  }
  return kappa;
}

/**
 * Convert cumulants `[k_1, ..., k_r]` to raw moments `[m_1, ..., m_r]`.
 */
export function cumulantsToRaw(cumulants: readonly f64[]): f64[] {
  const r = cumulants.length;
  const raw = new Array<f64>(r);
  for (let n = 1; n <= r; n++) {
    let acc = cumulants[n - 1];
    for (let k = 1; k < n; k++) {
      acc += chooseInt(n - 1, k - 1) * cumulants[k - 1] * raw[n - k - 1];
    }
    raw[n - 1] = acc;
  }
  return raw;
}

/**
 * Convert raw moments `[m_1, ..., m_r]` to falling factorial moments `[f_1, ..., f_r]`.
 */
export function rawToFactorialMoments(raw: readonly f64[]): f64[] {
  const r = raw.length;
  if (r === 0) return [];
  const s = stirlingFirstTable(r);
  const out = new Array<f64>(r);
  for (let n = 1; n <= r; n++) {
    let sum = 0;
    for (let k = 1; k <= n; k++) {
      sum += s[n][k] * raw[k - 1];
    }
    out[n - 1] = sum;
  }
  return out;
}

/**
 * Convert falling factorial moments `[f_1, ..., f_r]` to raw moments `[m_1, ..., m_r]`.
 */
export function factorialToRawMoments(factorial: readonly f64[]): f64[] {
  const r = factorial.length;
  if (r === 0) return [];
  const S = stirlingSecondTable(r);
  const out = new Array<f64>(r);
  for (let n = 1; n <= r; n++) {
    let sum = 0;
    for (let k = 1; k <= n; k++) {
      sum += S[n][k] * factorial[k - 1];
    }
    out[n - 1] = sum;
  }
  return out;
}

const VALID_REPRESENTATIONS = new Set<string>(['raw', 'central', 'cumulant', 'factorial']);

/**
 * Convert a vector of moments `[v_1, v_2, ..., v_r]` between `'raw'`, `'central'`, `'cumulant'`,
 * and `'factorial'` representations (Wolfram `MomentConvert`).
 *
 * When converting from `'central'`, pass `{ mean }` if the distribution has non-zero mean
 * (the first central moment is identically 0, so `mean` supplies `m_1` / `kappa_1`).
 *
 * @param moments - Ordered moments of orders 1..r
 * @param from - Source representation (`'raw' | 'central' | 'cumulant' | 'factorial'`)
 * @param to - Target representation (`'raw' | 'central' | 'cumulant' | 'factorial'`)
 * @param opts - Optional `{ mean }` for conversions from `'central'`
 * @returns Converted moments of orders 1..r
 */
export function momentConvert(
  moments: readonly f64[],
  from: MomentRepresentation,
  to: MomentRepresentation,
  opts: MomentConvertOptions = {}
): f64[] {
  if (!Array.isArray(moments) && !ArrayBuffer.isView(moments)) {
    throw new TypeError('momentConvert: moments must be an array of numbers');
  }
  if (!VALID_REPRESENTATIONS.has(from)) {
    throw new TypeError(`momentConvert: unknown source representation "${String(from)}"`);
  }
  if (!VALID_REPRESENTATIONS.has(to)) {
    throw new TypeError(`momentConvert: unknown target representation "${String(to)}"`);
  }
  const vals = Array.from(moments, (v, i) => {
    if (typeof v !== 'number') {
      throw new TypeError(`momentConvert: moments[${i}] must be a number`);
    }
    return v;
  });
  if (vals.length === 0) return [];
  if (from === to) return vals.slice();

  const mean = opts.mean ?? 0;
  let raw: f64[];
  switch (from) {
    case 'raw':
      raw = vals;
      break;
    case 'central':
      raw = centralToRawMoments(vals, mean);
      break;
    case 'cumulant':
      raw = cumulantsToRaw(vals);
      break;
    case 'factorial':
      raw = factorialToRawMoments(vals);
      break;
  }

  switch (to) {
    case 'raw':
      return raw.slice();
    case 'central':
      return rawToCentralMoments(raw);
    case 'cumulant':
      return rawToCumulants(raw);
    case 'factorial':
      return rawToFactorialMoments(raw);
  }
}

/**
 * Evaluate shifted Legendre polynomial `P_n^*(u) = P_n(2u - 1)` for `u in [0, 1]`
 * via the numerically stable three-term recurrence.
 */
export function shiftedLegendre(n: number, u: f64): f64 {
  if (n === 0) return 1;
  const x = 2 * u - 1;
  if (n === 1) return x;
  let pPrev = 1;
  let pCurr = x;
  for (let k = 2; k <= n; k++) {
    const pNext = ((2 * k - 1) * x * pCurr - (k - 1) * pPrev) / k;
    pPrev = pCurr;
    pCurr = pNext;
  }
  return pCurr;
}

/**
 * Exact antiderivative `Phi_n(u) = int_0^u P_n^*(v) dv` of the shifted Legendre polynomial.
 */
function shiftedLegendreAntideriv(n: number, u: f64): f64 {
  if (n === 0) return u;
  return (shiftedLegendre(n + 1, u) - shiftedLegendre(n - 1, u)) / (2 * (2 * n + 1));
}

/**
 * Compute the `r`-th L-moment `lambda_r` (`r >= 1` integer) of a continuous distribution
 * via the log-tail transformed Legendre integral:
 * `lambda_r = int_0^1 Q(u) P_{r-1}^*(u) du`.
 */
export function continuousLMoment(
  ilogcdf: (logp: f64) => f64,
  ilogccdf: (logq: f64) => f64,
  order: number
): f64 {
  if (!Number.isInteger(order) || order < 1) {
    throw new RangeError(`lmoment: order must be a positive integer (got ${order})`);
  }
  const deg = order - 1;
  // Left half: u = exp(-s), s in [ln 2, Infinity)
  const left = quadGK(
    (s) => {
      const u = Math.exp(-s);
      if (u === 0) return 0;
      const q = ilogcdf(-s);
      if (!Number.isFinite(q)) return 0;
      return q * shiftedLegendre(deg, u) * u;
    },
    Math.LN2,
    Infinity,
    { absTol: 1e-12, relTol: 1e-11, maxSubdivisions: 256 },
    2
  );
  // Right half: 1 - u = exp(-s), s in [ln 2, Infinity)
  const right = quadGK(
    (s) => {
      const v = Math.exp(-s);
      if (v === 0) return 0;
      const q = ilogccdf(-s);
      if (!Number.isFinite(q)) return 0;
      // Note P_n^*(1 - v) = (-1)^n P_n^*(v), avoiding 1 - v cancellation when v is tiny!
      const poly = (deg & 1) === 0 ? shiftedLegendre(deg, v) : -shiftedLegendre(deg, v);
      return q * poly * v;
    },
    Math.LN2,
    Infinity,
    { absTol: 1e-12, relTol: 1e-11, maxSubdivisions: 256 },
    2
  );
  return left + right;
}

/**
 * Compute the `r`-th L-moment `lambda_r` of an integer-supported discrete distribution
 * using the exact piecewise antiderivative of shifted Legendre polynomials.
 */
export function discreteLMoment(
  pmf: (k: f64) => f64,
  cdf: (k: f64) => f64,
  lo: number,
  hi: number,
  center: number,
  order: number
): f64 {
  if (!Number.isInteger(order) || order < 1) {
    throw new RangeError(`lmoment: order must be a positive integer (got ${order})`);
  }
  const deg = order - 1;
  const startLo = Number.isFinite(lo) ? Math.ceil(lo) : -Infinity;
  const endHi = Number.isFinite(hi) ? Math.floor(hi) : Infinity;

  const contrib = (k: number, fPrev: f64, fCurr: f64): f64 =>
    k * (shiftedLegendreAntideriv(deg, fCurr) - shiftedLegendreAntideriv(deg, fPrev));

  if (Number.isFinite(startLo) && Number.isFinite(endHi) && endHi - startLo <= 100_000) {
    let sum = 0;
    let fPrev = 0;
    for (let k = startLo; k <= endHi; k++) {
      const p = pmf(k);
      const fCurr = Math.min(1, fPrev + p);
      if (p > 0) sum += contrib(k, fPrev, fCurr);
      fPrev = fCurr;
    }
    return sum;
  }

  // Infinite or very wide discrete support: expand outward from center.
  const c = Math.max(
    Number.isFinite(startLo) ? startLo : -1e12,
    Math.min(
      Number.isFinite(endHi) ? endHi : 1e12,
      Math.round(Number.isFinite(center) ? center : 0)
    )
  );
  let sum = 0;
  const fCenter = cdf(c);
  const pCenter = pmf(c);
  if (pCenter > 0) sum += contrib(c, Math.max(0, fCenter - pCenter), fCenter);

  let fPrev = fCenter;
  let k = c + 1;
  let tiny = 0;
  while (k <= endHi && k - c < 200_000) {
    const p = pmf(k);
    const fCurr = Math.min(1, fPrev + p);
    const term = p > 0 ? contrib(k, fPrev, fCurr) : 0;
    sum += term;
    fPrev = fCurr;
    if (p <= 1e-300 || Math.abs(term) <= 1e-15 * Math.max(1, Math.abs(sum))) {
      tiny++;
      if (tiny >= 50) break;
    } else {
      tiny = 0;
    }
    k++;
  }

  let fNext = Math.max(0, fCenter - pCenter);
  k = c - 1;
  tiny = 0;
  while (k >= startLo && c - k < 200_000) {
    const p = pmf(k);
    const fLow = Math.max(0, fNext - p);
    const term = p > 0 ? contrib(k, fLow, fNext) : 0;
    sum += term;
    fNext = fLow;
    if (p <= 1e-300 || Math.abs(term) <= 1e-15 * Math.max(1, Math.abs(sum))) {
      tiny++;
      if (tiny >= 50) break;
    } else {
      tiny = 0;
    }
    k--;
  }
  return sum;
}

/**
 * Riemann zeta function `zeta(n)` for integer `n >= 2`, accurate to full double precision.
 * Used for Gumbel cumulants `kappa_n = (n-1)! * zeta(n) * beta^n`.
 */
export function zetaInteger(n: number): f64 {
  if (!Number.isInteger(n) || n < 2) return NaN;
  if (n === 2) return (Math.PI * Math.PI) / 6;
  if (n === 3) return 1.2020569031595942;
  if (n === 4) return Math.pow(Math.PI, 4) / 90;
  if (n >= 55) return 1;
  let sum = 0;
  // Direct series converges rapidly for n >= 5 (at k = 1000, k^-5 = 1e-15).
  const limit = n >= 10 ? 100 : n >= 6 ? 1000 : 10000;
  for (let k = limit; k >= 1; k--) {
    sum += Math.pow(k, -n);
  }
  return sum;
}

/**
 * Even Bernoulli numbers `B_{2m}` via the zeta identity `B_{2m} = (-1)^{m+1} * 2 * (2m)! / (2pi)^{2m} * zeta(2m)`.
 * Used for Uniform cumulants `kappa_{2m} = (B_{2m} / (2m)) * (b - a)^{2m}`.
 */
export function bernoulliEven(twoM: number): f64 {
  if (twoM === 0) return 1;
  if (twoM < 0 || (twoM & 1) === 1) return 0;
  const m = twoM >> 1;
  let fact = 1;
  for (let i = 2; i <= twoM; i++) fact *= i;
  const sign = (m & 1) === 1 ? 1 : -1;
  return sign * 2 * (fact / Math.pow(2 * Math.PI, twoM)) * zetaInteger(twoM);
}
