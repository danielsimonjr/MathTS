/**
 * The characteristic values and the solutions of the prolate spheroidal equation
 *
 *   `d/dx [(1 - x^2) S'] + (lambda - c^2 x^2 - m^2 / (1 - x^2)) S = 0`
 *
 * that stay finite at `x = 1`: the angular functions for `|x| <= 1` and, up to a factor, the radial
 * functions of the first kind for `x >= 1`. `S = (1 - x^2)^(m/2) g(x)`, and `g` is a sum over the
 * Gegenbauer polynomials `C_r^(m + 1/2)(x)` with the coefficients `d_r` of Flammer.
 *
 * @packageDocumentation
 */

import { sphericalBesselJ } from '../bessel/spherical-bessel.js';
import { assertLoopOrder } from '../../shared/limits.js';

/** Largest `|c|`; the number of the coefficients grows with it. */
const MAX_SPHEROIDAL_C = 100_000;

/** Most unit steps `c * (xi - 1)` over which the equation is integrated. */
const MAX_PHASE = 1_000_000;

/** A sum that loses more than this factor to cancellation is computed another way. */
const MAX_LOSS = 100;

/** A value, its derivative, and the factor by which the terms of the sum exceed it. */
interface Estimate {
  value: number;
  slope: number;
  loss: number;
}

/** One solution: the characteristic value and the expansion coefficients `d_r`, `r = r0, r0 + 2, ...`. */
export interface SpheroidalMode {
  m: number;
  n: number;
  c: number;
  lambda: number;
  r0: number;
  coefficients: Float64Array;
  /** `C_r^(m + 1/2)(1) = (2m + r)! / ((2m)! r!)`, for each `r`. */
  atOne: Float64Array;
}

/** The recurrence `below[i] d[i - 1] + (diagonal[i] - lambda) d[i] + above[i] d[i + 1] = 0`. */
interface Recurrence {
  diagonal: Float64Array;
  above: Float64Array;
  below: Float64Array;
}

function recurrenceOf(m: number, r0: number, c: number, size: number): Recurrence {
  const c2 = c * c;
  const diagonal = new Float64Array(size);
  const above = new Float64Array(size);
  const below = new Float64Array(size);
  for (let i = 0; i < size; i++) {
    const l = m + r0 + 2 * i;
    diagonal[i] =
      l * (l + 1) + (c2 * (2 * l * (l + 1) - 2 * m * m - 1)) / ((2 * l - 1) * (2 * l + 3));
    above[i] = (c2 * (l + m + 1) * (l + m + 2)) / ((2 * l + 3) * (2 * l + 5));
    below[i] = (c2 * (l - m) * (l - m - 1)) / ((2 * l - 3) * (2 * l - 1));
  }
  return { diagonal, above, below };
}

/** The eigenvalue with `index` smaller ones, by bisection with a count of the negative pivots. */
function eigenvalue({ diagonal, above, below }: Recurrence, index: number): number {
  const size = diagonal.length;
  const countBelow = (x: number): number => {
    let count = 0;
    let pivot = 1;
    for (let i = 0; i < size; i++) {
      const coupling = i === 0 ? 0 : above[i - 1] * below[i];
      pivot = diagonal[i] - x - coupling / pivot;
      if (pivot === 0) pivot = -1e-300;
      if (pivot < 0) count++;
    }
    return count;
  };
  // 0 <= c^2 x^2 <= c^2 on [-1, 1] bounds the eigenvalue between l (l + 1) and l (l + 1) + c^2.
  let high = diagonal[0];
  let low = diagonal[0];
  for (let i = 0; i < size; i++) {
    const radius =
      (i === 0 ? 0 : Math.sqrt(above[i - 1] * below[i])) +
      (i === size - 1 ? 0 : Math.sqrt(above[i] * below[i + 1]));
    low = Math.min(low, diagonal[i] - radius);
    if (i <= index) high = Math.max(high, diagonal[i] + radius);
  }
  for (let step = 0; step < 200; step++) {
    const middle = low + (high - low) / 2;
    if (middle <= low || middle >= high) break;
    if (countBelow(middle) > index) high = middle;
    else low = middle;
  }
  return low + (high - low) / 2;
}

