import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions } from '../arguments.js';
import { withLocScale } from '../family-core/distribution-builder.js';
import { quadGK } from '../family-core/quadrature.js';
import { numericMode, openUniform } from '../parametric-families/family-helper.js';
import { tailedFamily } from '../shape-families/family-shell.js';
import { logUnimodalIntegral } from '../shape-families/unimodal-integral.js';
import { gammaSampleRng, normalSampleRng } from '../../probability-laws/gamma-sample.js';
import {
  cutoffFrom,
  finiteArg,
  hurwitzTail,
  LOG_ROOT_TWO_PI,
  logBesselK,
  positiveArg,
} from './law-helpers.js';

/** Mean and central moments of order 2 to 4. */
interface CentralMoments {
  mean: f64;
  second: f64;
  third: f64;
  fourth: f64;
}

/**
 * Moments of `exp(U)` for a log-concave log density `g` of `U`. They come from an integral around
 * the mean, so a narrow law keeps the digits that the ratio of Bessel functions loses.
 */
function lawInLogMoments(g: (u: f64) => f64, peak: f64, step: f64): CentralMoments {
  // The factor exp(4u) of the fourth moment moves the right end out.
  const lo = cutoffFrom(g, peak, -step);
  const hi = cutoffFrom((u) => g(u) + 4 * (u - peak), peak, step);
  const opts = { absTol: 0, relTol: 1e-14, maxSubdivisions: 100 };
  const integral = (f: (u: f64) => f64, cut: f64): f64 =>
    quadGK(f, lo, cut, opts) + quadGK(f, cut, hi, opts);
  const mean = integral((u) => Math.exp(u + g(u)), peak);
  const centre = Math.log(mean);
  const about = (k: number): f64 =>
    integral((u) => (mean * Math.expm1(u - centre)) ** k * Math.exp(g(u)), centre);
  return { mean, second: about(2), third: about(3), fourth: about(4) };
}

/** Log density of `ln Y` for the generalized inverse Gaussian law with the parameters `p`, `b`. */
function gigInLog(p: f64, b: f64): { g: (u: f64) => f64; peak: f64; step: f64 } {
  const logNorm = -Math.LN2 - logBesselK(p, b);
  const peak = Math.asinh(p / b);
  const step = 1 / Math.sqrt(b * Math.cosh(peak));
  return { g: (u) => logNorm + p * u - b * Math.cosh(u), peak, step };
}

/**
 * Sampler of the generalized inverse Gaussian law with the density proportional to
 * `x^(p-1) exp(-b (x + 1/x) / 2)`: the rejection method of Devroye (2014) for the log-concave
 * density of `ln X`, whose cost is bounded for all parameters.
 */
function gigSampler(p: f64, b: f64): (rng: () => number) => f64 {
  const lambda = Math.abs(p);
  const ratio = lambda / b;
  const root = Math.sqrt(1 + ratio * ratio);
  const alpha = b / (root + ratio);
  const psi = (x: f64): f64 => -alpha * (Math.cosh(x) - 1) - lambda * (Math.exp(x) - x - 1);
  const slope = (x: f64): f64 => -alpha * Math.sinh(x) - lambda * Math.expm1(x);
  let t = 1;
  let s = 1;
  const right = -psi(1);
  if (right > 2) t = Math.sqrt(2 / (alpha + lambda));
  else if (right < 0.5) t = Math.log(4 / (alpha + 2 * lambda));
  const left = -psi(-1);
  if (left > 2) s = Math.sqrt(4 / (alpha * Math.cosh(1) + lambda));
  else if (left < 0.5) {
    const wide = Math.log(1 + 1 / alpha + Math.sqrt(1 / (alpha * alpha) + 2 / alpha));
    s = Math.min(1 / lambda, wide);
  }
  const eta = -psi(t);
  const zeta = -slope(t);
  const theta = -psi(-s);
  const xi = slope(-s);
  const pLeft = 1 / xi;
  const pRight = 1 / zeta;
  const flatRight = t - pRight * eta;
  const flatLeft = s - pLeft * theta;
  const q = flatRight + flatLeft;
  const shift = ratio + root;
  return (rng) => {
    for (;;) {
      const u = rng() * (pLeft + q + pRight);
      const v = openUniform(rng);
      let x: f64;
      let hat = 1;
      if (u < q) x = -flatLeft + q * v;
      else if (u < q + pRight) {
        x = flatRight - pRight * Math.log(v);
        hat = Math.exp(-eta - zeta * (x - t));
      } else {
        x = -flatLeft + pLeft * Math.log(v);
        hat = Math.exp(-theta + xi * (x + s));
      }
      if (rng() * hat <= Math.exp(psi(x))) {
        const y = shift * Math.exp(x);
        return p < 0 ? 1 / y : y;
      }
    }
  };
}

