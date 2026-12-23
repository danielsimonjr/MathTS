import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions } from '../arguments.js';
import { betaDist } from '../beta.js';
import { quadGK } from '../family-core/quadrature.js';
import { defineContinuousFamily, numericMode } from '../parametric-families/family-helper.js';
import { logUnimodalIntegral } from '../shape-families/unimodal-integral.js';
import {
  cutoffFrom,
  drawFromLaw,
  finiteArg,
  logBetaFunction,
  logOnePlusExp,
  openIntervalArg,
  positiveArg,
  powerTerm,
} from './law-helpers.js';

/**
 * Create a Gauss hypergeometric distribution on `[0, 1]`: the density is proportional to
 * `x^(a-1) (1-x)^(b-1) (1 + z x)^(-c)`.
 *
 * SciPy: `gausshyper(a, b, c, z, loc, scale)`.
 *
 * @param a - First shape > 0
 * @param b - Second shape > 0
 * @param c - Exponent, any real number
 * @param z - Coefficient > -1
 * @param loc - Location shift (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * gaussHypergeometricDist(2, 3, 0, 1).mean; // 0.4 (a beta law)
 * ```
 */
export function gaussHypergeometricDist(
  a: number,
  b: number,
  c: number,
  z: number,
  loc: number = 0,
  scale: number = 1
): Distribution {
  const fn = 'gaussHypergeometricDist';
  _noIgnoredOptions(fn, arguments, 6);
  a = positiveArg(fn, 'a', a);
  b = positiveArg(fn, 'b', b);
  c = finiteArg(fn, 'c', c);
  z = openIntervalArg(fn, 'z', z, -1, Infinity);
  // In u = logit x the kernel is unimodal: its slope is a quadratic in x with one root in (0, 1).
  const logRatio = Math.log1p(z);
  const kernel = (u: f64): f64 =>
    -a * logOnePlusExp(-u) -
    b * logOnePlusExp(u) -
    c * (logOnePlusExp(u + logRatio) - logOnePlusExp(u));
  const logistic = (u: f64): f64 =>
    u < 0 ? Math.exp(u) / (1 + Math.exp(u)) : 1 / (1 + Math.exp(-u));
  const rises = (u: f64): boolean => {
    const x = logistic(u);
    const y = logistic(-u);
    return a * y - b * x - (c * z * x * y) / (1 + z * x) > 0;
  };
  let lo = -700;
  let hi = 700;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (rises(mid)) lo = mid;
    else hi = mid;
  }
  const peak = lo;
  const step = 1 / Math.sqrt(Math.max(1, Math.min(a, b)));
  const logTotal = logUnimodalIntegral(kernel, -Infinity, Infinity, peak, step);
  const g = (u: f64): f64 => kernel(u) - logTotal;
  const logit = (x: f64): f64 => Math.log(x) - Math.log1p(-x);
  const logcdf = (x: f64): f64 => logUnimodalIntegral(g, -Infinity, logit(x), peak, step);
  const logsf = (x: f64): f64 => logUnimodalIntegral(g, logit(x), Infinity, peak, step);
  const left = cutoffFrom(g, peak, -step);
  const right = cutoffFrom(g, peak, step);
  const expect = (f: (u: f64) => f64, cut: f64): f64 => {
    const integrand = (u: f64): f64 => f(u) * Math.exp(g(u));
    const opts = { absTol: 0, relTol: 1e-14, maxSubdivisions: 200 };
    return quadGK(integrand, left, cut, opts) + quadGK(integrand, cut, right, opts);
  };
  const mean = expect(logistic, peak);
  // x - mean = (exp(u) - exp(m)) / ((1 + exp(u))(1 + exp(m))) at mean = logistic(m).
  const centre = logit(mean);
  const away = (u: f64): f64 =>
    u > centre
      ? -Math.expm1(centre - u) * (1 - mean) * logistic(u)
      : Math.expm1(u - centre) * mean * logistic(-u);
  const variance = expect((u) => away(u) ** 2, centre);
  const logpdf = (x: f64): f64 =>
    powerTerm(a - 1, Math.log(x)) +
    powerTerm(b - 1, Math.log1p(-x)) -
    c * Math.log1p(z * x) -
    logTotal;
  // Rejection from the beta law accepts with this probability on average.
  const beta = betaDist(a, b);
  const steepest = Math.max(0, -c * logRatio);
  const accepted = Math.exp(logTotal - logBetaFunction(a, b) - steepest);
  const drawByRejection = (rng: () => number): f64 => {
    for (;;) {
      const x = drawFromLaw(beta, rng);
      if (Math.log(rng()) <= -c * Math.log1p(z * x) - steepest) return x;
    }
  };
  return defineContinuousFamily(
    {
      support: [0, 1],
      logpdf,
      cdf: (x) => Math.exp(logcdf(x)),
      sf: (x) => Math.exp(logsf(x)),
      logcdf,
      logsf,
      mean,
      variance,
      skewness: expect((u) => away(u) ** 3, centre) / variance ** 1.5,
      kurtosis: expect((u) => away(u) ** 4, centre) / variance ** 2 - 3,
      mode: a < 1 ? 0 : b < 1 ? 1 : numericMode(logpdf, 0, 1, 1024),
      entropy: () =>
        logTotal -
        expect((u) => {
          const [below, above] = [logOnePlusExp(-u), logOnePlusExp(u)];
          return (1 - a) * below + (1 - b) * above - c * (logOnePlusExp(u + logRatio) - above);
        }, peak),
      rawMoment: (n) => expect((u) => Math.exp(-n * logOnePlusExp(-u)), peak),
      draw: accepted > 0.02 ? drawByRejection : undefined,
    },
    finiteArg(fn, 'loc', loc),
    positiveArg(fn, 'scale', scale)
  );
}