/** The solution of the recurrence that decays at both ends, joined where it is largest. */
function decayingSolution({ diagonal, above, below }: Recurrence, lambda: number): Float64Array {
  const size = diagonal.length;
  const forward = new Float64Array(size);
  const backward = new Float64Array(size);
  const nonzero = (x: number): number => (x === 0 ? 1e-300 : x);
  for (let i = 0; i < size; i++) {
    const coupling = i === 0 ? 0 : (above[i - 1] * below[i]) / forward[i - 1];
    forward[i] = nonzero(diagonal[i] - lambda - coupling);
  }
  for (let i = size - 1; i >= 0; i--) {
    const coupling = i === size - 1 ? 0 : (above[i] * below[i + 1]) / backward[i + 1];
    backward[i] = nonzero(diagonal[i] - lambda - coupling);
  }
  let joint = 0;
  let smallest = Infinity;
  for (let i = 0; i < size; i++) {
    const residual = Math.abs(forward[i] + backward[i] - (diagonal[i] - lambda));
    if (residual < smallest) {
      smallest = residual;
      joint = i;
    }
  }
  const d = new Float64Array(size);
  d[joint] = 1;
  for (let i = joint - 1; i >= 0; i--) d[i] = (-above[i] * d[i + 1]) / forward[i];
  for (let i = joint + 1; i < size; i++) d[i] = (-below[i] * d[i - 1]) / backward[i];
  return d;
}

/** The characteristic value `lambda_mn(c)`. */
export function spheroidalEigenvalue(m: number, n: number, c: number): number {
  return eigenvalue(recurrenceFor(m, n, c), Math.floor((n - m) / 2));
}

function recurrenceFor(m: number, n: number, c: number): Recurrence {
  assertLoopOrder('spheroidal', '|c|', Math.abs(c), MAX_SPHEROIDAL_C);
  assertLoopOrder('spheroidal', 'n', n, MAX_SPHEROIDAL_C);
  // The coefficients fall faster than geometrically once l > |c|.
  const size = Math.ceil((n - m + 1.5 * Math.abs(c)) / 2) + 30;
  return recurrenceOf(m, (n - m) % 2, c, size);
}

/**
 * The mode `m, n` for the parameter `c`, scaled like Flammer's functions: `S_mn(c, x)` has the
 * value (for an odd `n - m`, the slope) of `P_n^m(x)` at `x = 0`.
 */
export function spheroidalMode(m: number, n: number, c: number): SpheroidalMode {
  const r0 = (n - m) % 2;
  const recurrence = recurrenceFor(m, n, c);
  const lambda = eigenvalue(recurrence, Math.floor((n - m) / 2));
  const coefficients = decayingSolution(recurrence, lambda);
  const atOne = new Float64Array(coefficients.length);
  let value = r0 === 0 ? 1 : 2 * m + 1;
  for (let i = 0; i < atOne.length; i++) {
    atOne[i] = value;
    const r = r0 + 2 * i;
    value *= ((2 * m + r + 1) / (r + 1)) * ((2 * m + r + 2) / (r + 2));
  }
  const mode: SpheroidalMode = { m, n, c, lambda, r0, coefficients, atOne };
  const own = gegenbauerSum(mode, 0, (r) => (r === n - m ? 1 : 0));
  const sum = gegenbauerSum(mode, 0, (_, i) => coefficients[i]);
  const scale = r0 === 0 ? own.value / sum.value : own.slope / sum.slope;
  for (let i = 0; i < coefficients.length; i++) coefficients[i] *= scale;
  return mode;
}

