import { Complex } from '@danielsimonjr/mathts-core';
import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { log1mexp, logSumExp2 } from '../family-core/tail-math.js';
import { normalDist } from '../normal.js';
import { tailedFamily } from './family-shell.js';
import { openUniform } from '../parametric-families/family-helper.js';
import { logUnimodalIntegral } from './unimodal-integral.js';
import { stableCenter } from './stable-center.js';

const HALF_PI = Math.PI / 2;
/** Within this distance of `alpha = 1` the `alpha = 1` formulas are used. */
const ALPHA_ONE_BAND = 1e-8;

/** `stableDist` parameterization: Nolan's `S0` (continuous in alpha) or the classical `S1`. */
export type StableParameterization = 'S0' | 'S1';

/** What is integrated over the angle: the density, `exp(-g)` or `1 - exp(-g)`. */
type StablePart = 'pdf' | 'decay' | 'growth';

/** The geometry of the Zolotarev integral for one `(alpha, beta)`, right of the point `zeta`. */
interface StableSide {
  /** Length of the angle interval `(-theta0, pi / 2)`. */
  length: f64;
  /** `pi / 2 - theta0`, so that `epsilon + length = pi`. */
  epsilon: f64;
  /** `ln g` at angle distance `t` from the left end. */
  logGLeft: (t: f64, shift: f64) => f64;
  /** `ln g` at angle distance `phi` from the right end. */
  logGRight: (phi: f64, shift: f64) => f64;
  /** True when `g` grows with the angle. */
  growing: boolean;
}

/** `tan(pi alpha / 2)`, with full relative precision next to `alpha = 1`. */
function tanHalfPi(alpha: f64): f64 {
  return alpha < 0.5 ? Math.tan(HALF_PI * alpha) : -1 / Math.tan(HALF_PI * (alpha - 1));
}

/** Angle geometry for `alpha != 1` (Nolan 1997, Theorem 1). */
function sideForAlpha(alpha: f64, beta: f64): StableSide {
  const bt = beta * tanHalfPi(alpha);
  // A = alpha theta0 = atan(beta tan(pi alpha / 2)), split as +-(pi / 2 - d) when it is steep.
  const steep = Math.abs(bt) > 1;
  const d = steep ? Math.atan(1 / Math.abs(bt)) : 0;
  const sgn = Math.sign(bt);
  const angle = steep ? sgn * (HALF_PI - d) : Math.atan(bt);
  const q = (1 - alpha) * HALF_PI;
  let epsilon = steep && sgn > 0 ? (d - q) / alpha : (alpha * HALF_PI - angle) / alpha;
  let eta = steep && sgn > 0 ? q + d : Math.PI - angle - alpha * HALF_PI;
  if (alpha < 1 && beta === 1) epsilon = 0;
  if (alpha < 1 && beta === -1) epsilon = Math.PI;
  if (alpha > 1 && beta === -1) eta = 0;
  const logCosA = steep ? Math.log(Math.sin(d)) : Math.log(Math.cos(angle));
  const k = 1 / (alpha - 1);
  const logG = (cosTheta: f64, sinAlphaT: f64, cosTerm: f64, logShift: f64): f64 => {
    const base = alpha * (logShift + Math.log(cosTheta / sinAlphaT)) + logCosA;
    return k * base + Math.log(cosTerm / cosTheta);
  };
  return {
    epsilon,
    length: Math.PI - epsilon,
    growing: alpha < 1,
    logGLeft: (t, s) =>
      logG(Math.sin(epsilon + t), Math.sin(alpha * t), Math.sin(epsilon + (1 - alpha) * t), s),
    logGRight: (p, s) =>
      logG(Math.sin(p), Math.sin(eta + alpha * p), Math.sin(eta + (alpha - 1) * p), s),
  };
}

