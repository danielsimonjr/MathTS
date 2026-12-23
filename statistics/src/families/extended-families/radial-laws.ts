import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions } from '../arguments.js';
import { quadGK } from '../family-core/quadrature.js';
import { normalSfStd } from '../family-core/tail-math.js';
import { besselIScaled } from '../shape-families/scaled-bessel.js';
import {
  defineContinuousFamily,
  numericMode,
  type ContinuousFamilySpec,
} from '../parametric-families/family-helper.js';
import { normalSampleRng } from '../../probability-laws/gamma-sample.js';
import { erfcx } from '../../probability-laws/erfinv-erfcx-dawson.js';
import { finiteArg, openIntervalArg, positiveArg } from './law-helpers.js';

const PI = Math.PI;
const SQRT2 = Math.SQRT2;
/** Largest number of angles of the periodic trapezoid rule. */
const MAX_ANGLES = 32768;

/** A binormal vector in its principal axes: independent coordinates. */
interface PrincipalNormal {
  means: readonly [f64, f64];
  stds: readonly [f64, f64];
}

/** Rotate a binormal law to its principal axes. */
function principalAxes(mu1: f64, mu2: f64, s1: f64, s2: f64, rho: f64): PrincipalNormal {
  const cov = rho * s1 * s2;
  const half = ((s1 - s2) * (s1 + s2)) / 2;
  const radius = Math.hypot(half, cov);
  const large = (s1 * s1 + s2 * s2) / 2 + radius;
  const small = (s1 * s1 * s2 * s2 * (1 - rho) * (1 + rho)) / large;
  const angle = radius === 0 ? 0 : 0.5 * Math.atan2(cov, half);
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return {
    means: [c * mu1 + s * mu2, c * mu2 - s * mu1],
    stds: [Math.sqrt(large), Math.sqrt(small)],
  };
}

/**
 * `log` of the integral of `exp(logf(cos, sin)) * weight(cos, sin)` over a full turn. The periodic
 * trapezoid rule converges geometrically; the number of angles doubles until the value settles.
 */
function logOverAngles(
  logf: (c: f64, s: f64) => f64,
  weight: (c: f64, s: f64) => f64,
  start: number
): f64 {
  let top = -Infinity;
  let sum = 0;
  const add = (n: number, offset: f64): void => {
    for (let i = 0; i < n; i++) {
      const angle = (2 * PI * (i + offset)) / n;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const l = logf(c, s);
      if (l > top) {
        sum = top === -Infinity ? 0 : sum * Math.exp(top - l);
        top = l;
      }
      if (l > -Infinity) sum += Math.exp(l - top) * weight(c, s);
    }
  };
  let n = start;
  add(n, 0);
  let value = top + Math.log((sum * 2 * PI) / n);
  while (n < MAX_ANGLES) {
    add(n, 0.5);
    n *= 2;
    const next = top + Math.log((sum * 2 * PI) / n);
    if (Math.abs(next - value) < 1e-14 * Math.max(1, Math.abs(next)) || next === -Infinity) {
      return next;
    }
    value = next;
  }
  return value;
}

