/**
 * Mittag-Leffler function (Wolfram `MittagLefflerE`, #1631).
 *
 * A sum without cancellation comes from the power series. Every other value comes from the inverse Laplace transform
 * of `s^{α-β}/(s^α - z)` on a parabola, with the residues of the poles on its right (R. Garrappa, "Numerical
 * evaluation of two and three parameter Mittag-Leffler functions", SIAM J. Numer. Anal. 53, 2015).
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  cxAbs,
  cxAdd,
  cxDiv,
  cxExp,
  cxLog,
  cxMul,
  cxRgamma,
  cxScale,
  cxSub,
  lgammaScalar,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { readScalar, requireNumber } from '../special-args.js';

const ONE: Cx = { re: 1, im: 0 };
const ZERO: Cx = { re: 0, im: 0 };

/** `1/Γ(x)` for a real `x`. */
function inverseGamma(x: number): number {
  return cxRgamma({ re: x, im: 0 }).re;
}

/** Largest number of power series terms. */
const MAX_SERIES = 3000;

/** The power series, or `undefined` when it needs too many terms or loses digits. */
function byPowerSeries(alpha: number, beta: number, z: Cx): Cx | undefined {
  const size = cxAbs(z);
  if (size === 0) return { re: inverseGamma(beta), im: 0 };
  // The largest term has the index k with αk ≈ |z|^{1/α}.
  const peak = size > 1 ? Math.exp(Math.log(size) / alpha) / alpha : 0;
  if (peak > MAX_SERIES / 3) return undefined;
  const logSize = Math.log(size);
  const angle = Math.atan2(z.im, z.re);
  let sum: Cx = ZERO;
  let largest = 0;
  let quiet = 0;
  let power = ONE;
  for (let k = 0; k < MAX_SERIES; k++) {
    const x = alpha * k + beta;
    let term: Cx;
    if (x < 100) term = cxScale(power, inverseGamma(x));
    else {
      const r = Math.exp(k * logSize - lgammaScalar(x));
      term = {
        re: r * Math.cos(k * angle),
        im: z.im === 0 && z.re > 0 ? 0 : r * Math.sin(k * angle),
      };
    }
    if (!Number.isFinite(term.re) || !Number.isFinite(term.im)) return undefined;
    sum = cxAdd(sum, term);
    const t = cxAbs(term);
    largest = Math.max(largest, t);
    if (x > 2 && k > peak && t <= 1e-18 * cxAbs(sum)) {
      if (++quiet > 2) return largest <= 4 * cxAbs(sum) ? sum : undefined;
    } else quiet = 0;
    if (largest > 1e6 * cxAbs(sum) && k > peak) return undefined;
    power = cxMul(power, z);
  }
  return undefined;
}

/** A trapezoidal rule on `s(u) = μ(1 + iu)²`: the step and the number of points on each side. */
interface Parabola {
  mu: number;
  step: number;
  count: number;
}

/** Natural logarithm of the relative truncation and discretisation error. */
const LOG_ERROR = 41;

/**
 * The step for the vertex `μ` between the levels `low < μ < high`, where the level of a singularity `s` is
 * `(|s| + Re s)/2`. A shift of the path by `a` in the strip of analyticity gives the error `e^{μ(1-a)² - 2πa/h}`.
 */
function parabolaFor(mu: number, low: number, high: number, order: number): Parabola {
  const above = 1 - Math.sqrt(low / mu);
  let up = 0;
  for (const f of [0.95, 0.9, 0.8, 0.7, 0.6]) {
    const a = f * above;
    const level = mu * (1 - a) ** 2;
    // |s|^{order} grows towards the origin for a negative order.
    const growth = Math.max(0, order * Math.log(level / mu));
    up = Math.max(up, (2 * Math.PI * a) / (LOG_ERROR + level + growth));
  }
  const free = Math.sqrt(1 + LOG_ERROR / mu);
  const b = Math.min(free, high === Infinity ? Infinity : 0.95 * (Math.sqrt(high / mu) - 1));
  const down = (2 * Math.PI * b) / (LOG_ERROR + mu * (1 + b) ** 2);
  const step = Math.min(up, down);
  const reach = Math.sqrt(1 + (LOG_ERROR + Math.max(0, order) * 5) / mu);
  return { mu, step, count: Math.ceil(reach / step) };
}

/** Largest number of points on each side of the vertex. */
const MAX_POINTS = 20_000;