/** Angle geometry for `alpha = 1`, `beta > 0`; the shift argument is `x` itself. */
function sideForOne(beta: f64): StableSide {
  const log2OverPi = Math.log(2 / Math.PI);
  const logG = (lin: f64, cosTheta: f64, tanTheta: f64, x: f64): f64 =>
    (-HALF_PI * x + lin * tanTheta) / beta + log2OverPi + Math.log(lin / cosTheta);
  return {
    epsilon: 0,
    length: Math.PI,
    growing: true,
    logGLeft: (t, x) => logG(HALF_PI * (1 - beta) + beta * t, Math.sin(t), -1 / Math.tan(t), x),
    logGRight: (p, x) => logG(HALF_PI * (1 + beta) - beta * p, Math.sin(p), 1 / Math.tan(p), x),
  };
}

/**
 * Log of the angle integral of one part. Each half of the interval is integrated in the log of
 * the distance from its end, because in the tails the mass sits at a distance near `x^-alpha`.
 */
function logAngleIntegral(side: StableSide, part: StablePart, shift: f64, steepness: f64): f64 {
  const top = Math.log(side.length / 2);
  const half = (logG: (d: f64, s: f64) => f64, growing: boolean): f64 => {
    const logf = (w: f64): f64 => {
      const dist = Math.exp(w);
      if (dist === 0) return -Infinity;
      const lg = logG(dist, shift);
      if (Number.isNaN(lg)) return -Infinity;
      if (part === 'growth') return w + (lg > 700 ? 0 : lg < -37 ? lg : log1mexp(Math.exp(lg)));
      const g = lg > 700 ? Infinity : Math.exp(lg);
      if (g === Infinity) return -Infinity;
      return w - g + (part === 'pdf' ? lg : 0);
    };
    // Start where g = 1, which is where all three integrands change.
    let lo = -700;
    let hi = top;
    for (let i = 0; i < 60; i++) {
      const mid = 0.5 * (lo + hi);
      if (logG(Math.exp(mid), shift) > 0 === growing) hi = mid;
      else lo = mid;
    }
    let start = 0.5 * (lo + hi);
    // Move into the region where the integrand is not zero.
    const towardSmallG = growing ? -1 : 1;
    for (let h = steepness; logf(start) === -Infinity && start > -700 && start < top; h *= 2) {
      start = Math.min(top, start + towardSmallG * h);
    }
    return logUnimodalIntegral(logf, -Infinity, top, start, steepness);
  };
  return logSumExp2(half(side.logGLeft, side.growing), half(side.logGRight, !side.growing));
}

/** The three log functions of the standard law in the `S0` parameterization. */
function standardStable(alpha: f64, beta: f64) {
  const isOne = Math.abs(alpha - 1) < ALPHA_ONE_BAND;
  const zeta = isOne ? 0 : -beta * tanHalfPi(alpha);
  const steepness = Math.min(0.5, isOne ? Math.abs(beta) : 2 * Math.abs(alpha - 1));
  const sides = isOne
    ? null
    : { right: sideForAlpha(alpha, beta), left: sideForAlpha(alpha, -beta) };
  const one = isOne ? sideForOne(Math.abs(beta)) : null;
  const logPi = Math.log(Math.PI);

  return (part: 'pdf' | 'cdf' | 'sf', x: f64): f64 => {
    if (one) {
      const flip = beta < 0;
      const y = flip ? -x : x;
      if (part === 'pdf') {
        return logAngleIntegral(one, 'pdf', y, steepness) - Math.log(2 * Math.abs(beta));
      }
      const lower = (part === 'cdf') !== flip;
      return logAngleIntegral(one, lower ? 'decay' : 'growth', y, steepness) - logPi;
    }
    const { right, left } = sides!;
    const flip = x < zeta;
    const side = flip ? left : right;
    const distance = Math.abs(x - zeta);
    if (distance === 0) {
      if (part === 'cdf') return Math.log(right.epsilon / Math.PI);
      if (part === 'sf') return Math.log(right.length / Math.PI);
      const cosTheta0 = Math.sin(right.epsilon);
      const spread = Math.log1p(zeta * zeta) / (2 * alpha);
      return _lgamma(1 + 1 / alpha) + Math.log(cosTheta0) - logPi - spread;
    }
    if (side.length === 0) return part === 'pdf' || (part === 'sf') !== flip ? -Infinity : 0;
    const shift = Math.log(distance);
    if (part === 'pdf') {
      const scale = Math.log(alpha / (Math.PI * Math.abs(alpha - 1))) - shift;
      return logAngleIntegral(side, 'pdf', shift, steepness) + scale;
    }
    // Far side: (1/pi) int B. Near side: (epsilon + int A) / pi with A + B = 1.
    const far = (part === 'sf') !== flip;
    const kind: StablePart = far === alpha < 1 ? 'growth' : 'decay';
    const integral = logAngleIntegral(side, kind, shift, steepness);
    return (far ? integral : logSumExp2(integral, Math.log(side.epsilon))) - logPi;
  };
}

