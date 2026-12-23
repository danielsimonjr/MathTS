import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { quadGK } from '../family-core/quadrature.js';
import {
  kolmognDMTW,
  kolmogorovCdf,
  kolmogorovSf,
  smirnovSurvival,
} from '../../tests-of-significance/kolmogorov-distribution.js';
import {
  defineContinuousFamily,
  numericMode,
  shapeFromRawMoments,
} from '../parametric-families/family-helper.js';
import { tabulatedSampler } from './tabulated-sampler.js';

/** Validate a sample size. */
function sampleSize(fn: string, n: number): number {
  n = _numberArg(fn, 'n', n);
  if (!Number.isSafeInteger(n) || n < 1) {
    throw new RangeError(`${fn}: n must be a positive integer (got ${n})`);
  }
  return n;
}

/** Raw moments of a law on `[0, 1]` from its survival function, whose scale is `1 / sqrt(n)`. */
function momentsFromSurvival(sf: (x: f64) => f64, n: number): (order: number) => f64 {
  const cuts = [0, 0.3, 0.6, 1, 1.5, 2.5, 5].map((c) => c / Math.sqrt(n)).filter((c) => c < 1);
  cuts.push(1);
  const cache = new Map<number, f64>();
  return (order) => {
    let total = cache.get(order);
    if (total === undefined) {
      total = 0;
      for (let i = 0; i + 1 < cuts.length; i++) {
        total += quadGK((x) => order * x ** (order - 1) * sf(x), cuts[i], cuts[i + 1], {
          absTol: 1e-17,
          relTol: 1e-13,
          maxSubdivisions: 100,
        });
      }
      cache.set(order, total);
    }
    return total;
  };
}

/** Density of the one-sided statistic: the derivative of the Birnbaum-Tingey sum, term by term. */
function smirnovDensity(n: number, x: f64): f64 {
  let logChoose = 0;
  // The term of j = 0 is (1 - x)^n.
  let total = n * Math.pow(1 - x, n - 1);
  for (let j = 1; j <= n; j++) {
    logChoose += Math.log(n - j + 1) - Math.log(j);
    const a = x + j / n;
    const b = 1 - a;
    if (!(b > 0)) break;
    // Term: C(n, j) x a^(j-1) b^(n-j).
    const term = Math.exp(logChoose + (j - 1) * Math.log(a) + (n - j) * Math.log(b));
    total += term * (((n - j) * x) / b - 1 - ((j - 1) * x) / a);
  }
  return Math.max(0, total);
}

/**
 * Distribution of the one-sided Kolmogorov-Smirnov statistic `D_n+` (or `D_n-`) of a sample of the
 * size `n` from a continuous law. SciPy: `ksone(n)`.
 *
 * The survival function is the exact sum of Birnbaum and Tingey, which costs `n` operations.
 *
 * @param n - Sample size
 * @returns A {@link Distribution} object on `[0, 1]`
 *
 * @example
 * ```ts
 * ksOneSidedDist(1).cdf(0.25); // 0.25
 * ```
 */
export function ksOneSidedDist(n: number): Distribution {
  const fn = 'ksOneSidedDist';
  _noIgnoredOptions(fn, arguments, 1);
  n = sampleSize(fn, n);
  const sf = (x: f64): f64 => smirnovSurvival(n, x);
  const density = (x: f64): f64 => (n === 1 ? 1 : x === 1 ? 0 : smirnovDensity(n, x));
  return defineContinuousFamily({
    support: [0, 1],
    pdf: density,
    logpdf: (x) => Math.log(density(x)),
    cdf: (x) => 1 - sf(x),
    sf,
    ...shapeFromRawMoments(momentsFromSurvival(sf, n)),
    mode: n === 1 ? 0.5 : numericMode(density, 0, Math.min(1, 2 / Math.sqrt(n)), 64),
  });
}

/** Largest matrix of the exact density of `D_n`; a larger one gives way to a difference quotient. */
const MAX_DURBIN_SIZE = 61;

/** Row-major product of `m x m` matrices, added to `out`. */
function addProduct(a: Float64Array, b: Float64Array, m: number, out: Float64Array): void {
  for (let i = 0; i < m; i++) {
    for (let k = 0; k < m; k++) {
      const aik = a[i * m + k];
      if (aik === 0) continue;
      for (let j = 0; j < m; j++) out[i * m + j] += aik * b[k * m + j];
    }
  }
}

/**
 * Exact density of `D_n` from the matrix formula of Durbin, `P = n! / n^n (H^n)_{kk}`: the power is
 * taken with dual numbers, whose second part is the derivative in `x`.
 */
