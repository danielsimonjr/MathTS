import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { normalSampleRng } from '../../probability-laws/gamma-sample.js';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { chiSquaredDist } from '../chi-squared.js';
import { fDist } from '../fisher-f.js';
import { poissonDist } from '../poisson.js';
import { tDist } from '../student-t.js';
import { _gammaRandomRng } from '../random.js';
import { tailedFamily, entropyInLog } from './family-shell.js';
import {
  logNoncentralChi2Density,
  logNoncentralChi2Tail,
  logNoncentralFDensity,
  logNoncentralFTail,
  logNoncentralT,
} from './noncentral-kernels.js';

/** Validate a positive finite parameter. */
function positive(name: string, param: string, value: unknown): f64 {
  const v = _numberArg(name, param, value);
  if (!(v > 0) || v === Infinity) {
    throw prefixedDomainError(name, `${param} must be a finite positive number`);
  }
  return v;
}

/** Validate a non-negative finite noncentrality. */
function nonNegative(name: string, param: string, value: unknown): f64 {
  const v = _numberArg(name, param, value);
  if (!(v >= 0) || v === Infinity) {
    throw prefixedDomainError(name, `${param} must be a finite non-negative number`);
  }
  return v;
}

/** Position of the largest value of a unimodal log density on `(0, Infinity)`. */
function positiveMode(logDensity: (x: f64) => f64, start: f64): f64 {
  let a = 0;
  let b = start;
  while (logDensity(2 * b) > logDensity(b)) b *= 2;
  b *= 2;
  const g = (Math.sqrt(5) - 1) / 2;
  let c = b - g * (b - a);
  let d = a + g * (b - a);
  let fc = logDensity(c);
  let fd = logDensity(d);
  for (let i = 0; i < 90 && b - a > 1e-10 * b; i++) {
    if (fc > fd) {
      b = d;
      d = c;
      fd = fc;
      c = b - g * (b - a);
      fc = logDensity(c);
    } else {
      a = c;
      c = d;
      fc = fd;
      d = a + g * (b - a);
      fd = logDensity(d);
    }
  }
  return 0.5 * (a + b);
}

/** One noncentral chi-squared draw: a Poisson mixture of central laws. */
function drawNoncentralChi2(df: f64, nc: f64, rng: () => number): f64 {
  if (df > 1) {
    const z = normalSampleRng(rng) + Math.sqrt(nc);
    return z * z + 2 * _gammaRandomRng((df - 1) / 2, rng);
  }
  // df <= 1: J ~ Poisson(nc / 2) counts unit-rate arrivals before nc / 2.
  // For a large mean the arrivals would take that many steps, so invert the Poisson CDF.
  if (nc / 2 > 50) {
    return 2 * _gammaRandomRng(df / 2 + poissonDist(nc / 2).quantile(rng()), rng);
  }
  let j = 0;
  let t = -Math.log1p(-rng());
  while (t < nc / 2) {
    // The mean of j is at most 50: thousands of arrivals mean that the source is not random.
    if (++j > 10000) {
      throw new RangeError('noncentral draw: the random source does not give uniform numbers');
    }
    t -= Math.log1p(-rng());
  }
  return 2 * _gammaRandomRng(df / 2 + j, rng);
}

/** Raw moments 1..n of the noncentral chi-squared law, from its cumulants. */
function noncentralChi2RawMoments(df: f64, nc: f64, n: number): f64[] {
  // kappa_i = 2^(i-1) (i-1)! (df + i nc); m_i = sum_k C(i-1, k-1) kappa_k m_(i-k).
  const kappa: f64[] = [];
  let f = 1;
  for (let i = 1; i <= n; i++) {
    kappa.push(f * (df + i * nc));
    f *= 2 * i;
  }
  const m: f64[] = [1];
  for (let i = 1; i <= n; i++) {
    let sum = 0;
    let choose = 1;
    for (let k = 1; k <= i; k++) {
      sum += choose * kappa[k - 1] * m[i - k];
      choose *= (i - k) / k;
    }
    m.push(sum);
  }
  return m.slice(1);
}

/** Skewness and excess kurtosis from raw moments 1..4. */
function shapeFromRaw(m: readonly f64[], variance: f64): [f64, f64] {
  const [m1, m2, m3, m4] = m;
  const c3 = m3 - 3 * m1 * m2 + 2 * m1 ** 3;
  const c4 = m4 - 4 * m1 * m3 + 6 * m1 * m1 * m2 - 3 * m1 ** 4;
  return [c3 / Math.pow(variance, 1.5), c4 / (variance * variance) - 3];
}