/** Law of the length of a vector of two independent normal coordinates. */
function radialSpec(axes: PrincipalNormal): ContinuousFamilySpec {
  const [m1, m2] = axes.means;
  const [s1, s2] = axes.stds;
  const logArea = Math.log(2 * PI * s1 * s2);
  const squared = (r: f64) => {
    return (c: f64, s: f64): f64 => -0.5 * (((r * c - m1) / s1) ** 2 + ((r * s - m2) / s2) ** 2);
  };
  const logpdf = (r: f64): f64 =>
    r === 0 ? -Infinity : Math.log(r) - logArea + logOverAngles(squared(r), () => 1, 32);
  // Along one direction the exponent is A r^2 - 2 B r + C, and the integral of r exp(-Q/2) from r
  // on is exp(-Q(r)/2) (1 + B/sqrt(A) M(t)) / A with t = sqrt(A) r - B/sqrt(A), M the Mills ratio.
  const upper = (r: f64): f64 => {
    const exponent = (c: f64, s: f64): f64 => {
      const b = (m1 * c) / (s1 * s1) + (m2 * s) / (s2 * s2);
      const a = (c / s1) ** 2 + (s / s2) ** 2;
      // From the point of the ray where the integrand is largest.
      return squared(Math.max(r, b / a))(c, s);
    };
    const weight = (c: f64, s: f64): f64 => {
      const b = (m1 * c) / (s1 * s1) + (m2 * s) / (s2 * s2);
      const a = (c / s1) ** 2 + (s / s2) ** 2;
      const beta = b / Math.sqrt(a);
      const t = Math.sqrt(a) * r - beta;
      if (t >= 0) return (1 + beta * Math.sqrt(PI / 2) * erfcx(t / SQRT2)) / a;
      return (Math.exp(-0.5 * t * t) + beta * Math.sqrt(2 * PI) * normalSfStd(t)) / a;
    };
    return Math.min(0, logOverAngles(exponent, weight, 64) - logArea);
  };
  const square = m1 * m1 + m2 * m2 + s1 * s1 + s2 * s2;
  const far = Math.hypot(m1, m2);
  const lo = Math.max(0, far - 14 * s1);
  const hi = far + 14 * s1;
  const opts = { absTol: 0, relTol: 1e-14, maxSubdivisions: 200 };
  const lower = (r: f64): f64 => {
    const pdf = (x: f64): f64 => Math.exp(logpdf(x));
    // The mass is near the cut-off `lo` or, below it, near r.
    const cut = Math.min(lo, r / 2);
    const upperPart = quadGK(pdf, cut, r, opts);
    if (cut === 0) return upperPart;
    return upperPart + quadGK(pdf, 0, cut, { ...opts, absTol: 1e-16 * upperPart });
  };
  const sf = (r: f64): f64 => Math.exp(upper(r));
  const cdf = (r: f64): f64 => {
    const q = sf(r);
    return q < 0.5 ? 1 - q : lower(r);
  };
  const expect = (g: (r: f64) => f64, cut: f64): f64 => {
    const f = (r: f64): f64 => g(r) * Math.exp(logpdf(r));
    return quadGK(f, lo, cut, opts) + quadGK(f, cut, hi, opts);
  };
  const mean = expect((r) => r, Math.sqrt(square));
  const variance = expect((r) => (r - mean) ** 2, mean);
  const std = Math.sqrt(variance);
  return {
    support: [0, Infinity],
    logpdf,
    cdf,
    sf,
    logsf: upper,
    bracket: [Math.max(0, mean - std), mean + std],
    mean,
    variance,
    skewness: expect((r) => ((r - mean) / std) ** 3, mean),
    kurtosis: expect((r) => ((r - mean) / std) ** 4, mean) - 3,
    mode: numericMode(logpdf, lo, Math.min(hi, far + 4 * s1), 64),
    draw: (rng) => Math.hypot(m1 + s1 * normalSampleRng(rng), m2 + s2 * normalSampleRng(rng)),
  };
}

/**
 * Create a Beckmann distribution: the law of the length `sqrt(X^2 + Y^2)` of a binormal vector.
 * The Rayleigh, Rice and Hoyt laws are special cases.
 *
 * Wolfram: `BeckmannDistribution[mu1, mu2, sigma1, sigma2, rho]`.
 *
 * @param mu1 - Mean of the first coordinate
 * @param mu2 - Mean of the second coordinate
 * @param sigma1 - Standard deviation > 0 of the first coordinate
 * @param sigma2 - Standard deviation > 0 of the second coordinate
 * @param rho - Correlation in `(-1, 1)` (default 0)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * beckmannDist(0, 0, 1, 1).cdf(1); // 0.3934693402... (the Rayleigh law)
 * ```
 */
export function beckmannDist(
  mu1: number,
  mu2: number,
  sigma1: number,
  sigma2: number,
  rho: number = 0
): Distribution {
  const fn = 'beckmannDist';
  _noIgnoredOptions(fn, arguments, 5);
  const axes = principalAxes(
    finiteArg(fn, 'mu1', mu1),
    finiteArg(fn, 'mu2', mu2),
    positiveArg(fn, 'sigma1', sigma1),
    positiveArg(fn, 'sigma2', sigma2),
    openIntervalArg(fn, 'rho', rho, -1, 1)
  );
  return defineContinuousFamily(radialSpec(axes));
}

/**
 * Create a Hoyt distribution (Nakagami-q): the length of a zero-mean binormal vector whose
 * coordinates are independent with standard deviations in the ratio `q`, and whose mean square is
 * `omega`.
 *
 * Wolfram: `HoytDistribution[q, omega]`.
 *
 * @param q - Shape in `(0, 1]`; `q = 1` is a Rayleigh law
 * @param omega - Mean of the square, > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * hoytDist(1, 2).cdf(1); // 0.3934693402873666 (the Rayleigh law)
 * ```
 */
export function hoytDist(q: number, omega: number = 1): Distribution {
  const fn = 'hoytDist';
  _noIgnoredOptions(fn, arguments, 2);
  q = openIntervalArg(fn, 'q', q, 0, Infinity);
  if (q > 1) throw new RangeError(`${fn}: q must be in (0, 1]`);
  omega = positiveArg(fn, 'omega', omega);
  const s1 = 1 / Math.sqrt(1 + q * q);
  const spec = radialSpec({ means: [0, 0], stds: [s1, q * s1] });
  // The angular integral is a Bessel function here.
  const rate = (1 + q * q) ** 2 / (4 * q * q);
  const lift = ((1 - q * q) * (1 + q * q)) / (4 * q * q);
  return defineContinuousFamily(
    {
      ...spec,
      logpdf: (r) =>
        Math.log(((1 + q * q) * r) / q) -
        (rate - lift) * r * r +
        Math.log(besselIScaled(0, lift * r * r)),
    },
    0,
    Math.sqrt(omega)
  );
}
