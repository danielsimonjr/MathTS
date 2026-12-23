import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { normalLogCdfStd } from '../family-core/tail-math.js';
import { type f64 } from '../types.js';
import { stirlingError } from '@danielsimonjr/mathts-core/special';
import { devianceHalf, logBetaKernel, logPoissonMass } from './saddle-point.js';
import { logUnimodalIntegral } from './unimodal-integral.js';

/** Largest index of a series term: above it `j + 1` is not exact. */
const MAX_INDEX = 2 ** 52;

/** Width (standard deviation in `j`) from which a series is summed with steps. */
const WIDE_SERIES = 60;

/** Largest number of terms on one side of the peak, far beyond the last useful one. */
const MAX_TERMS = 10000;

/**
 * Logarithm of `sum_j t_j` over `j >= 0` for positive terms whose ratio `ratio(j) = t_{j+1} / t_j`
 * decreases in `j`. The sum starts at the largest term and runs to both sides, so it neither
 * underflows for a large noncentrality nor cancels. In a wide series only every `step`-th term is
 * computed, six to a width: for a smooth bell the error of that sum is of the order
 * `exp(-2 pi^2 6^2)`.
 */
function logPeakedSeries(logTerm: (j: number) => f64, ratio: (j: number) => f64): f64 {
  let lo = 0;
  let hi = 1;
  while (ratio(hi) > 1 && hi < MAX_INDEX) {
    lo = hi;
    hi *= 2;
  }
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (ratio(mid) > 1) lo = mid;
    else hi = mid;
  }
  const peak = ratio(lo) > 1 ? hi : lo;
  if (peak > WIDE_SERIES) {
    // The curvature of the log terms at the peak is the slope of the log ratio.
    const h = Math.max(1, Math.floor(peak * 1e-3));
    const width = Math.sqrt((2 * h) / Math.log(ratio(peak - h) / ratio(peak + h)));
    if (!(width < WIDE_SERIES)) {
      const step = Math.floor(width / 6);
      const top = logTerm(peak);
      let sum = 1;
      for (const move of [step, -step]) {
        for (let i = 1; i < MAX_TERMS && peak + i * move >= 0; i++) {
          const term = Math.exp(logTerm(peak + i * move) - top);
          sum += term;
          if (!(term >= 1e-17 * sum)) break;
        }
      }
      return top + Math.log(sum * step);
    }
  }
  let sum = 1;
  let term = 1;
  // The negated tests also stop at NaN, which no term can leave again.
  for (let j = peak; j < peak + MAX_TERMS; j++) {
    term *= ratio(j);
    sum += term;
    if (!(term >= 1e-17 * sum)) break;
  }
  term = 1;
  for (let j = peak - 1; j >= Math.max(0, peak - MAX_TERMS); j--) {
    term /= ratio(j);
    sum += term;
    if (!(term >= 1e-17 * sum)) break;
  }
  return logTerm(peak) + Math.log(sum);
}

/**
 * `ln I_nu(z) - R + nu asinh(nu / z)` with `R = sqrt(nu^2 + z^2)`, by the uniform (Debye)
 * expansion, DLMF 10.41.3. The terms are written in `1 / R`, so they hold for small `nu` too; for
 * `R > 500` the first one left out is below 1e-14.
 */
function logBesselRest(nu: f64, R: f64): f64 {
  const q = (nu / R) ** 2;
  const u1 = (3 - 5 * q) / 24;
  const u2 = (81 + q * (-462 + q * 385)) / 1152;
  const u3 = (30375 + q * (-369603 + q * (765765 - q * 425425))) / 414720;
  const u4 =
    (4465125 + q * (-94121676 + q * (349922430 + q * (-446185740 + q * 185910725)))) / 39813120;
  const series = (u1 + (u2 + (u3 + u4 / R) / R) / R) / R;
  return -0.5 * Math.log(2 * Math.PI * R) + Math.log1p(series);
}

/** Log density of the noncentral chi-squared law with `df` degrees of freedom at `x > 0`. */
export function logNoncentralChi2Density(x: f64, df: f64, nc: f64): f64 {
  const h = nc / 2;
  const y = x / 2;
  const a = df / 2;
  if (nc === 0) return Math.log(a / x) + logPoissonMass(y, a);
  const z = Math.sqrt(nc) * Math.sqrt(x);
  const nu = a - 1;
  const R = Math.hypot(nu, z);
  if (R > 500 && z > 0) {
    // f = exp(-(x + nc) / 2) (x / nc)^(nu / 2) I_nu(z) / 2 with the uniform expansion of I_nu. The
    // exponents sum to -nu (d - ln(1 + d)) - nc d^2 / 2, where no large terms cancel.
    const w = nu + R;
    const d = (x - w) / w;
    return logBesselRest(nu, R) - Math.LN2 - (nu / w) * devianceHalf(w, x) - 0.5 * nc * d * d;
  }
  return logPeakedSeries(
    (j) => logPoissonMass(h, j) - Math.LN2 - y + (a + j - 1) * Math.log(y) - _lgamma(a + j),
    (j) => (h * y) / ((j + 1) * (a + j))
  );
}