/** `sum weight(r) C_r^(m + 1/2)(x)` over the `r` of the mode, with its derivative. */
function gegenbauerSum(
  { m, r0, coefficients }: SpheroidalMode,
  x: number,
  weight: (r: number, i: number) => number
): Estimate {
  let value = 0;
  let slope = 0;
  let size = 0;
  // C_(r - 1), C_r and their derivatives
  let before = 0;
  let current = 1;
  let beforeSlope = 0;
  let currentSlope = 0;
  const last = r0 + 2 * (coefficients.length - 1);
  for (let r = 0; r <= last; r++) {
    if (r % 2 === r0) {
      const w = weight(r, (r - r0) / 2);
      value += w * current;
      slope += w * currentSlope;
      size += Math.abs(w * current);
    }
    const a = (2 * m + 2 * r + 1) / (r + 1);
    const b = (2 * m + r) / (r + 1);
    const next = a * x * current - b * before;
    const nextSlope = a * (current + x * currentSlope) - b * beforeSlope;
    before = current;
    current = next;
    beforeSlope = currentSlope;
    currentSlope = nextSlope;
  }
  return { value, slope, loss: size / Math.abs(value) };
}

/**
 * The solution `g` with `g(1) = 1` from its power series in `t = 1 - x`, for `|t| <= 1`. The slope
 * is the derivative in `x`.
 */
function seriesFromOne({ m, c, lambda }: SpheroidalMode, x: number): Estimate {
  const t = 1 - x;
  const c2 = c * c;
  const shifted = c2 - (lambda - m * (m + 1));
  // Terms a_k t^k
  let twoBefore = 0;
  let before = 0;
  let term = 1;
  let value = 1;
  let slope = 0;
  let size = 1;
  const last = 200 + 10 * Math.abs(c);
  for (let k = 0; k < last; k++) {
    const next =
      (((k * (k + 2 * m + 1) + shifted) * term - 2 * c2 * t * before + c2 * t * t * twoBefore) *
        t) /
      (2 * (k + 1) * (k + m + 1));
    twoBefore = before;
    before = term;
    term = next;
    value += term;
    slope -= ((k + 1) * term) / t;
    size += Math.abs(term);
    const recent = Math.abs(term) + Math.abs(before) + Math.abs(twoBefore);
    if (k > 4 && recent * (k + 1) <= 1e-18 * size) {
      return {
        value,
        slope: t === 0 ? shifted / (-2 * (m + 1)) : slope,
        loss: size / Math.abs(value),
      };
    }
  }
  return { value, slope, loss: Infinity };
}

/** A point of the solution `g`, up to the factor `e^scale`. */
interface Point {
  x: number;
  value: number;
  slope: number;
  scale: number;
}

/** `sum d_r C_r(1) = g(1)` and its loss. */
function sumAtOne({ coefficients, atOne }: SpheroidalMode): { value: number; loss: number } {
  let value = 0;
  let size = 0;
  for (let i = 0; i < coefficients.length; i++) {
    value += coefficients[i] * atOne[i];
    size += Math.abs(coefficients[i] * atOne[i]);
  }
  return { value, loss: size / Math.abs(value) };
}

/**
 * `g(x)` for `0 <= x <= 1`. For a large `c` it falls from `x = 0` to `x = 1` by a factor of about
 * `e^c`, and the sum cancels. The equation is then integrated from 1 to 0, the direction in which
 * the solution grows, and scaled by the value or slope at 0.
 */
export function spheroidalAngularFactor(mode: SpheroidalMode, x: number): number {
  const { coefficients, r0 } = mode;
  if (x === 0 && r0 === 1) return 0;
  const sum = x === 1 ? sumAtOne(mode) : gegenbauerSum(mode, x, (_, i) => coefficients[i]);
  if (sum.loss <= MAX_LOSS) return sum.value;
  const here = continueTo(mode, startAtOne(mode), x);
  const middle = continueTo(mode, here, 0);
  const known = gegenbauerSum(mode, 0, (_, i) => coefficients[i]);
  const ratio = r0 === 0 ? known.value / middle.value : known.slope / middle.slope;
  return ratio * here.value * Math.exp(here.scale - middle.scale);
}

