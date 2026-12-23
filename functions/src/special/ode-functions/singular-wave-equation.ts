/**
 * Solutions of `(x² - s) y'' + 2(m+1) x y' + (k x² - (λ - m(m+1))) y = 0`, `s = ±1`, shared by the
 * spheroidal wave functions (integer `m`) and the modified Mathieu functions (`m = ±1/2`, with
 * `x = cosh z`).
 *
 * The equation has regular singular points at `±√s` and an irregular one at infinity. This file gives
 * its solution that is regular at `x = 1`, its outgoing solution from the large-`x` series, and the
 * Taylor stepping between two points.
 *
 * @packageDocumentation
 */

import type { Cx } from '@danielsimonjr/mathts-core/special';
import {
  integrateLinearOde,
  type PolynomialOde,
  type ValueAndSlope,
} from './taylor-ode-stepper.js';

/** `s = +1` (singular points on the real axis) or `s = -1` (on the imaginary axis). */
export type Kind = 1 | -1;

/** `(x² - s) y'' + 2(m+1) x y' + (k x² - Λ) y = 0`. */
function modeEquation(s: number, k: number, m: number, lambda: number): PolynomialOde {
  return { p: [-s, 0, 1], q: [0, 2 * (m + 1)], r: [m * (m + 1) - lambda, 0, k] };
}

/** The solution with `y(1) = 1` that is regular at the singular point `x = 1` (`s = 1`), at `1 + t`. */
export function regularAtOne(k: number, m: number, lambda: number, t: number): ValueAndSlope {
  const shift = k - (lambda - m * (m + 1));
  let b0 = 1;
  let b1 = 0;
  let b2 = 0;
  let power = 1;
  let value = 1;
  let slope = 0;
  let quiet = 0;
  for (let j = 0; j < 400; j++) {
    const next =
      -((j * (j - 1) + 2 * (m + 1) * j + shift) * b0 + 2 * k * b1 + k * b2) /
      (2 * (j + 1) * (j + m + 1));
    b2 = b1;
    b1 = b0;
    b0 = next;
    slope += (j + 1) * next * power;
    power *= t;
    const add = next * power;
    value += add;
    quiet = Math.abs(add) <= 1e-18 * Math.abs(value) ? quiet + 1 : 0;
    if (quiet > 4) break;
  }
  return [value, slope];
}

/** Local wave number bound of the equation, for the step length. */
function waveNumber(k: number, m: number, lambda: number, x: number, gap: number): number {
  const q = Math.abs(k) * x * x + Math.abs(lambda - m * (m + 1)) + 1;
  return Math.sqrt(q / Math.max(gap, 1e-3)) + (m + 1) / Math.max(gap, 1e-3) / 8;
}

/** Distance from `x = 1` inside which the Frobenius series of {@link regularAtOne} is used. */
export function frobeniusReach(k: number, m: number, lambda: number): number {
  const shift = Math.abs(k - (lambda - m * (m + 1))) + Math.abs(k);
  // The terms behave as (shift·t/2)^j / (j! (m+1)_j): bounded growth for shift·t of a few units.
  return Math.min(0.5, (4 * (m + 1)) / (1 + shift));
}

/** Integrate the mode equation with steps inside the radius of convergence. */
export function carryWave(
  s: Kind,
  k: number,
  m: number,
  lambda: number,
  from: number,
  start: ValueAndSlope,
  to: number
): ValueAndSlope {
  return integrateLinearOde(modeEquation(s, k, m, lambda), from, start, to, (x) => {
    const radius = s === 1 ? Math.abs(Math.abs(x) - 1) : Math.hypot(x, 1);
    return Math.min(0.35 * radius, 2 / waveNumber(k, m, lambda, x, Math.abs(x * x - s)));
  });
}