/**
 * Create a generalized inverse Gaussian distribution: the density is proportional to
 * `x^(p-1) exp(-b (x + 1/x) / 2)`.
 *
 * SciPy: `geninvgauss(p, b, loc, scale)`.
 *
 * @param p - Power, any real number
 * @param b - Concentration > 0
 * @param loc - Location shift (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * generalizedInverseGaussianDist(-0.5, 2).mean; // about 1 (an inverse Gaussian law)
 * ```
 */
export function generalizedInverseGaussianDist(
  p: number,
  b: number,
  loc: number = 0,
  scale: number = 1
): Distribution {
  const fn = 'generalizedInverseGaussianDist';
  _noIgnoredOptions(fn, arguments, 4);
  p = finiteArg(fn, 'p', p);
  b = positiveArg(fn, 'b', b);
  const { g, peak, step } = gigInLog(p, b);
  const moments = lawInLogMoments(g, peak, step);
  const root = Math.hypot(p - 1, b);
  const mode = p >= 1 ? (p - 1 + root) / b : b / (1 - p + root);
  const logK = logBesselK(p, b);
  return withLocScale(
    tailedFamily({
      support: [0, Infinity],
      logpdf: (x) => g(Math.log(x)) - Math.log(x),
      logcdf: (x) => logUnimodalIntegral(g, -Infinity, Math.log(x), peak, step),
      logsf: (x) => logUnimodalIntegral(g, Math.log(x), Infinity, peak, step),
      solverStart: [Math.exp(peak), Math.exp(peak) * Math.min(1, step)],
      ...shapeOf(moments),
      mode,
      rawMoment: (n) => Math.exp(logBesselK(p + n, b) - logK),
      draw: gigSampler(p, b),
    }),
    finiteArg(fn, 'loc', loc),
    positiveArg(fn, 'scale', scale)
  );
}

/** Skewness and excess kurtosis from central moments. */
function shapeOf(m: CentralMoments): {
  mean: f64;
  variance: f64;
  skewness: f64;
  kurtosis: f64;
} {
  return {
    mean: m.mean,
    variance: m.second,
    skewness: m.third / m.second ** 1.5,
    kurtosis: m.fourth / m.second ** 2 - 3,
  };
}

/** Moments of `W` for the inverse gamma mixing law `W = 1/(2 G)` with the gamma shape `nu`. */
function inverseGammaMoments(nu: f64): CentralMoments {
  const raw = (n: number): f64 =>
    nu > n ? Math.exp(_lgamma(nu - n) - _lgamma(nu)) / 2 ** n : Infinity;
  const [m1, m2, m3, m4] = [raw(1), raw(2), raw(3), raw(4)];
  return {
    mean: m1,
    second: nu > 2 ? m2 - m1 * m1 : Infinity,
    third: nu > 3 ? m3 - 3 * m1 * m2 + 2 * m1 ** 3 : Infinity,
    fourth: nu > 4 ? m4 - 4 * m1 * m3 + 6 * m1 * m1 * m2 - 3 * m1 ** 4 : Infinity,
  };
}

/**
 * Create a generalized hyperbolic distribution: the law of `b W + sqrt(W) Z` for a standard normal
 * `Z` and an independent generalized inverse Gaussian `W`. With `r = sqrt(1 + x^2)` the density is
 * proportional to `r^(p - 1/2) K_(p - 1/2)(a r) exp(b x)`.
 *
 * SciPy: `genhyperbolic(p, a, b, loc, scale)`. `p = 1` is the hyperbolic law and `p = -1/2` the
 * normal-inverse Gaussian law. For `p < 0` the boundary `|b| = a` is allowed; one tail is then a
 * power law, and the moments of a high order do not exist.
 *
 * @param p - Order, any real number
 * @param a - Tail decay > 0
 * @param b - Skewness, `|b| < a` (`|b| <= a` for `p < 0`)
 * @param loc - Location (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * generalizedHyperbolicDist(1, 2, 0).cdf(0); // about 0.5
 * ```
 */