function durbinDensity(n: number, x: f64): f64 {
  const k = Math.floor(n * x) + 1;
  const m = 2 * k - 1;
  const h = k - n * x;
  const value = new Float64Array(m * m);
  const slope = new Float64Array(m * m);
  const factorial = new Float64Array(m + 1).fill(1);
  for (let i = 1; i <= m; i++) factorial[i] = factorial[i - 1] * i;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j <= Math.min(m - 1, i + 1); j++) value[i * m + j] = 1 / factorial[i - j + 1];
  }
  // dh/dx = -n.
  for (let i = 0; i < m; i++) {
    const edge = h ** (i + 1) / factorial[i + 1];
    const edgeSlope = (-n * h ** i) / factorial[i];
    value[i * m] -= edge;
    slope[i * m] -= edgeSlope;
    const last = (m - 1) * m + (m - 1 - i);
    value[last] -= edge;
    slope[last] -= edgeSlope;
  }
  if (2 * h > 1) {
    value[(m - 1) * m] += (2 * h - 1) ** m / factorial[m];
    slope[(m - 1) * m] += (-2 * n * (2 * h - 1) ** (m - 1)) / factorial[m - 1];
  }
  type Dual = [Float64Array, Float64Array];
  const times = (a: Dual, b: Dual): Dual => {
    const v = new Float64Array(m * m);
    const s = new Float64Array(m * m);
    addProduct(a[0], b[0], m, v);
    addProduct(a[0], b[1], m, s);
    addProduct(a[1], b[0], m, s);
    return [v, s];
  };
  // n! / n^n is about e^-n; one 1 / e for each factor keeps the powers in the double range.
  const factor = 1 / Math.E;
  let base: Dual = [value.map((v) => v * factor), slope.map((v) => v * factor)];
  let power: Dual | null = null;
  for (let e = n; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) power = power ? times(power, base) : base;
    if (e > 1) base = times(base, base);
  }
  const center = (k - 1) * m + (k - 1);
  return (power as Dual)[1][center] * Math.exp(_lgamma(n + 1) + n - n * Math.log(n));
}

/** Density of the two-sided statistic. */
function kolmogorovDensity(n: number, x: f64, exact: boolean): f64 {
  const t = n * x;
  if (t <= 0.5 || x >= 1) return 0;
  if (t <= 1) {
    // F = n! (2 x - 1 / n)^n.
    return 2 * n * Math.exp(_lgamma(n + 1) + (n - 1) * Math.log((2 * t - 1) / n));
  }
  if (x >= 0.5 || t * x >= 6) return 2 * smirnovDensity(n, x);
  if (exact && 2 * Math.floor(t) + 1 <= MAX_DURBIN_SIZE) return durbinDensity(n, x);
  // Central differences with two Richardson steps.
  const width = Math.min(0.02 / Math.sqrt(n), x / 4);
  const difference = (h: f64): f64 => (kolmogorovCdf(n, x + h) - kolmogorovCdf(n, x - h)) / (2 * h);
  const [d1, d2, d4] = [difference(width / 4), difference(width / 2), difference(width)];
  const [r1, r2] = [(4 * d1 - d2) / 3, (4 * d2 - d4) / 3];
  return Math.max(0, (16 * r1 - r2) / 15);
}

/**
 * Distribution of the two-sided Kolmogorov-Smirnov statistic `D_n` of a sample of the size `n` from
 * a continuous law. SciPy: `kstwo(n)`. {@link kolmogorovDist} is the limit law of `sqrt(n) D_n`.
 *
 * The distribution function follows Simard and L'Ecuyer (2011). The density is exact (the
 * derivative of Durbin's matrix formula) for `n x <= 30` and from a Richardson difference quotient
 * with a relative error of about 1e-9 above that.
 *
 * @param n - Sample size
 * @returns A {@link Distribution} object on `[1 / (2 n), 1]`
 *
 * @example
 * ```ts
 * ksTwoSidedDist(1).cdf(0.75); // 0.5
 * ```
 */