/** The contour integral and the residues. */
function byContour(alpha: number, beta: number, z: Cx): Cx {
  const logZ = cxLog(z);
  // Poles s = z^{1/α} on the sheet |arg s| <= π.
  const poles: { s: Cx; log: Cx; level: number }[] = [];
  const theta = logZ.im;
  const first = Math.ceil(-alpha / 2 - theta / (2 * Math.PI));
  const last = Math.floor(alpha / 2 - theta / (2 * Math.PI));
  for (let k = first; k <= last; k++) {
    const log: Cx = { re: logZ.re / alpha, im: (theta + 2 * k * Math.PI) / alpha };
    const s = cxExp(log);
    const half = Math.cos(log.im / 2);
    const level = Math.exp(log.re) * half * half; // (|s| + Re s) / 2
    if (level > 1e-15) poles.push({ s, log, level });
  }
  poles.sort((p, q) => p.level - q.level);

  const order = alpha - beta;
  // The factor s^{α-β} e^s has its saddle point at β - α.
  const largest = Math.max(4, 1.2 * -order + 4);
  // Growth of e^μ μ^{α-β} over its smallest value: the digits that the sum loses.
  const excess = (mu: number): number =>
    order >= 0 ? mu : mu + order - order * Math.log(-order / mu);
  let best: (Parabola & { inside: number }) | undefined;
  let bestCost = Infinity;
  for (let i = 0; i <= poles.length; i++) {
    const low = i === 0 ? 0 : poles[i - 1].level;
    const high = i === poles.length ? Infinity : poles[i].level;
    if (high - low < 1e-3 * high || low > largest) continue;
    for (let j = 1; j < 24; j++) {
      const top = Math.min(high, Math.max(largest, 2 * low));
      const mu = low + (top - low) * (j / 24);
      if (mu > largest && i > 0) break;
      const p = parabolaFor(mu, low, high, order);
      const cost = p.count * (1 + excess(mu) / 4);
      if (cost < bestCost) {
        best = { ...p, inside: i };
        bestCost = cost;
      }
    }
  }
  if (!best || best.count > MAX_POINTS) {
    throw new RangeError('MittagLefflerE: no contour separates the poles for these arguments');
  }
  const { mu, step, count, inside } = best;
  let sum: Cx = ZERO;
  for (let n = -count; n <= count; n++) {
    const u = n * step;
    // s = μ(1+iu)², ds = 2iμ(1+iu) du; log s = ln μ + 2 log(1+iu)
    const log: Cx = { re: Math.log(mu) + Math.log1p(u * u), im: 2 * Math.atan(u) };
    const s: Cx = { re: mu * (1 - u * u), im: 2 * mu * u };
    const numerator = cxExp({ re: s.re + order * log.re, im: s.im + order * log.im });
    const denominator = cxSub(cxExp(cxScale(log, alpha)), z);
    sum = cxAdd(sum, cxMul(cxDiv(numerator, denominator), { re: 1, im: u }));
  }
  let value = cxScale(sum, (step * mu) / Math.PI);
  for (let i = inside; i < poles.length; i++) {
    const { s, log } = poles[i];
    const e = cxExp(cxAdd(s, cxScale(log, 1 - beta)));
    if (e.re === 0 && e.im === 0) continue;
    value = cxAdd(value, cxScale(e, 1 / alpha));
  }
  return value;
}

/** `E_{1,β}(z)` for an integer `β <= 1` is `z^{1-β} e^z`. */
function exponentialCase(beta: number, z: Cx): Cx {
  let v = cxExp(z);
  for (let i = beta; i < 1; i++) v = cxMul(v, z);
  return v;
}

function mittagLefflerKernel(alpha: number, beta: number, z: Cx): Cx {
  if (alpha === 1 && Number.isInteger(beta) && beta <= 1 && beta >= -1000) {
    return exponentialCase(beta, z);
  }
  return byPowerSeries(alpha, beta, z) ?? byContour(alpha, beta, z);
}

/**
 * Mittag-Leffler function `E_{α,β}(z) = Σ_{k>=0} z^k / Γ(αk + β)` (Wolfram `MittagLefflerE`). `MittagLefflerE(α, z)` is
 * `E_{α,1}(z)`.
 *
 * @param alpha - Order `α > 0`
 * @param beta - Second parameter (real)
 * @param z - Real or complex argument
 *
 * @example
 * MittagLefflerE(1, 1) // 2.718281828459045
 * MittagLefflerE(0.5, 1, -1) // 0.427583576155807 (= e · erfc 1)
 */
export function MittagLefflerE(alpha: number, z: number): number;
export function MittagLefflerE(alpha: number, z: number | Complex): number | Complex;
export function MittagLefflerE(alpha: number, beta: number, z: number): number;
export function MittagLefflerE(alpha: number, beta: number, z: number | Complex): number | Complex;
export function MittagLefflerE(
  alpha: number,
  beta: number | Complex,
  z?: number | Complex
): number | Complex {
  return z === undefined ? mittagLeffler(alpha, 1, beta) : mittagLeffler(alpha, beta, z);
}

function mittagLeffler(
  alpha: number,
  beta: number | Complex,
  z: number | Complex
): number | Complex {
  const fn = 'MittagLefflerE';
  requireNumber(fn, 'alpha', alpha);
  requireNumber(fn, 'beta', beta);
  const x = readScalar(fn, 'z', z);
  if ([alpha, beta, x.re, x.im].some((v) => Number.isNaN(v))) return NaN;
  if (!(alpha > 0 && alpha < Infinity) || !Number.isFinite(beta)) {
    throw new RangeError(`${fn}: alpha must be finite and > 0, and beta must be finite`);
  }
  if (!isComplex(z) && !Number.isFinite(z)) {
    if (z > 0) return Infinity;
    if (alpha < 2) return 0;
    throw new RangeError(`${fn}: there is no limit at -Infinity for alpha >= 2`);
  }
  if (!Number.isFinite(x.re) || !Number.isFinite(x.im)) {
    throw new RangeError(`${fn}: a complex z must be finite`);
  }
  const v = mittagLefflerKernel(alpha, beta, x);
  if (!isComplex(z)) return Number.isNaN(v.re) && x.re > 0 ? Infinity : v.re;
  return new Complex(v.re, v.im);
}
