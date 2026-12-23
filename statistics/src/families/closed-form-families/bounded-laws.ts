import { digammaScalar, _lgamma } from '@danielsimonjr/mathts-core/special';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { betaDist } from '../beta.js';
import { withLocScale } from '../family-core/distribution-builder.js';
import {
  defineContinuousFamily,
  openUniform,
  requireFinite,
  requirePositive,
  shapeFromRawMoments,
} from '../parametric-families/family-helper.js';

const EULER_GAMMA = 0.5772156649015329;

/**
 * Kumaraswamy distribution on `[0, 1]` with the survival function `(1 - x^a)^b`.
 * Wolfram: `KumaraswamyDistribution[a, b]`.
 *
 * @param a - Shape > 0 at the lower end
 * @param b - Shape > 0 at the upper end
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * kumaraswamyDist(2, 3).sf(0.5); // 0.75^3
 * ```
 */
export function kumaraswamyDist(a: number, b: number): Distribution {
  const fn = 'kumaraswamyDist';
  _noIgnoredOptions(fn, arguments, 2);
  a = _numberArg(fn, 'a', a);
  b = _numberArg(fn, 'b', b);
  requirePositive(fn, 'a', a);
  requirePositive(fn, 'b', b);
  /** `ln(1 - x^a)`, accurate at both ends. */
  const logComplement = (x: f64): f64 => Math.log(-Math.expm1(a * Math.log(x)));
  const logsf = (x: f64): f64 => {
    const u = a * Math.log(x);
    return b * (u < -1 ? Math.log1p(-Math.exp(u)) : logComplement(x));
  };
  const invert = (logq: f64): f64 => Math.pow(-Math.expm1(logq / b), 1 / a);
  const raw = (n: number): f64 =>
    Math.exp(Math.log(b) + _lgamma(1 + n / a) + _lgamma(b) - _lgamma(1 + n / a + b));
  return defineContinuousFamily({
    support: [0, 1],
    logpdf: (x) =>
      Math.log(a * b) +
      (a === 1 ? 0 : (a - 1) * Math.log(x)) +
      (b === 1 ? 0 : ((b - 1) * logsf(x)) / b),
    cdf: (x) => -Math.expm1(logsf(x)),
    sf: (x) => Math.exp(logsf(x)),
    logsf,
    quantile: (p) => invert(Math.log1p(-p)),
    isf: (q) => invert(Math.log(q)),
    ...shapeFromRawMoments(raw),
    mode:
      a * b === 1 && a === 1
        ? 0.5
        : a >= 1 && b >= 1
          ? Math.pow((a - 1) / (a * b - 1), 1 / a)
          : b < 1
            ? 1
            : 0,
    entropy: () => 1 - 1 / b + (1 - 1 / a) * (digammaScalar(b + 1) + EULER_GAMMA) - Math.log(a * b),
    rawMoment: raw,
  });
}

/**
 * Power-function distribution with the density `a x^(a-1)` on `[0, 1]`, shifted and scaled to
 * `[loc, loc + scale]`.
 *
 * SciPy: `powerlaw(a, loc, scale)`; Wolfram: `PowerDistribution[k, a]` is
 * `powerFunctionDist(a, 0, 1 / k)`.
 *
 * @param a - Shape > 0
 * @param loc - Lower end (default 0)
 * @param scale - Length of the support > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * powerFunctionDist(2).cdf(0.5); // 0.25
 * ```
 */
export function powerFunctionDist(a: number, loc: number = 0, scale: number = 1): Distribution {
  const fn = 'powerFunctionDist';
  _noIgnoredOptions(fn, arguments, 3);
  a = _numberArg(fn, 'a', a);
  loc = _numberArg(fn, 'loc', loc);
  scale = _numberArg(fn, 'scale', scale);
  requirePositive(fn, 'a', a);
  requireFinite(fn, 'loc', loc);
  requirePositive(fn, 'scale', scale);
  return defineContinuousFamily(
    {
      support: [0, 1],
      logpdf: (x) => Math.log(a) + (a === 1 ? 0 : (a - 1) * Math.log(x)),
      cdf: (x) => Math.pow(x, a),
      sf: (x) => -Math.expm1(a * Math.log(x)),
      logcdf: (x) => a * Math.log(x),
      quantile: (p) => Math.pow(p, 1 / a),
      isf: (q) => Math.exp(Math.log1p(-q) / a),
      mean: a / (a + 1),
      variance: a / ((a + 2) * (a + 1) ** 2),
      skewness: ((2 * (1 - a)) / (a + 3)) * Math.sqrt((a + 2) / a),
      kurtosis: (6 * (a ** 3 - a ** 2 - 6 * a + 2)) / (a * (a + 3) * (a + 4)),
      mode: a > 1 ? 1 : a === 1 ? 0.5 : 0,
      entropy: () => 1 - 1 / a - Math.log(a),
      rawMoment: (n) => a / (a + n),
    },
    loc,
    scale
  );
}