/** The regular solution at `x` in `(-1, ∞)`, from its value 1 at `x = 1`. */
export function regularSolution(k: number, m: number, lambda: number, x: number): ValueAndSlope {
  const reach = frobeniusReach(k, m, lambda);
  const t = x - 1;
  if (Math.abs(t) <= reach) return regularAtOne(k, m, lambda, t);
  const edge = Math.sign(t) * reach;
  return carryWave(1, k, m, lambda, 1 + edge, regularAtOne(k, m, lambda, edge), x);
}

/** Least-squares factor `f` with `f · (a0, w a1) ≈ (b0, w b1)`. */
export function matchFactor(a: ValueAndSlope, b: ValueAndSlope, w: number): number {
  const a1 = a[1] * w;
  const b1 = b[1] * w;
  const size = Math.max(Math.abs(a[0]), Math.abs(a1));
  const p = a[0] / size;
  const q = a1 / size;
  return (p * b[0] + q * b1) / (p * p + q * q) / size;
}

/** A complex outgoing solution at the point `x`: the value and slope of its real and imaginary part. */
export interface OutgoingWave {
  x: number;
  first: ValueAndSlope;
  second: ValueAndSlope;
}

/**
 * The solution `y ~ lead · e^{icx} x^{-(m+1)}` of the mode equation with `k = c²`, from its
 * large-argument series, at a point `>= x` where that series is exact to rounding.
 */
export function outgoingWave(
  kind: Kind,
  m: number,
  c: number,
  lambda: number,
  lead: Cx,
  x: number
): OutgoingWave {
  const rho = m + 1;
  const big = lambda - m * (m + 1);
  const base = kind * c * c - big;
  let xi = Math.max(x, 2, 30 / c, c, Math.sqrt(Math.abs(big)) / c);
  for (let attempt = 0; attempt < 200; attempt++, xi *= 1.25) {
    // y = e^{icξ} ξ^{-ρ} Σ a_k ξ^{-k}; `re`, `im` hold the scaled terms a_k ξ^{-k} of the last three k.
    const re = [1, 0, 0];
    const im = [0, 0, 0];
    let fRe = 1;
    let fIm = 0;
    let gRe = -rho;
    let gIm = 0;
    let done = false;
    for (let j = 1; j < 300; j++) {
      const p1 = rho + j - 1;
      const p2 = p1 - 1;
      const p3 = p2 - 1;
      const A = (p1 * (p1 + 1) - 2 * rho * p1 + base) / xi;
      const B = (2 * c * kind * p2) / (xi * xi);
      const D = (-kind * p3 * (p3 + 1)) / (xi * xi * xi);
      const sumRe = A * re[0] - B * im[1] + D * re[2];
      const sumIm = A * im[0] + B * re[1] + D * im[2];
      // Divide by 2 i c j.
      const nextRe = sumIm / (2 * c * j);
      const nextIm = -sumRe / (2 * c * j);
      const size = Math.hypot(nextRe, nextIm);
      if (j > 3 && size > Math.hypot(re[0], im[0]) && size < 1e-3) break;
      if (size > 1e30) break;
      re.unshift(nextRe);
      im.unshift(nextIm);
      re.pop();
      im.pop();
      fRe += nextRe;
      fIm += nextIm;
      gRe -= (rho + j) * nextRe;
      gIm -= (rho + j) * nextIm;
      if (j > 3 && size + Math.hypot(re[1], im[1]) <= 1e-17 * Math.hypot(fRe, fIm)) {
        done = true;
        break;
      }
    }
    if (!done) continue;
    const phase = c * xi;
    const cos = Math.cos(phase) * lead.re - Math.sin(phase) * lead.im;
    const sin = Math.sin(phase) * lead.re + Math.cos(phase) * lead.im;
    const scale = xi ** -rho;
    const dRe = gRe / xi - c * fIm;
    const dIm = gIm / xi + c * fRe;
    return {
      x: xi,
      first: [scale * (cos * fRe - sin * fIm), scale * (cos * dRe - sin * dIm)],
      second: [scale * (cos * fIm + sin * fRe), scale * (cos * dIm + sin * dRe)],
    };
  }
  return { x: xi, first: [NaN, NaN], second: [NaN, NaN] };
}