/**
 * Noncentral chi-squared distribution: the law of `sum (Z_i + mu_i)^2` with `nc = sum mu_i^2`.
 *
 * SciPy: `scipy.stats.ncx2(df, nc)`. MATLAB: `ncx2pdf`, `ncx2cdf`, `ncx2inv`, `ncx2stat`.
 * `nc = 0` gives the central law. Both tails keep relative precision.
 *
 * @param df - Degrees of freedom (positive)
 * @param nc - Noncentrality (non-negative)
 * @returns Distribution object
 *
 * @example
 * noncentralChiSquaredDist(4, 2).mean // 6
 */
export function noncentralChiSquaredDist(df: f64, nc: f64): Distribution {
  _noIgnoredOptions('noncentralChiSquaredDist', arguments, 2);
  df = positive('noncentralChiSquaredDist', 'df', df);
  nc = nonNegative('noncentralChiSquaredDist', 'nc', nc);
  if (nc === 0) return chiSquaredDist(df);
  const logpdf = (x: f64): f64 => logNoncentralChi2Density(x, df, nc);
  const mean = df + nc;
  const variance = 2 * (df + 2 * nc);
  return tailedFamily({
    support: [0, Infinity],
    logpdf,
    logpdfAtEnd: () => (df < 2 ? Infinity : df === 2 ? -Math.LN2 - nc / 2 : -Infinity),
    logcdf: (x) => logNoncentralChi2Tail(x, df, nc, false),
    logsf: (x) => logNoncentralChi2Tail(x, df, nc, true),
    mean,
    variance,
    skewness: (Math.pow(2, 1.5) * (df + 3 * nc)) / Math.pow(df + 2 * nc, 1.5),
    kurtosis: (12 * (df + 4 * nc)) / (df + 2 * nc) ** 2,
    mode: df < 2 ? 0 : positiveMode(logpdf, mean),
    entropy: () => entropyInLog(logpdf, mean),
    rawMoment: (n) => noncentralChi2RawMoments(df, nc, n)[n - 1],
    mgf: (t) => {
      if (Number.isNaN(t)) return NaN;
      const s = 1 - 2 * t;
      return s > 0 ? Math.exp((nc * t) / s - (df / 2) * Math.log(s)) : Infinity;
    },
    draw: (rng) => drawNoncentralChi2(df, nc, rng),
  });
}

/**
 * Noncentral F distribution: the law of `(X / dfn) / (Y / dfd)` with `X ~ ncx2(dfn, nc)` and
 * `Y ~ chi2(dfd)`.
 *
 * SciPy: `scipy.stats.ncf(dfn, dfd, nc)`. MATLAB: `ncfpdf`, `ncfcdf`, `ncfinv`, `ncfstat`.
 * The mean is infinite for `dfd <= 2` and the variance for `dfd <= 4`.
 *
 * @param dfn - Numerator degrees of freedom (positive)
 * @param dfd - Denominator degrees of freedom (positive)
 * @param nc - Noncentrality of the numerator (non-negative)
 * @returns Distribution object
 *
 * @example
 * noncentralFDist(3, 10, 4).cdf(2) // 0.46636
 */
export function noncentralFDist(dfn: f64, dfd: f64, nc: f64): Distribution {
  _noIgnoredOptions('noncentralFDist', arguments, 3);
  dfn = positive('noncentralFDist', 'dfn', dfn);
  dfd = positive('noncentralFDist', 'dfd', dfd);
  nc = nonNegative('noncentralFDist', 'nc', nc);
  if (nc === 0) return fDist(dfn, dfd);
  const logpdf = (x: f64): f64 => logNoncentralFDensity(x, dfn, dfd, nc);
  const chi2Raw = noncentralChi2RawMoments(dfn, nc, 4);
  const lgHalf = _lgamma(dfd / 2);
  const raw = (n: number): f64 => {
    if (2 * n >= dfd) return Infinity;
    const chi = n <= 4 ? chi2Raw[n - 1] : noncentralChi2RawMoments(dfn, nc, n)[n - 1];
    return chi * Math.exp(n * Math.log(dfd / (2 * dfn)) + _lgamma(dfd / 2 - n) - lgHalf);
  };
  const s = dfn + nc;
  const mean = dfd > 2 ? (dfd * s) / (dfn * (dfd - 2)) : Infinity;
  const variance =
    dfd > 4
      ? (2 * (dfd / dfn) ** 2 * (s * s + (s + nc) * (dfd - 2))) / ((dfd - 2) ** 2 * (dfd - 4))
      : Infinity;
  const [skewness, kurtosis] = shapeFromRaw([raw(1), raw(2), raw(3), raw(4)], variance);
  const center = s / dfn;
  return tailedFamily({
    support: [0, Infinity],
    logpdf,
    logpdfAtEnd: () => (dfn < 2 ? Infinity : dfn === 2 ? -nc / 2 : -Infinity),
    logcdf: (x) => logNoncentralFTail(x, dfn, dfd, nc, false),
    logsf: (x) => logNoncentralFTail(x, dfn, dfd, nc, true),
    solverStart: [center, center / 2],
    mean,
    variance,
    skewness: dfd > 6 ? skewness : NaN,
    kurtosis: dfd > 8 ? kurtosis : NaN,
    mode: dfn < 2 ? 0 : positiveMode(logpdf, center),
    entropy: () => entropyInLog(logpdf, center),
    rawMoment: raw,
    draw: (rng) =>
      drawNoncentralChi2(dfn, nc, rng) / dfn / ((2 * _gammaRandomRng(dfd / 2, rng)) / dfd),
  });
}