/**
 * R distribution (symmetric beta) with the density proportional to `(1 - x^2)^(c/2 - 1)` on
 * `[-1, 1]`. SciPy: `rdist(c)`. `c = 2` is the uniform law, `c = 3` the semicircle law; for an
 * integer `c` it is the law of one coordinate of a uniform point on the sphere of `R^(c+1)`.
 *
 * @param c - Shape > 0
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * symmetricBetaDist(4).cdf(0); // 0.5
 * ```
 */
export function symmetricBetaDist(c: number): Distribution {
  const fn = 'symmetricBetaDist';
  _noIgnoredOptions(fn, arguments, 1);
  c = _numberArg(fn, 'c', c);
  requirePositive(fn, 'c', c);
  return withLocScale(betaDist(c / 2, c / 2), -1, 2);
}

/**
 * Wigner semicircle distribution on `[center - radius, center + radius]`.
 *
 * Wolfram: `WignerSemicircleDistribution[radius]` and `[center, radius]`; SciPy:
 * `semicircular(loc=center, scale=radius)`.
 *
 * @param radius - Radius > 0 (default 1)
 * @param center - Center (default 0)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * wignerSemicircleDist(2).variance; // 1
 * ```
 */
export function wignerSemicircleDist(radius: number = 1, center: number = 0): Distribution {
  const fn = 'wignerSemicircleDist';
  _noIgnoredOptions(fn, arguments, 2);
  radius = _numberArg(fn, 'radius', radius);
  center = _numberArg(fn, 'center', center);
  requirePositive(fn, 'radius', radius);
  requireFinite(fn, 'center', center);
  return withLocScale(symmetricBetaDist(3), center, radius);
}

/**
 * (Modified) PERT distribution: a beta law on `[min, max]` with the mode `mode` and the mean
 * `(min + lambda mode + max) / (lambda + 2)`. Wolfram: `PERTDistribution[{min, max}, mode, lambda]`.
 *
 * @param min - Lower end
 * @param mode - Mode in `[min, max]`
 * @param max - Upper end > `min`
 * @param lambda - Weight >= 0 of the mode (default 4, the classical PERT law)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * pertDist(0, 2, 10).mean; // (0 + 8 + 10) / 6 = 3
 * ```
 */
export function pertDist(min: number, mode: number, max: number, lambda: number = 4): Distribution {
  const fn = 'pertDist';
  _noIgnoredOptions(fn, arguments, 4);
  min = _numberArg(fn, 'min', min);
  mode = _numberArg(fn, 'mode', mode);
  max = _numberArg(fn, 'max', max);
  lambda = _numberArg(fn, 'lambda', lambda);
  requireFinite(fn, 'min', min);
  requireFinite(fn, 'max', max);
  requireFinite(fn, 'mode', mode);
  requireFinite(fn, 'lambda', lambda);
  if (!(min < max)) throw new RangeError(`${fn}: min must be below max`);
  if (!(mode >= min && mode <= max)) throw new RangeError(`${fn}: mode must be in [min, max]`);
  if (!(lambda >= 0)) throw new RangeError(`${fn}: lambda must not be negative`);
  const width = max - min;
  const base = betaDist(1 + (lambda * (mode - min)) / width, 1 + (lambda * (max - mode)) / width);
  return withLocScale(base, min, width);
}

/**
 * Trapezoidal distribution on `[0, 1]`: the density rises on `[0, c]`, is constant on `[c, d]` and
 * falls on `[d, 1]`. SciPy: `trapezoid(c, d, loc, scale)`.
 *
 * @param c - End of the rising part, `0 <= c <= d`
 * @param d - Start of the falling part, `d <= 1`
 * @param loc - Lower end (default 0)
 * @param scale - Length of the support > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * trapezoidalDist(0.25, 0.75).pdf(0.5); // 2 / 1.5
 * ```
 */
