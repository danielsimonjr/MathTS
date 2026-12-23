/**
 * Generalised Marcum Q-function (Wolfram `MarcumQ`, #1631).
 *
 * The MATLAB form `marcumq(a, b, m)` is in the signal domain. This one has the Wolfram argument order, and it
 * gives small tails and differences of near values without cancellation.
 *
 * @packageDocumentation
 */

import { gammaincpScalar, gammaincScalar, lgammaScalar } from '@danielsimonjr/mathts-core/special';
import { assertLoopOrder } from '../../shared/limits.js';
import { GAUSS_16_NODES, GAUSS_16_WEIGHTS } from '../gauss-legendre-16.js';
import { requireNumber } from '../special-args.js';

/** `ln Γ(s+1) - (s ln s - s + ln(2πs)/2)`. */
function stirlingRest(s: number): number {
  if (s < 16) {
    return lgammaScalar(s + 1) - (s + 0.5) * Math.log(s) + s - 0.5 * Math.log(2 * Math.PI);
  }
  const r = 1 / (s * s);
  return (1 / 12 - (1 / 360 - (1 / 1260 - (1 / 1680 - r / 1188) * r) * r) * r) / s;
}

/** `s ln(s/y) + y - s` without cancellation near `s = y`. */
function deviance(s: number, y: number): number {
  const d = s - y;
  if (Math.abs(d) >= 0.1 * (s + y)) return s * Math.log(s / y) - d;
  // With v = d/(s+y): ln(s/y) = 2 atanh v
  const v = d / (s + y);
  let sum = d * v;
  let term = 2 * s * v;
  for (let j = 1; j < 100; j++) {
    term *= v * v;
    const next = sum + term / (2 * j + 1);
    if (next === sum) break;
    sum = next;
  }
  return sum;
}

/** `y^s e^{-y} / Γ(s+1)`, by the saddle-point form of the Poisson probability. */
function poissonWeight(s: number, y: number): number {
  if (s === 0) return Math.exp(-y);
  if (y === 0) return 0;
  if (s < 1) return Math.exp(s * Math.log(y) - y - lgammaScalar(s + 1));
  return Math.exp(-stirlingRest(s) - deviance(s, y)) / Math.sqrt(2 * Math.PI * s);
}

/** Largest number of terms of the Poisson mixture. */
const MAX_MIXTURE = 20_000_000;

/** The index range that holds the mass of `Pois(j; λ)` and of the products with a gamma tail. */
function mixtureWindow(m: number, lambda: number, y: number): [number, number] {
  const product = (2 * lambda * y) / (m + Math.sqrt(m * m + 4 * lambda * y) || 1);
  const low = Math.min(lambda, product);
  const high = Math.max(lambda, product);
  const from = Math.max(0, Math.floor(low - 10 * Math.sqrt(low) - 40));
  const to = Math.ceil(high + 10 * Math.sqrt(high) + 40);
  assertLoopOrder('MarcumQ', 'the number of terms', to - from, MAX_MIXTURE);
  return [from, to];
}

/** The smaller tail at `b`: `Q_m(a, b)` when `upper`, and `1 - Q_m(a, b)` otherwise. */
interface MarcumTail {
  value: number;
  upper: boolean;
}

function marcumTail(m: number, a: number, b: number): MarcumTail {
  const lambda = 0.5 * a * a;
  const y = 0.5 * b * b;
  const upper = y >= lambda + m;
  if (b === 0) return { value: 0, upper: false };
  if (b === Infinity) return { value: 0, upper: true };
  if (a === 0) return { value: upper ? gammaincpScalar(m, y) : gammaincScalar(m, y), upper };
  const [from, to] = mixtureWindow(m, lambda, y);
  let sum = 0;
  if (upper) {
    // Q(s+1, y) = Q(s, y) + y^s e^{-y} / Γ(s+1): only additions.
    let weight = poissonWeight(from, lambda);
    let tail = gammaincpScalar(m + from, y);
    let step = poissonWeight(m + from, y);
    for (let j = from; j <= to; j++) {
      sum += weight * tail;
      tail += step;
      const s = m + j + 1;
      step = step > 1e-290 ? (step * y) / s : poissonWeight(s, y);
      weight = weight > 1e-290 ? (weight * lambda) / (j + 1) : poissonWeight(j + 1, lambda);
    }
  } else {
    // P(s, y) = P(s+1, y) + y^s e^{-y} / Γ(s+1)
    let weight = poissonWeight(to, lambda);
    let tail = gammaincScalar(m + to, y);
    let step = poissonWeight(m + to - 1, y);
    for (let j = to; j >= from; j--) {
      sum += weight * tail;
      if (j === 0) break;
      tail += step;
      const s = m + j - 1;
      step = step > 1e-290 ? (step * s) / y : poissonWeight(s - 1, y);
      weight = weight > 1e-290 ? (weight * j) / lambda : poissonWeight(j - 1, lambda);
    }
  }
  return { value: Math.min(1, sum), upper };
}