export function generalizedHyperbolicDist(
  p: number,
  a: number,
  b: number,
  loc: number = 0,
  scale: number = 1
): Distribution {
  const fn = 'generalizedHyperbolicDist';
  _noIgnoredOptions(fn, arguments, 5);
  p = finiteArg(fn, 'p', p);
  a = positiveArg(fn, 'a', a);
  b = finiteArg(fn, 'b', b);
  const gamma = Math.sqrt((a - b) * (a + b));
  if (!(Math.abs(b) < a || (p < 0 && Math.abs(b) === a))) {
    throw new RangeError(`${fn}: require |b| < a, or |b| <= a for p < 0`);
  }
  // log(gamma^p / K_p(gamma)); its limit at gamma = 0 for p < 0 is 2^(1+p) / Gamma(-p).
  const logMix =
    gamma > 0 ? p * Math.log(gamma) - logBesselK(p, gamma) : (1 + p) * Math.LN2 - _lgamma(-p);
  const logNorm = logMix - LOG_ROOT_TWO_PI - (p - 0.5) * Math.log(a);
  const logpdf = (x: f64): f64 => {
    const r = Math.hypot(1, x);
    return logNorm + b * x + (p - 0.5) * Math.log(r) + logBesselK(p - 0.5, a * r);
  };
  // W = Y / gamma for a generalized inverse Gaussian Y.
  let mix: CentralMoments;
  let drawMix: (rng: () => number) => f64;
  if (gamma > 0) {
    const { g, peak, step } = gigInLog(p, gamma);
    const y = lawInLogMoments(g, peak, step);
    mix = {
      mean: y.mean / gamma,
      second: y.second / gamma ** 2,
      third: y.third / gamma ** 3,
      fourth: y.fourth / gamma ** 4,
    };
    const drawY = gigSampler(p, gamma);
    drawMix = (rng) => drawY(rng) / gamma;
  } else {
    mix = inverseGammaMoments(-p);
    drawMix = (rng) => 0.5 / gammaSampleRng(-p, rng);
  }
  const variance = mix.mean + b * b * mix.second;
  const secondRaw = mix.second + mix.mean ** 2;
  const third = b ** 3 * mix.third + 3 * b * mix.second;
  const fourth =
    b ** 4 * mix.fourth + 6 * b * b * (mix.third + mix.mean * mix.second) + 3 * secondRaw;

  // The tails are integrated in u = asinh x, where a power-law tail decays exponentially.
  const inLog = (u: f64): f64 => logpdf(Math.sinh(u)) + Math.log(Math.cosh(u));
  const mean = b * mix.mean;
  const spread = Number.isFinite(variance)
    ? Math.asinh(Math.abs(mean) + 6 * Math.sqrt(variance))
    : 20;
  const side = Math.sign(b);
  const modeU =
    side === 0 ? 0 : side * numericMode((u) => logpdf(side * Math.sinh(u)), 0, spread, 512);
  const peakU = numericMode(inLog, -spread, spread, 256);
  const width = 1 / Math.max(1, Math.sqrt(a));
  const start = Math.sinh(peakU);
  return withLocScale(
    tailedFamily({
      support: [-Infinity, Infinity],
      logpdf,
      logcdf: (x) => logUnimodalIntegral(inLog, -Infinity, Math.asinh(x), peakU, width),
      logsf: (x) => logUnimodalIntegral(inLog, Math.asinh(x), Infinity, peakU, width),
      solverStart: [start, Number.isFinite(variance) ? Math.sqrt(variance) : 1 + Math.abs(start)],
      mean,
      variance,
      skewness: Number.isFinite(third) ? third / variance ** 1.5 : NaN,
      kurtosis: Number.isFinite(fourth) ? fourth / variance ** 2 - 3 : NaN,
      mode: Math.sinh(modeU),
      draw: (rng) => {
        const w = drawMix(rng);
        return b * w + Math.sqrt(w) * normalSampleRng(rng);
      },
    }),
    finiteArg(fn, 'loc', loc),
    positiveArg(fn, 'scale', scale)
  );
}

/**
 * Create a hyperbolic distribution: the log density is the hyperbola
 * `-alpha sqrt(delta^2 + (x - mu)^2) + beta (x - mu)` up to a constant.
 *
 * Wolfram: `HyperbolicDistribution[alpha, beta, delta, mu]`, and
 * `HyperbolicDistribution[lambda, alpha, beta, delta, mu]` for the generalized law, whose order is
 * the last argument here. The SciPy form is {@link generalizedHyperbolicDist} with
 * `(lambda, alpha delta, beta delta, mu, delta)`.
 *
 * @param alpha - Tail decay > 0
 * @param beta - Asymmetry, `|beta| < alpha`
 * @param delta - Scale > 0
 * @param mu - Location (default 0)
 * @param lambda - Order (default 1, the hyperbolic law)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * hyperbolicDist(2, 0, 1).cdf(0); // about 0.5
 * ```
 */
