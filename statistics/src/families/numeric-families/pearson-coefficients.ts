import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { betaDist } from '../beta.js';
import { withLocScale } from '../family-core/distribution-builder.js';
import { logSumExp2 } from '../family-core/tail-math.js';
import { fDist } from '../fisher-f.js';
import { gammaDist } from '../gamma.js';
import { normalDist } from '../normal.js';
import { tDist } from '../student-t.js';
import { reflectedLaw } from '../closed-form-families/reflected-law.js';
import { openUniform } from '../parametric-families/family-helper.js';
import { inverseGammaDist } from '../parametric-families/lifetime-families.js';
import { tailedFamily } from '../shape-families/family-shell.js';
import { logUnimodalIntegral, solveLogTail } from '../shape-families/unimodal-integral.js';

/** `scale * X + loc`, where a negative scale reflects the law. */
const affine = (base: Distribution, loc: f64, scale: f64): Distribution =>
  withLocScale(scale < 0 ? reflectedLaw(base) : base, loc, Math.abs(scale));

/**
 * Type IV: the density is proportional to `(1 + u^2)^(-m) exp(-nu atan u)` for `m > 1/2`. With
 * `s = pi/2 - atan u` and `v = ln s` the upper tail is the integral of
 * `exp((2m - 1) v + (2m - 2) ln(sin(s) / s) + nu s)` below `v`, which decreases exponentially also
 * for a small `m`, where the density has a very long tail. The lower tail has `-nu`.
 */
function typeFour(m: f64, nu: f64): Distribution {
  const mode = -nu / (2 * m);
  const angular = (rate: f64) => {
    return (v: f64): f64 => {
      const s = Math.exp(v);
      return (2 * m - 1) * v + (2 * m - 2) * Math.log(Math.sin(s) / s) + rate * s;
    };
  };
  /** `ln` of the angle from the end of the support to `u`, for the upper or the lower tail. */
  const logAngle = (u: f64, upper: boolean): f64 => Math.log(Math.atan2(1, upper ? u : -u));
  const tail = (upper: boolean) => {
    const f = angular(upper ? nu : -nu);
    return (v: f64): f64 =>
      logUnimodalIntegral(f, -Infinity, v, Math.min(v, logAngle(mode, upper)), 1 / Math.sqrt(m));
  };
  const [below, above] = [tail(false), tail(true)];
  // exp(-nu atan u) = exp(-nu pi/2) exp(nu s) for the upper tail, and with +nu for the lower one.
  const half = (nu * Math.PI) / 2;
  const [low, high] = [below(logAngle(mode, false)) + half, above(logAngle(mode, true)) - half];
  const logTotal = logSumExp2(low, high);
  const logpdf = (u: f64): f64 => -m * Math.log1p(u * u) - nu * Math.atan(u) - logTotal;
  const support = [-Infinity, Infinity] as const;
  const tails = {
    logcdf: (u: f64): f64 => below(logAngle(u, false)) + half - logTotal,
    logsf: (u: f64): f64 => above(logAngle(u, true)) - half - logTotal,
  };
  /** Solve for `ln s`, where a heavy tail is a straight line. */
  const invert = (p: f64, upper: boolean): f64 => {
    const shift = (upper ? -half : half) - logTotal;
    const at = upper ? above : below;
    const f = angular(upper ? nu : -nu);
    const v = solveLogTail(
      Math.log(p) - shift,
      at,
      f,
      false,
      [-Infinity, Math.log(Math.PI)],
      logAngle(mode, upper),
      1
    );
    // cot(s), from the nearer end of (0, pi).
    const u = 1 / Math.tan(Math.exp(v));
    return upper ? u : -u;
  };
  const lowShare = Math.exp(low - logTotal);
  // Moments of Heinrich (2004) with r = 2 (m - 1); the k-th one exists for r > k - 1.
  const r = 2 * (m - 1);
  const s = r * r + nu * nu;
  const law: Distribution = tailedFamily({
    support,
    logpdf,
    ...tails,
    quantile: (p) => (p <= lowShare ? invert(p, false) : invert(1 - p, true)),
    isf: (q) => (q < 1 - lowShare ? invert(q, true) : invert(1 - q, false)),
    mean: r > 0 ? -nu / r : NaN,
    variance: r > 1 ? s / (r * r * (r - 1)) : r > 0 ? Infinity : NaN,
    skewness: r > 2 ? ((-4 * nu) / (r - 2)) * Math.sqrt((r - 1) / s) : NaN,
    kurtosis: r > 3 ? (3 * (r - 1) * ((r + 6) * s - 8 * r * r)) / ((r - 2) * (r - 3) * s) - 3 : NaN,
    mode,
    draw: (rng) => law.quantile(openUniform(rng)),
  });
  return law;
}