/** `-∂Q_m(a, x)/∂x`, a sum of positive terms. */
function marcumDensity(m: number, a: number, x: number): number {
  const lambda = 0.5 * a * a;
  const y = 0.5 * x * x;
  if (a === 0) return x * poissonWeight(m - 1, y);
  const [from, to] = mixtureWindow(m, lambda, y);
  let weight = poissonWeight(from, lambda);
  // y^{s-1} e^{-y} / Γ(s) = y^s e^{-y} / Γ(s+1) · s / y keeps the first index positive for m < 1.
  let step = (poissonWeight(m + from, y) * (m + from)) / y;
  let sum = 0;
  for (let j = from; j <= to; j++) {
    sum += weight * step;
    const s = m + j;
    step = step > 1e-290 ? (step * y) / s : (poissonWeight(s + 1, y) * (s + 1)) / y;
    weight = weight > 1e-290 ? (weight * lambda) / (j + 1) : poissonWeight(j + 1, lambda);
  }
  return x * sum;
}

/** `Q_m(a, b) - Q_m(a, c)` for `b < c`. */
function marcumInterval(m: number, a: number, b: number, c: number): number {
  const lower = marcumTail(m, a, b);
  const upper = marcumTail(m, a, c);
  let value: number;
  let scale: number;
  if (lower.upper === upper.upper) {
    value = upper.upper ? lower.value - upper.value : upper.value - lower.value;
    scale = Math.max(lower.value, upper.value);
  } else {
    value = 1 - lower.value - upper.value;
    scale = 1;
  }
  if (value > 0.1 * scale || scale === 0) return value;
  // The interval is short on the scale of the tail, so the density is smooth in it.
  const half = (c - b) / 2;
  const mid = b + half;
  let sum = 0;
  GAUSS_16_NODES.forEach((t, i) => {
    sum +=
      GAUSS_16_WEIGHTS[i] *
      (marcumDensity(m, a, mid - half * t) + marcumDensity(m, a, mid + half * t));
  });
  return sum * half;
}

/**
 * Generalised Marcum Q-function (Wolfram `MarcumQ`)
 * `Q_m(a, b) = ∫_b^∞ x (x/a)^{m-1} e^{-(x²+a²)/2} I_{m-1}(a x) dx`, and with four arguments the difference
 * `Q_m(a, b) - Q_m(a, c)`.
 *
 * @param m - Order `m > 0`
 * @param a - Noncentrality `a >= 0`
 * @param b - Lower limit `b >= 0`
 * @param c - Upper limit `c >= 0` (default `Infinity`)
 *
 * @example
 * MarcumQ(1, 1, 2) // 0.26901206003590516
 */
export function MarcumQ(m: number, a: number, b: number, c?: number): number {
  const fn = 'MarcumQ';
  requireNumber(fn, 'm', m);
  requireNumber(fn, 'a', a);
  requireNumber(fn, 'b', b);
  if (c !== undefined) requireNumber(fn, 'c', c);
  const end = c ?? Infinity;
  if ([m, a, b, end].some((v) => Number.isNaN(v))) return NaN;
  if (!(m > 0 && m < Infinity)) throw new RangeError(`${fn}: m must be finite and > 0, got ${m}`);
  if (!(a >= 0 && a < Infinity)) throw new RangeError(`${fn}: a must be finite and >= 0, got ${a}`);
  if (b < 0 || end < 0) throw new RangeError(`${fn}: b and c must be >= 0`);
  if (b === end) return 0;
  if (end === Infinity) {
    const tail = marcumTail(m, a, b);
    return tail.upper ? tail.value : 1 - tail.value;
  }
  return b < end ? marcumInterval(m, a, b, end) : -marcumInterval(m, a, end, b);
}