export function ksTwoSidedDist(n: number): Distribution {
  const fn = 'ksTwoSidedDist';
  _noIgnoredOptions(fn, arguments, 1);
  n = sampleSize(fn, n);
  // For n > 140 the test functions take the Pelz-Good expansion, with an error up to 1e-6, where the
  // matrix formula is still cheap enough here.
  const exact = (x: f64): boolean => n > 140 && n * x > 1 && n * x <= 30 && n * x * x < 2.2;
  const cdf = (x: f64): f64 => (exact(x) ? kolmognDMTW(n, x) : kolmogorovCdf(n, x));
  const sf = (x: f64): f64 => (exact(x) ? 1 - kolmognDMTW(n, x) : kolmogorovSf(n, x));
  const density = (x: f64): f64 => (n === 1 ? 2 : kolmogorovDensity(n, x, true));
  const low = 0.5 / n;
  const law = defineContinuousFamily({
    support: [low, 1],
    pdf: density,
    logpdf: (x) => Math.log(density(x)),
    cdf,
    sf,
    ...shapeFromRawMoments(momentsFromSurvival((x) => kolmogorovSf(n, x), n)),
    mode:
      n === 1
        ? 0.75
        : numericMode(
            (x) => kolmogorovDensity(n, x, false),
            low,
            Math.min(1, 2 / Math.sqrt(n)),
            48
          ),
    draw: n > 20 ? (rng) => sampler(rng) : undefined,
  });
  // The table takes the fast distribution function: an error of 1e-6 does not matter to a sample.
  const sampler = tabulatedSampler({
    cdf: (x) => kolmogorovCdf(n, x),
    pdf: (x) => (x > low && x < 1 ? kolmogorovDensity(n, x, false) : 0),
    quantile: law.quantile,
    isf: law.isf,
    range: () => [Math.max(low, 0.25 / Math.sqrt(n)), Math.min(1, 3 / Math.sqrt(n))],
    cells: 256,
  });
  return law;
}

/** Where the two series of the Kolmogorov law change places; both need at most 5 terms there. */
const SERIES_SPLIT = 1;

/** `sum_{k >= 1} term(k)` until the terms vanish. */
function shortSeries(term: (k: number) => f64): f64 {
  let total = 0;
  for (let k = 1; k <= 200; k++) {
    const t = term(k);
    total += t;
    if (Math.abs(t) <= 1e-17 * Math.abs(total)) break;
  }
  return total;
}

/**
 * Kolmogorov distribution, the limit law of `sqrt(n) D_n` for the two-sided Kolmogorov-Smirnov
 * statistic. SciPy: `kstwobign()`. The survival function is `2 sum (-1)^(k-1) exp(-2 k^2 x^2)`; the
 * lower tail uses the theta-function form.
 *
 * @returns A {@link Distribution} object on `[0, Infinity)`
 *
 * @example
 * ```ts
 * kolmogorovDist().isf(0.05); // 1.35809...
 * ```
 */
export function kolmogorovDist(): Distribution {
  _noIgnoredOptions('kolmogorovDist', arguments, 0);
  const upper = (x: f64): f64 =>
    2 * shortSeries((k) => (k % 2 === 1 ? 1 : -1) * Math.exp(-2 * k * k * x * x));
  /** `a_k / x^2` with `a_k = (2k - 1)^2 pi^2 / 8`. */
  const exponent = (k: number, x: f64): f64 => ((2 * k - 1) * Math.PI) ** 2 / (8 * x * x);
  const logLower = (x: f64): f64 => {
    const first = exponent(1, x);
    const rest = shortSeries((k) => Math.exp(first - exponent(k, x)));
    return 0.5 * Math.log(2 * Math.PI) - Math.log(x) - first + Math.log(rest);
  };
  const logpdf = (x: f64): f64 => {
    if (x === 0) return -Infinity;
    if (x < SERIES_SPLIT) {
      const first = exponent(1, x);
      const sum = shortSeries((k) => Math.exp(first - exponent(k, x)) * (2 * exponent(k, x) - 1));
      return 0.5 * Math.log(2 * Math.PI) - 2 * Math.log(x) - first + Math.log(sum);
    }
    const sum = shortSeries(
      (k) => (k % 2 === 1 ? 1 : -1) * k * k * Math.exp(-2 * (k * k - 1) * x * x)
    );
    return Math.log(8 * x) - 2 * x * x + Math.log(sum);
  };
  const cdf = (x: f64): f64 => (x < SERIES_SPLIT ? Math.exp(logLower(x)) : 1 - upper(x));
  // E[X^n] = n Gamma(n/2) 2^(-n/2) eta(n) with the alternating zeta function eta.
  const eta = [Math.LN2, Math.PI ** 2 / 12, 0.9015426773696957, (7 * Math.PI ** 4) / 720];
  const raw = (n: number): f64 => {
    const e = n <= 4 ? eta[n - 1] : shortSeries((k) => (k % 2 === 1 ? 1 : -1) * Math.pow(k, -n));
    return n * Math.exp(_lgamma(n / 2) - (n / 2) * Math.LN2) * e;
  };
  return defineContinuousFamily({
    support: [0, Infinity],
    logpdf,
    cdf,
    sf: (x) => (x < SERIES_SPLIT ? 1 - cdf(x) : upper(x)),
    logcdf: (x) => (x < SERIES_SPLIT ? logLower(x) : Math.log1p(-upper(x))),
    ...shapeFromRawMoments(raw),
    mode: numericMode(logpdf, 0.5, 1),
    rawMoment: raw,
  });
}