/** `sum (-1)^((r + m - n) / 2) d_r C_r(1) j_(m + r)(c xi)`, with the derivative in `xi`. */
function besselSum(mode: SpheroidalMode, xi: number): Estimate {
  const { m, n, c, r0, coefficients, atOne } = mode;
  const x = c * xi;
  let value = 0;
  let slope = 0;
  let size = 0;
  for (let i = 0; i < coefficients.length; i++) {
    const r = r0 + 2 * i;
    const l = m + r;
    const sign = ((r + m - n) / 2) % 2 === 0 ? 1 : -1;
    const weight = sign * coefficients[i] * atOne[i];
    if (weight === 0) continue;
    const j = sphericalBesselJ(l, x);
    // j_l'(x) = l j_l(x) / x - j_(l + 1)(x)
    const dj = (l === 0 ? 0 : (l * j) / x) - sphericalBesselJ(l + 1, x);
    value += weight * j;
    slope += weight * dj * c;
    size += Math.abs(weight * j);
  }
  return { value, slope, loss: size / Math.hypot(value, slope / c) };
}

/** The solution with `g(1) = 1`, at `x = 1`. */
function startAtOne({ m, c, lambda }: SpheroidalMode): Point {
  return { x: 1, value: 1, slope: (c * c - lambda + m * (m + 1)) / (-2 * (m + 1)), scale: 0 };
}

/**
 * Continue the solution to the point `to >= 0` by Taylor series of the equation. The first step
 * from the singular point 1 is the power series there.
 */
function continueTo(mode: SpheroidalMode, from: Point, to: number): Point {
  const { m, c } = mode;
  const c2 = c * c;
  const constant = mode.lambda - m * (m + 1);
  let { x, value, slope, scale } = from;
  if (x === 1 && to !== 1) {
    const reach = Math.min(0.1, 1 / (1 + Math.abs(c2 - constant)));
    x = to > 1 ? Math.min(to, 1 + reach) : Math.max(to, 1 - reach);
    const first = seriesFromOne(mode, x);
    value *= first.value;
    slope = first.slope;
  }
  while (x !== to) {
    const frequency = Math.sqrt(Math.abs((c2 * x * x - constant) / (x * x - 1))) + 1;
    const size = Math.min(Math.abs(to - x), 0.4 * Math.abs(x - 1), 1.5 / frequency);
    const h = to > x ? size : -size;
    // (1 - x^2) g'' - 2 (m + 1) x g' + (constant - c^2 x^2) g = 0, expanded at x
    const q0 = 1 - x * x;
    const p0 = -2 * (m + 1) * x;
    const w0 = constant - c2 * x * x;
    const a = [value, slope];
    let nextValue = value + slope * h;
    let nextSlope = slope;
    let power = h;
    for (let k = 0; k < 60; k++) {
      const next =
        -(
          (k + 1) * (p0 - 2 * x * k) * a[k + 1] +
          (w0 - k * (k - 1) - 2 * (m + 1) * k) * a[k] -
          2 * c2 * x * (k > 0 ? a[k - 1] : 0) -
          c2 * (k > 1 ? a[k - 2] : 0)
        ) /
        (q0 * (k + 1) * (k + 2));
      a.push(next);
      nextSlope += (k + 2) * next * power;
      power *= h;
      nextValue += next * power;
      const total = Math.abs(nextValue) + Math.abs(nextSlope * h);
      const recent = Math.abs(next * power) + Math.abs((a[k + 1] * power) / h);
      if (k > 3 && (k + 2) * recent <= 1e-17 * total) break;
    }
    x = size === Math.abs(to - x) ? to : x + h;
    value = nextValue;
    slope = nextSlope;
    const large = Math.abs(value) + Math.abs(slope);
    if (large > 1e100) {
      value /= large;
      slope /= large;
      scale += Math.log(large);
    }
  }
  return { x, value, slope, scale };
}