export function trapezoidalDist(
  c: number,
  d: number,
  loc: number = 0,
  scale: number = 1
): Distribution {
  const fn = 'trapezoidalDist';
  _noIgnoredOptions(fn, arguments, 4);
  c = _numberArg(fn, 'c', c);
  d = _numberArg(fn, 'd', d);
  loc = _numberArg(fn, 'loc', loc);
  scale = _numberArg(fn, 'scale', scale);
  if (!(c >= 0 && c <= d && d <= 1)) throw new RangeError(`${fn}: 0 <= c <= d <= 1 must hold`);
  requireFinite(fn, 'loc', loc);
  requirePositive(fn, 'scale', scale);
  const height = 2 / (1 + d - c);
  const fall = 1 - d;
  /** `P(X <= x)` up to `d` for a rise of the length `rise`; the upper tail uses it mirrored. */
  const lower = (x: f64, rise: f64): f64 =>
    x < rise ? (height * x * x) / (2 * rise) : height * (x - rise / 2);
  const cdf = (x: f64): f64 => (x <= d ? lower(x, c) : 1 - lower(1 - x, fall));
  const sf = (x: f64): f64 => (x >= c ? lower(1 - x, fall) : 1 - lower(x, c));
  const invert = (p: f64, rise: f64): f64 =>
    p < (height * rise) / 2 ? Math.sqrt((2 * p * rise) / height) : p / height + rise / 2;
  const upperMass = (height * fall) / 2;
  const lowerMass = (height * c) / 2;
  // The law is a mixture of three pieces; each has exact central moments about any point.
  const about = (m: f64, n: number): f64 => {
    /** `integral of (x - m)^n * (value at p, linear to value at q)` over `[p, q]`. */
    const piece = (p: f64, q: f64, vp: f64, vq: f64): f64 => {
      if (q <= p) return 0;
      const slope = (vq - vp) / (q - p);
      const at = (x: f64): f64 => {
        const t = x - m;
        const constant = vp + slope * (m - p);
        return (constant * t ** (n + 1)) / (n + 1) + (slope * t ** (n + 2)) / (n + 2);
      };
      return at(q) - at(p);
    };
    return piece(0, c, 0, height) + piece(c, d, height, height) + piece(d, 1, height, 0);
  };
  const mean = about(0, 1);
  const variance = about(mean, 2);
  return defineContinuousFamily(
    {
      support: [0, 1],
      logpdf: (x) =>
        Math.log(x < c ? (height * x) / c : x > d ? (height * (1 - x)) / fall : height),
      cdf,
      sf,
      quantile: (p) => (p <= 1 - upperMass ? invert(p, c) : 1 - invert(1 - p, fall)),
      isf: (q) => (q <= 1 - lowerMass ? 1 - invert(q, fall) : invert(1 - q, c)),
      mean,
      variance,
      skewness: about(mean, 3) / variance ** 1.5,
      kurtosis: about(mean, 4) / variance ** 2 - 3,
      mode: (c + d) / 2,
      entropy: () => (0.5 * (1 - d + c)) / (1 + d - c) + Math.log(0.5 * (1 + d - c)),
      rawMoment: (n) => about(0, n),
    },
    loc,
    scale
  );
}

/**
 * Wrapped Cauchy distribution on the circle, given on `[loc, loc + 2 pi]` with the mode at both
 * ends as SciPy does: `wrapcauchy(c, loc)`. The density is
 * `(1 - c^2) / (2 pi (1 + c^2 - 2 c cos(x)))`.
 *
 * @param c - Concentration in `(0, 1)`, the mean resultant length
 * @param loc - Mean direction, the lower end of the support (default 0)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * wrappedCauchyDist(0.5).cdf(Math.PI); // 0.5
 * ```
 */
export function wrappedCauchyDist(c: number, loc: number = 0): Distribution {
  const fn = 'wrappedCauchyDist';
  _noIgnoredOptions(fn, arguments, 2);
  c = _numberArg(fn, 'c', c);
  loc = _numberArg(fn, 'loc', loc);
  if (!(c > 0 && c < 1)) throw new RangeError(`${fn}: c must be in (0, 1)`);
  requireFinite(fn, 'loc', loc);
  const ratio = (1 + c) / (1 - c);
  const TWO_PI = 2 * Math.PI;
  /** Mass of `[0, x]` for `x` up to `pi`. */
  const half = (x: f64): f64 => Math.atan2(ratio * Math.sin(x / 2), Math.cos(x / 2)) / Math.PI;
  const point = (p: f64): f64 =>
    2 * Math.atan2(Math.sin(Math.PI * p), ratio * Math.cos(Math.PI * p));
  // Var = pi^2/3 + 4 sum c^k/k^2, from the Fourier series of (x - pi)^2.
  const dilogarithm = dilog(c);
  const variance = Math.PI ** 2 / 3 + 4 * dilogarithm;
  return defineContinuousFamily(
    {
      support: [0, TWO_PI],
      // 1 + c^2 - 2 c cos(x) = (1 - c)^2 + 4 c sin^2(x / 2) has no cancellation.
      logpdf: (x) =>
        Math.log(((1 - c) * (1 + c)) / TWO_PI) -
        Math.log((1 - c) ** 2 + 4 * c * Math.sin(x / 2) ** 2),
      cdf: (x) => (x <= Math.PI ? half(x) : 1 - half(TWO_PI - x)),
      sf: (x) => (x >= Math.PI ? half(TWO_PI - x) : 1 - half(x)),
      quantile: (p) => (p <= 0.5 ? point(p) : TWO_PI - point(1 - p)),
      isf: (q) => (q <= 0.5 ? TWO_PI - point(q) : point(1 - q)),
      mean: Math.PI,
      variance,
      skewness: 0,
      mode: 0,
      entropy: () => Math.log(TWO_PI * (1 - c) * (1 + c)),
    },
    loc
  );
}