/** Log density of the noncentral F law at `x > 0`. */
export function logNoncentralFDensity(x: f64, dfn: f64, dfd: f64, nc: f64): f64 {
  const h = nc / 2;
  const a = dfn / 2;
  const b = dfd / 2;
  const r = (dfn * x) / dfd;
  const y = r / (1 + r);
  const rest = 1 / (1 + r);
  const logX = Math.log(x);
  return logPeakedSeries(
    (j) => logPoissonMass(h, j) + logBetaKernel(y, rest, a + j, b) - logX,
    (j) => (h * y * (a + b + j)) / ((j + 1) * (a + j))
  );
}

/** Log tail of a law on `(0, Infinity)` from its log density, integrated in `ln x`. */
function logPositiveTail(
  logDensity: (x: f64) => f64,
  x: f64,
  upper: boolean,
  peak: f64,
  step: f64
): f64 {
  const logf = (u: f64): f64 => {
    const t = Math.exp(u);
    if (t === 0 || t === Infinity) return -Infinity;
    return logDensity(t) + u;
  };
  const u = Math.log(x);
  const guess = Math.log(peak);
  return upper
    ? logUnimodalIntegral(logf, u, Infinity, guess, step)
    : logUnimodalIntegral(logf, -Infinity, u, guess, step);
}

/** Log CDF (or log survival function, with `upper`) of the noncentral chi-squared law at `x > 0`. */
export function logNoncentralChi2Tail(x: f64, df: f64, nc: f64, upper: boolean): f64 {
  const mean = df + nc;
  const step = Math.min(1, Math.sqrt(2 * (df + 2 * nc)) / mean);
  return logPositiveTail((t) => logNoncentralChi2Density(t, df, nc), x, upper, mean, step);
}

/** Log CDF (or log survival function, with `upper`) of the noncentral F law at `x > 0`. */
export function logNoncentralFTail(x: f64, dfn: f64, dfd: f64, nc: f64, upper: boolean): f64 {
  const density = (t: f64): f64 => logNoncentralFDensity(t, dfn, dfd, nc);
  return logPositiveTail(density, x, upper, (dfn + nc) / dfn, 0.5);
}

/** What {@link logNoncentralT} returns: the log of the lower tail, the upper tail or the density. */
export type NoncentralTPart = 'cdf' | 'sf' | 'pdf';

/**
 * Log CDF, log survival function or log density of the noncentral t law at `t`.
 *
 * With `S = sqrt(V / df)`, `V ~ chi2(df)`, the CDF is `E[Phi(t S - nc)]`, the survival function is
 * `E[Phi(nc - t S)]` and the density is `E[S phi(t S - nc)]`. Each integrand is positive and
 * unimodal in `ln S`, so no part cancels, in either tail.
 */
export function logNoncentralT(part: NoncentralTPart, t: f64, df: f64, nc: f64): f64 {
  // The log density of u = ln S is ln 2 + h ln h - ln Gamma(h) + 2 h (u - S^2 / 2) with h = df / 2.
  // The Stirling form keeps its digits for a large df, where h ln h and ln Gamma(h) cancel.
  const h = df / 2;
  const logNorm = Math.LN2 + 0.5 * Math.log(h / (2 * Math.PI)) - stirlingError(h);
  const logHalf2Pi = 0.5 * Math.log(2 * Math.PI);
  const logf = (u: f64): f64 => {
    const s = Math.exp(u);
    if (s === Infinity) return -Infinity;
    const base = logNorm + h * (2 * u - Math.expm1(2 * u));
    if (base === -Infinity) return -Infinity;
    const z = t * s - nc;
    if (part === 'cdf') return base + normalLogCdfStd(z);
    if (part === 'sf') return base + normalLogCdfStd(-z);
    return base + u - 0.5 * z * z - logHalf2Pi;
  };
  return logUnimodalIntegral(logf, -Infinity, Infinity, 0, Math.min(1, 1 / Math.sqrt(df)));
}

/**
 * Lower or upper tail probability of the noncentral t law, for any `t` and `nc` (also infinite)
 * and `df > 0`. An infinite `df` gives the normal law with the mean `nc`.
 */
export function noncentralTTail(part: 'cdf' | 'sf', t: f64, df: f64, nc: f64): f64 {
  if (Number.isNaN(t) || Number.isNaN(df) || Number.isNaN(nc)) return NaN;
  const lower = part === 'cdf';
  if (!Number.isFinite(nc)) return Number.isFinite(t) ? Number(nc < 0 === lower) : NaN;
  if (!Number.isFinite(t)) return Number(t > 0 === lower);
  if (df === Infinity) return Math.exp(normalLogCdfStd(lower ? t - nc : nc - t));
  return probabilityOf(
    () => logNoncentralT(part, t, df, nc),
    () => logNoncentralT(lower ? 'sf' : 'cdf', t, df, nc)
  );
}

/** Probability from its log, or from the log of the complement when it is near 1. */
export function probabilityOf(own: () => f64, complement: () => f64): f64 {
  const v = own();
  return v > -0.5 ? 1 - Math.exp(Math.min(0, complement())) : Math.exp(v);
}
