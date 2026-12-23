import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import {
  defineContinuousFamily,
  requireFinite,
  requirePositive,
} from '../parametric-families/family-helper.js';

/**
 * A law given by its cumulative hazard `H` and cut at a finite upper end: `P(X > x)` before the cut
 * is `exp(-H(x))`. The truncated exponential, Pareto and Weibull laws are of this form.
 */
interface TruncatedHazard {
  support: readonly [f64, f64];
  /** Cumulative hazard, 0 at the lower end. */
  hazardTo: (x: f64) => f64;
  /** `ln H'(x)`. */
  logHazard: (x: f64) => f64;
  /** Inverse of `hazardTo`. */
  invert: (h: f64) => f64;
  mode: f64;
  rawMoment?: (n: number) => f64;
}

function truncatedHazardLaw(spec: TruncatedHazard, loc: f64, scale: f64): Distribution {
  const total = spec.hazardTo(spec.support[1]);
  const mass = -Math.expm1(-total);
  return defineContinuousFamily(
    {
      support: spec.support,
      logpdf: (x) => spec.logHazard(x) - spec.hazardTo(x) - Math.log(mass),
      cdf: (x) => -Math.expm1(-spec.hazardTo(x)) / mass,
      sf: (x) => {
        const h = spec.hazardTo(x);
        return (Math.exp(-h) * -Math.expm1(h - total)) / mass;
      },
      quantile: (p) => spec.invert(-Math.log1p(-p * mass)),
      isf: (q) => spec.invert(-Math.log(q + (1 - q) * Math.exp(-total))),
      mode: spec.mode,
      rawMoment: spec.rawMoment,
    },
    loc,
    scale
  );
}

/**
 * Exponential distribution cut at `b`: the density is proportional to `exp(-x)` on `[0, b]`.
 * SciPy: `truncexpon(b, loc, scale)`.
 *
 * @param b - Upper end > 0, in units of the scale
 * @param loc - Location (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * truncatedExponentialDist(1).cdf(0.5); // (1 - e^-0.5) / (1 - e^-1)
 * ```
 */
export function truncatedExponentialDist(
  b: number,
  loc: number = 0,
  scale: number = 1
): Distribution {
  const fn = 'truncatedExponentialDist';
  _noIgnoredOptions(fn, arguments, 3);
  b = _numberArg(fn, 'b', b);
  loc = _numberArg(fn, 'loc', loc);
  scale = _numberArg(fn, 'scale', scale);
  requirePositive(fn, 'b', b);
  requireFinite(fn, 'loc', loc);
  requirePositive(fn, 'scale', scale);
  return truncatedHazardLaw(
    {
      support: [0, b],
      hazardTo: (x) => x,
      logHazard: () => 0,
      invert: (h) => Math.min(b, h),
      mode: 0,
    },
    loc,
    scale
  );
}

/**
 * Pareto distribution cut at `c`: the density is proportional to `x^(-b-1)` on `[1, c]`.
 * SciPy: `truncpareto(b, c, loc, scale)`.
 *
 * @param b - Shape > 0
 * @param c - Upper end > 1, in units of the scale
 * @param loc - Location (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * truncatedParetoDist(1, 2).cdf(1.5); // (1 - 1/1.5) / (1 - 1/2)
 * ```
 */
export function truncatedParetoDist(
  b: number,
  c: number,
  loc: number = 0,
  scale: number = 1
): Distribution {
  const fn = 'truncatedParetoDist';
  _noIgnoredOptions(fn, arguments, 4);
  b = _numberArg(fn, 'b', b);
  c = _numberArg(fn, 'c', c);
  loc = _numberArg(fn, 'loc', loc);
  scale = _numberArg(fn, 'scale', scale);
  requirePositive(fn, 'b', b);
  requireFinite(fn, 'c', c);
  if (!(c > 1)) throw new RangeError(`${fn}: c must be above 1`);
  requireFinite(fn, 'loc', loc);
  requirePositive(fn, 'scale', scale);
  const logC = Math.log(c);
  const mass = -Math.expm1(-b * logC);
  return truncatedHazardLaw(
    {
      support: [1, c],
      hazardTo: (x) => b * Math.log(x),
      logHazard: (x) => Math.log(b) - Math.log(x),
      invert: (h) => Math.min(c, Math.exp(h / b)),
      mode: 1,
      // integral of x^(n-b-1) over [1, c].
      rawMoment: (n) => ((n === b ? logC : Math.expm1((n - b) * logC) / (n - b)) * b) / mass,
    },
    loc,
    scale
  );
}

/**
 * Weibull (minimum) distribution cut to `[a, b]`: the density is proportional to
 * `x^(c-1) exp(-x^c)`. SciPy: `truncweibull_min(c, a, b, loc, scale)`.
 *
 * @param c - Shape > 0
 * @param a - Lower end >= 0, in units of the scale
 * @param b - Finite upper end > `a`, in units of the scale
 * @param loc - Location (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * truncatedWeibullDist(2, 0.5, 2).support(); // [0.5, 2]
 * ```
 */
export function truncatedWeibullDist(
  c: number,
  a: number,
  b: number,
  loc: number = 0,
  scale: number = 1
): Distribution {
  const fn = 'truncatedWeibullDist';
  _noIgnoredOptions(fn, arguments, 5);
  c = _numberArg(fn, 'c', c);
  a = _numberArg(fn, 'a', a);
  b = _numberArg(fn, 'b', b);
  loc = _numberArg(fn, 'loc', loc);
  scale = _numberArg(fn, 'scale', scale);
  requirePositive(fn, 'c', c);
  requireFinite(fn, 'a', a);
  requireFinite(fn, 'b', b);
  if (!(a >= 0 && a < b)) throw new RangeError(`${fn}: 0 <= a < b must hold`);
  requireFinite(fn, 'loc', loc);
  requirePositive(fn, 'scale', scale);
  const start = Math.pow(a, c);
  const peak = c > 1 ? Math.pow((c - 1) / c, 1 / c) : 0;
  return truncatedHazardLaw(
    {
      support: [a, b],
      // For x near a > 0 the difference of the powers would cancel.
      hazardTo: (x) => (a === 0 ? Math.pow(x, c) : start * Math.expm1(c * Math.log1p((x - a) / a))),
      logHazard: (x) => Math.log(c) + (c === 1 ? 0 : (c - 1) * Math.log(x)),
      invert: (h) => Math.min(b, Math.max(a, Math.pow(h + start, 1 / c))),
      mode: Math.min(b, Math.max(a, peak)),
    },
    loc,
    scale
  );
}