/**
 * Noncentral t distribution: the law of `(Z + nc) / sqrt(V / df)` with `Z ~ N(0, 1)` and
 * `V ~ chi2(df)`.
 *
 * SciPy: `scipy.stats.nct(df, nc)`. MATLAB: `nctpdf`, `nctcdf`, `nctinv`, `nctstat`.
 * The mean is undefined (NaN) for `df <= 1`, and the variance is infinite for `df <= 2`.
 *
 * @param df - Degrees of freedom (positive)
 * @param nc - Noncentrality (any finite number)
 * @returns Distribution object
 *
 * @example
 * noncentralTDist(10, 2).cdf(1.5) // 0.30479
 */
export function noncentralTDist(df: f64, nc: f64): Distribution {
  _noIgnoredOptions('noncentralTDist', arguments, 2);
  df = positive('noncentralTDist', 'df', df);
  nc = _numberArg('noncentralTDist', 'nc', nc);
  if (!Number.isFinite(nc)) throw prefixedDomainError('noncentralTDist', 'nc must be finite');
  if (nc === 0) return tDist(df);
  const logpdf = (t: f64): f64 => logNoncentralT('pdf', t, df, nc);
  const lgHalf = _lgamma(df / 2);
  // E[S^-n] for S = sqrt(V / df).
  const inverseMoment = (n: number): f64 =>
    Math.exp((n / 2) * Math.log(df / 2) + _lgamma((df - n) / 2) - lgHalf);
  const raw = (n: number): f64 => {
    if (n >= df) return n % 2 === 0 ? Infinity : NaN;
    // E[(Z + nc)^n] = sum over even k of C(n, k) (k - 1)!! nc^(n - k).
    let sum = 0;
    let coeff = 1;
    for (let k = 0; k <= n; k += 2) {
      sum += coeff * Math.pow(nc, n - k);
      coeff *= ((n - k) * (n - k - 1)) / (k + 2);
    }
    return inverseMoment(n) * sum;
  };
  const mean = df > 1 ? raw(1) : NaN;
  const variance = df > 2 ? (df * (1 + nc * nc)) / (df - 2) - mean * mean : df > 1 ? Infinity : NaN;
  const [skewness, kurtosis] = shapeFromRaw([raw(1), raw(2), raw(3), raw(4)], variance);
  // The mode has the sign of nc and |mode| < |nc| sqrt(df / (df + 5/2)) (1 + small).
  const mirror = (t: f64): f64 => logNoncentralT('pdf', t, df, Math.abs(nc));
  return tailedFamily({
    support: [-Infinity, Infinity],
    logpdf,
    logcdf: (t) => logNoncentralT('cdf', t, df, nc),
    logsf: (t) => logNoncentralT('sf', t, df, nc),
    solverStart: [nc, 1 + Math.abs(nc) / Math.sqrt(df)],
    mean,
    variance,
    skewness: df > 3 ? skewness : NaN,
    kurtosis: df > 4 ? kurtosis : NaN,
    mode: Math.sign(nc) * positiveMode(mirror, Math.abs(nc)),
    rawMoment: raw,
    draw: (rng) => (normalSampleRng(rng) + nc) / Math.sqrt((2 * _gammaRandomRng(df / 2, rng)) / df),
  });
}