/**
 * The factor `R1 / [(xi^2 - 1)^(m/2) g]` for the solution with `g(1) = 1`, where `R1` is the radial
 * function: `R1 ~ cos(c xi - (n + 1) pi / 2) / (c xi)`.
 *
 * `w = sqrt(xi^2 - 1) R` satisfies `w'' + Q w = 0`, so `w = A sqrt(N) cos(phi)` with
 * `phi' = 1 / N` and `N^(3) + 4 Q N' + 2 Q' N = 0`. `N` has an asymptotic series in `1 / xi^2`.
 */
function radialFactor(mode: SpheroidalMode): number {
  const { m, n, lambda } = mode;
  const c = Math.abs(mode.c);
  const far = Math.max(3, (30 + 3 * Math.sqrt(Math.abs(lambda)) + 3 * m) / c);
  const { value, slope } = continueTo(mode, startAtOne(mode), far);
  const u = 1 / (far * far);
  // Q = sum q_j u^j
  const q = (j: number): number => (j === 0 ? c * c : c * c - lambda + (1 - m * m) * (j - 1));
  const series = [1 / c];
  // The coefficients of 1 / N
  const rate = [c];
  let big = series[0];
  let bigSlope = 0;
  let phase = c * far - ((n + 1) * Math.PI) / 2;
  let power = 1;
  for (let k = 1; k <= 60; k++) {
    let sum = (2 * k - 2) * (2 * k - 1) * 2 * k * series[k - 1];
    for (let j = 1; j <= k; j++) sum += q(j) * (8 * (k - j) + 4 * j) * series[k - j];
    series.push(-sum / (8 * k * c * c));
    let quotient = 0;
    for (let j = 1; j <= k; j++) quotient -= series[j] * rate[k - j];
    rate.push(quotient * c);
    power *= u;
    const term = series[k] * power;
    big += term;
    bigSlope -= (2 * k * term) / far;
    phase += (rate[k] * power * far) / (1 - 2 * k);
    if (Math.abs(term) <= 1e-18 * big) break;
  }
  const front = Math.pow(far * far - 1, (m + 1) / 2);
  const w = front * value;
  const dw = front * (slope + ((m + 1) * far * value) / (far * far - 1));
  const cosine = w / Math.sqrt(big);
  const sine = (w * bigSlope) / (2 * Math.sqrt(big)) - Math.sqrt(big) * dw;
  const amplitude = Math.hypot(cosine, sine);
  const sign = Math.sign(cosine * Math.cos(phase) + sine * Math.sin(phase));
  return sign / (Math.sqrt(c) * amplitude);
}

/** `h(xi) = R1(xi) / (xi^2 - 1)^(m/2)` and its derivative, for `xi >= 1` and `c != 0`. */
export function spheroidalRadialFactor(
  mode: SpheroidalMode,
  xi: number
): { value: number; slope: number } {
  const { m } = mode;
  const sum = besselSum(mode, xi);
  const one = sumAtOne(mode);
  if (sum.loss <= MAX_LOSS && one.loss <= MAX_LOSS) {
    const scale = 1 / (one.value * Math.pow(xi, m));
    return { value: sum.value * scale, slope: (sum.slope - (m * sum.value) / xi) * scale };
  }
  assertLoopOrder('spheroidal', '|c| * (xi - 1)', Math.abs(mode.c) * (xi - 1), MAX_PHASE);
  const g = continueTo(mode, startAtOne(mode), xi);
  const factor = radialFactor(mode);
  return { value: g.value * factor, slope: g.slope * factor };
}

/** `g(xi)` for `xi >= 1` with its derivative: the continuation of the angular function. */
export function spheroidalContinuedFactor(
  mode: SpheroidalMode,
  xi: number
): { value: number; slope: number } {
  const one = spheroidalAngularFactor(mode, 1);
  if (xi === 1) return { value: one, slope: one * startAtOne(mode).slope };
  const start = spheroidalRadialFactor(mode, 1);
  const { value, slope } = spheroidalRadialFactor(mode, xi);
  return { value: (one * value) / start.value, slope: (one * slope) / start.value };
}