export function hyperbolicDist(
  alpha: number,
  beta: number,
  delta: number,
  mu: number = 0,
  lambda: number = 1
): Distribution {
  const fn = 'hyperbolicDist';
  _noIgnoredOptions(fn, arguments, 5);
  alpha = positiveArg(fn, 'alpha', alpha);
  beta = finiteArg(fn, 'beta', beta);
  delta = positiveArg(fn, 'delta', delta);
  lambda = finiteArg(fn, 'lambda', lambda);
  if (!(Math.abs(beta) < alpha)) throw new RangeError(`${fn}: |beta| must be below alpha`);
  return generalizedHyperbolicDist(
    lambda,
    alpha * delta,
    beta * delta,
    finiteArg(fn, 'mu', mu),
    delta
  );
}

/** One draw of `K` with `P(K = k)` proportional to `k^(-n)`, `n > 1` (Devroye's rejection method). */
function zetaSample(n: f64, rng: () => number): number {
  const c = 2 ** (n - 1);
  for (;;) {
    const x = Math.floor(openUniform(rng) ** (-1 / (n - 1)));
    const t = (1 + 1 / x) ** (n - 1);
    if (!Number.isFinite(x)) continue;
    if ((rng() * x * (t - 1)) / (c - 1) <= t / c) return x;
  }
}

/**
 * Create a Davis distribution: the law of `mu + b / Y`, where `Y` has the Planck density
 * proportional to `y^(n-1) / (exp(y) - 1)`.
 *
 * Wolfram: `DavisDistribution[b, n, mu]`. The moment of order `r` exists for `n > r + 1`.
 *
 * @param b - Scale > 0
 * @param n - Shape > 1
 * @param mu - Location, the lower end of the support (default 0)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * davisDist(1, 4).mean; // 0.3702088451...
 * ```
 */
export function davisDist(b: number, n: number, mu: number = 0): Distribution {
  const fn = 'davisDist';
  _noIgnoredOptions(fn, arguments, 3);
  b = positiveArg(fn, 'b', b);
  n = finiteArg(fn, 'n', n);
  if (!(n > 1)) throw new RangeError(`${fn}: n must be above 1`);
  const logPlanck = (order: f64): f64 => _lgamma(order) + Math.log(hurwitzTail(order, 1));
  const logNorm = -logPlanck(n);
  /** `log(exp(y) - 1)`. */
  const logBose = (y: f64): f64 =>
    y > 1 ? y + Math.log1p(-Math.exp(-y)) : Math.log(Math.expm1(y));
  /** Log density of `ln Y`; it is log-concave. */
  const g = (u: f64): f64 => logNorm + n * u - logBose(Math.exp(u));
  const raw = (r: number): f64 => (n - r > 1 ? Math.exp(logPlanck(n - r) + logNorm) : Infinity);
  // Fixed point y = c (1 - exp(-y)): c = n for the peak of ln Y, c = n + 1 for the mode of 1/Y.
  const planckPeak = (c: f64): f64 => {
    let y = c;
    for (let i = 0; i < 10000; i++) {
      const next = -c * Math.expm1(-y);
      if (Math.abs(next - y) < 1e-16 * y) return next;
      y = next;
    }
    return y;
  };
  const peak = Math.log(planckPeak(n));
  const step = 1 / Math.sqrt(n);
  const start = Math.exp(-peak);
  const [m1, m2, m3, m4] = [raw(1), raw(2), raw(3), raw(4)];
  // The central moments cancel when the law is narrow: take them from the integral then.
  let central: CentralMoments = {
    mean: m1,
    second: m2 === Infinity ? Infinity : m2 - m1 * m1,
    third: m3 - 3 * m1 * m2 + 2 * m1 ** 3,
    fourth: m4 - 4 * m1 * m3 + 6 * m1 * m1 * m2 - 3 * m1 ** 4,
  };
  if (n > 5.5) central = lawInLogMoments((u) => g(-u), -peak, step);
  return withLocScale(
    tailedFamily({
      support: [0, Infinity],
      logpdf: (x) => logNorm - (n + 1) * Math.log(x) - logBose(1 / x),
      logcdf: (x) => logUnimodalIntegral(g, -Math.log(x), Infinity, peak, step),
      logsf: (x) => logUnimodalIntegral(g, -Infinity, -Math.log(x), peak, step),
      solverStart: [start, start * step],
      mean: central.mean,
      variance: central.second,
      skewness: n > 4 ? central.third / central.second ** 1.5 : NaN,
      kurtosis: n > 5 ? central.fourth / central.second ** 2 - 3 : NaN,
      mode: 1 / planckPeak(n + 1),
      rawMoment: raw,
      draw: (rng) => zetaSample(n, rng) / gammaSampleRng(n, rng),
    }),
    finiteArg(fn, 'mu', mu),
    b
  );
}