/** Mode of the standard `S0` law, which lies within a few units of 0 on the side of `-beta`. */
function stableMode(logpdf: (x: f64) => f64, beta: f64): f64 {
  if (beta === 0) return 0;
  const sign = beta > 0 ? -1 : 1;
  const g = (Math.sqrt(5) - 1) / 2;
  let a = 0;
  let b = 2;
  let c = b - g * (b - a);
  let d = a + g * (b - a);
  let fc = logpdf(sign * c);
  let fd = logpdf(sign * d);
  for (let i = 0; i < 45; i++) {
    if (fc >= fd) {
      b = d;
      d = c;
      fd = fc;
      c = b - g * (b - a);
      fc = logpdf(sign * c);
    } else {
      a = c;
      c = d;
      fc = fd;
      d = a + g * (b - a);
      fd = logpdf(sign * d);
    }
  }
  return sign * 0.5 * (a + b);
}

/** One standard `S0` draw by the method of Chambers, Mallows and Stuck (1976). */
function drawStable(alpha: f64, beta: f64, rng: () => number): f64 {
  const v = Math.PI * (openUniform(rng) - 0.5);
  const w = -Math.log(openUniform(rng));
  if (Math.abs(alpha - 1) < ALPHA_ONE_BAND) {
    const lin = HALF_PI + beta * v;
    return (lin * Math.tan(v) - beta * Math.log((HALF_PI * w * Math.cos(v)) / lin)) / HALF_PI;
  }
  const bt = beta * tanHalfPi(alpha);
  const a = Math.atan(bt);
  const x =
    (Math.sin(a + alpha * v) / Math.pow(Math.cos(a) * Math.cos(v), 1 / alpha)) *
    Math.pow(Math.cos(a + (alpha - 1) * v) / w, (1 - alpha) / alpha);
  return x - bt;
}

/**
 * Stable (alpha-stable, Levy stable) distribution, from the integral representation of
 * Nolan (1997).
 *
 * MATLAB: `makedist('Stable', alpha, beta, gam, delta)` uses `S0`, the default here. Wolfram:
 * `StableDistribution[0, alpha, beta, delta, gamma]` is `S0` and type 1 is `S1`. SciPy
 * `levy_stable` uses `S1` by default. The two differ by a shift:
 * `delta0 = delta1 + beta gamma tan(pi alpha / 2)`, or `delta1 + beta (2 / pi) gamma ln(gamma)`
 * for `alpha = 1`.
 *
 * Special cases: `alpha = 2` is `N(delta, 2 gamma^2)`, `alpha = 1, beta = 0` is Cauchy, and
 * `alpha = 1/2, beta = 1` is Levy. The mean exists only for `alpha > 1` and the variance is
 * infinite for `alpha < 2`. Density and tails are accurate to about 1e-12 relative away from
 * `alpha = 1`; the rounding error grows like `1e-16 / |alpha - 1|`, and closer than 1e-8 the
 * `alpha = 1` law is used, so the largest error, next to `alpha = 1`, is about 1e-7.
 *
 * @param alpha - Stability index in `(0, 2]`
 * @param beta - Skewness in `[-1, 1]`
 * @param gamma - Scale (positive), default 1
 * @param delta - Location, default 0
 * @param parameterization - `'S0'` (default) or `'S1'`
 * @returns Distribution object
 *
 * @example
 * stableDist(1.5, 0.5).cdf(0) // 0.46218...
 */