/** Dilogarithm `sum x^k / k^2` for `0 < x < 1`. */
function dilog(x: f64): f64 {
  if (x > 0.5) return Math.PI ** 2 / 6 - Math.log(x) * Math.log1p(-x) - dilog(1 - x);
  let sum = 0;
  for (let k = 60; k >= 1; k--) sum += x ** k / (k * k);
  return sum;
}

/** Largest number of summands of {@link uniformSumDist}; one value costs `n^2` operations. */
const MAX_UNIFORM_SUMMANDS = 4096;

/**
 * Distribution of the sum of `n` independent uniform variables on `[min, max]` (Irwin-Hall).
 *
 * Wolfram: `UniformSumDistribution[n, {min, max}]`; SciPy: `irwinhall(n)`. The values come from
 * the B-spline recursion, whose terms are all positive, not from the alternating sum that loses
 * its digits for `n` above 20.
 *
 * @param n - Number of summands, an integer from 1 to 4096
 * @param min - Lower end of each summand (default 0)
 * @param max - Upper end of each summand (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * uniformSumDist(2).pdf(1); // 1
 * ```
 */
export function uniformSumDist(n: number, min: number = 0, max: number = 1): Distribution {
  const fn = 'uniformSumDist';
  _noIgnoredOptions(fn, arguments, 3);
  n = _numberArg(fn, 'n', n);
  min = _numberArg(fn, 'min', min);
  max = _numberArg(fn, 'max', max);
  if (!Number.isInteger(n) || n < 1 || n > MAX_UNIFORM_SUMMANDS) {
    throw new RangeError(`${fn}: n must be an integer from 1 to ${MAX_UNIFORM_SUMMANDS}`);
  }
  requireFinite(fn, 'min', min);
  requireFinite(fn, 'max', max);
  if (!(min < max)) throw new RangeError(`${fn}: min must be below max`);
  /**
   * `f_n(x)` (or `F_n(x)` with `cumulative`) for `x <= n / 2`. Row `m` holds the values at
   * `x - i`; `f_m(t) = (t f_{m-1}(t) + (m - t) f_{m-1}(t - 1)) / (m - 1)`, and the distribution
   * function has the same recursion with the divisor `m`.
   */
  const spline = (x: f64, cumulative: boolean): f64 => {
    const cells = Math.floor(x) + 1;
    const row = new Float64Array(cells + 1);
    for (let i = 0; i < cells; i++) {
      const t = x - i;
      row[i] = cumulative ? Math.min(1, t) : t < 1 ? 1 : 0;
    }
    for (let m = 2; m <= n; m++) {
      const divisor = cumulative ? m : m - 1;
      for (let i = 0; i < cells; i++) {
        const t = x - i;
        const shifted = row[i + 1];
        row[i] = t >= m ? (cumulative ? 1 : 0) : (t * row[i] + (m - t) * shifted) / divisor;
      }
    }
    return row[0];
  };
  const density = (x: f64): f64 => (n === 1 ? 1 : spline(Math.min(x, n - x), false));
  const lower = (x: f64): f64 => spline(x, true);
  return defineContinuousFamily(
    {
      support: [0, n],
      logpdf: (x) => Math.log(density(x)),
      pdf: density,
      cdf: (x) => (x <= n / 2 ? lower(x) : 1 - lower(n - x)),
      sf: (x) => (x >= n / 2 ? lower(n - x) : 1 - lower(x)),
      mean: n / 2,
      variance: n / 12,
      skewness: 0,
      kurtosis: -6 / (5 * n),
      mode: n / 2,
      draw: (rng) => {
        let sum = 0;
        for (let i = 0; i < n; i++) sum += openUniform(rng);
        return sum;
      },
    },
    n * min,
    max - min
  );
}