/**
 * Pearson distribution from the coefficients of its differential equation
 * `f'(x) / f(x) = -(a1 x + a0) / (b2 x^2 + b1 x + b0)`.
 * Wolfram: `PearsonDistribution[a1, a0, b2, b1, b0]`. {@link pearsonDist} takes the moments (MATLAB);
 * this form also reaches the laws without a finite fourth moment, as the Cauchy law.
 *
 * With two real roots of the quadratic the law is on the interval between them when the density has
 * a finite integral there, and otherwise on the half line where it has one.
 *
 * @param a1 - Linear coefficient of the numerator
 * @param a0 - Constant coefficient of the numerator
 * @param b2 - Quadratic coefficient of the denominator
 * @param b1 - Linear coefficient of the denominator
 * @param b0 - Constant coefficient of the denominator
 * @returns A {@link Distribution}
 *
 * @example
 * ```ts
 * pearsonCoefficientDist(1, -2, 0, 0, 9).std; // 3, the normal law with the mean 2
 * ```
 */
export function pearsonCoefficientDist(
  a1: number,
  a0: number,
  b2: number,
  b1: number,
  b0: number
): Distribution {
  const fn = 'pearsonCoefficientDist';
  _noIgnoredOptions(fn, arguments, 5);
  a1 = _numberArg(fn, 'a1', a1);
  a0 = _numberArg(fn, 'a0', a0);
  b2 = _numberArg(fn, 'b2', b2);
  b1 = _numberArg(fn, 'b1', b1);
  b0 = _numberArg(fn, 'b0', b0);
  if (![a1, a0, b2, b1, b0].every(Number.isFinite)) {
    throw new RangeError(`${fn}: the coefficients must be finite`);
  }
  const invalid = (): RangeError =>
    new RangeError(`${fn}: no density with a finite integral satisfies the equation`);
  if (b2 === 0 && b1 === 0) {
    const variance = b0 / a1;
    if (!(variance > 0) || variance === Infinity) throw invalid();
    return normalDist(-a0 / a1, Math.sqrt(variance));
  }
  if (b2 === 0) {
    // With y = x + b0 / b1 the density is |y|^power exp(-rate y).
    const rate = a1 / b1;
    const shape = ((a1 * b0) / b1 - a0) / b1 + 1;
    if (rate === 0 || !(shape > 0)) throw invalid();
    return affine(gammaDist(shape, 1), -b0 / b1, 1 / rate);
  }
  const top = (x: f64): f64 => a1 * x + a0;
  const center = -b1 / (2 * b2);
  const disc = b1 * b1 - 4 * b0 * b2;
  if (Math.abs(disc) <= 1e-14 * Math.max(b1 * b1, Math.abs(4 * b0 * b2))) {
    // One root: |y|^(-a1 / b2) exp(c / y).
    const c = top(center) / b2;
    const shape = a1 / b2 - 1;
    if (c === 0 || !(shape > 0)) throw invalid();
    return affine(inverseGammaDist(shape, 1), center, -c);
  }
  if (disc < 0) {
    const scale = Math.sqrt(-disc) / (2 * Math.abs(b2));
    const m = a1 / (2 * b2);
    const nu = top(center) / (b2 * scale);
    if (!(m > 0.5)) throw invalid();
    if (nu === 0) {
      const df = 2 * m - 1;
      return withLocScale(tDist(df), center, scale / Math.sqrt(df));
    }
    return withLocScale(typeFour(m, nu), center, scale);
  }
  // Two roots: |x - lo|^powerLo |x - hi|^powerHi. The second root form avoids cancellation.
  const q = -0.5 * (b1 + (b1 < 0 ? -1 : 1) * Math.sqrt(disc));
  const [lo, hi] = [q / b2, b0 / q].sort((x, y) => x - y);
  const width = hi - lo;
  const powerLo = top(lo) / (b2 * width);
  const powerHi = -top(hi) / (b2 * width);
  if (powerLo > -1 && powerHi > -1) {
    return withLocScale(betaDist(powerLo + 1, powerHi + 1), lo, width);
  }
  // Outside, (x - hi) / width is beta prime, a scaled F variable.
  const outside = (near: f64, far: f64, root: f64, sign: 1 | -1): Distribution => {
    const alpha = near + 1;
    const beta = -near - far - 1;
    return affine(fDist(2 * alpha, 2 * beta), root, (sign * width * alpha) / beta);
  };
  if (!(powerLo + powerHi < -1)) throw invalid();
  if (powerHi > -1) return outside(powerHi, powerLo, hi, 1);
  if (powerLo > -1) return outside(powerLo, powerHi, lo, -1);
  throw invalid();
}