export function stableDist(
  alpha: f64,
  beta: f64,
  gamma: f64 = 1,
  delta: f64 = 0,
  parameterization: StableParameterization = 'S0'
): Distribution {
  _noIgnoredOptions('stableDist', arguments, 5);
  alpha = _numberArg('stableDist', 'alpha', alpha);
  beta = _numberArg('stableDist', 'beta', beta);
  gamma = _numberArg('stableDist', 'gamma', gamma);
  delta = _numberArg('stableDist', 'delta', delta);
  if (!(alpha > 0 && alpha <= 2))
    throw prefixedDomainError('stableDist', 'alpha must be in (0, 2]');
  if (!(beta >= -1 && beta <= 1))
    throw prefixedDomainError('stableDist', 'beta must be in [-1, 1]');
  if (!(gamma > 0) || gamma === Infinity) {
    throw prefixedDomainError('stableDist', 'gamma must be a finite positive number');
  }
  if (!Number.isFinite(delta)) throw prefixedDomainError('stableDist', 'delta must be finite');
  if (parameterization !== 'S0' && parameterization !== 'S1') {
    throw new RangeError(
      `stableDist: parameterization must be 'S0' or 'S1', got ${String(parameterization)}`
    );
  }
  if (alpha === 2) return normalDist(delta, Math.SQRT2 * gamma);

  const isOne = Math.abs(alpha - 1) < ALPHA_ONE_BAND;
  const bt = isOne ? 0 : beta * tanHalfPi(alpha);
  if (parameterization === 'S1') {
    delta += isOne ? (beta * gamma * Math.log(gamma)) / HALF_PI : gamma * bt;
  }
  const evaluate = isOne && beta === 0 ? cauchyParts : standardStable(alpha, beta);
  const support: [f64, f64] = [-Infinity, Infinity];
  if (alpha < 1 && !isOne && beta === 1) support[0] = -bt;
  if (alpha < 1 && !isOne && beta === -1) support[1] = -bt;
  const center = alpha >= 1.2 ? stableCenter(alpha, bt) : undefined;
  const logpdf = (x: f64): f64 => center?.(x) ?? evaluate('pdf', x);
  const oneSided = Math.abs(beta) === 1;
  const bounded = (x: f64): f64 => (x <= support[0] || x >= support[1] ? -Infinity : logpdf(x));
  return tailedFamily({
    support,
    logpdf,
    logcdf: (x) => evaluate('cdf', x),
    logsf: (x) => evaluate('sf', x),
    solverStart: [0, 1],
    mean: alpha > 1 && !isOne ? -bt : oneSided ? Math.sign(beta) * Infinity : NaN,
    variance: alpha > 1 || oneSided ? Infinity : NaN,
    skewness: NaN,
    kurtosis: NaN,
    mode: stableMode(bounded, beta),
    rawMoment: (n) => (n % 2 === 0 ? Infinity : NaN),
    characteristicFunction: (t) => {
      const u = Math.abs(t);
      if (u === 0) return new Complex(1, 0);
      const decay = Math.pow(u, alpha);
      const im = isOne
        ? (beta * Math.log(u)) / HALF_PI
        : bt * Math.expm1((1 - alpha) * Math.log(u));
      const phase = -Math.sign(t) * decay * im;
      const r = Math.exp(-decay);
      return new Complex(r * Math.cos(phase), r * Math.sin(phase));
    },
    draw: (rng) => drawStable(alpha, beta, rng),
  }).withLocScale(delta, gamma);
}

/** The Cauchy law, `alpha = 1` and `beta = 0`. */
function cauchyParts(part: 'pdf' | 'cdf' | 'sf', x: f64): f64 {
  if (part === 'pdf') return -Math.log(Math.PI) - Math.log1p(x * x);
  return Math.log(Math.atan2(1, part === 'cdf' ? -x : x) / Math.PI);
}
