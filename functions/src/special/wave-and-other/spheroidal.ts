/**
 * Prolate spheroidal wave functions: the characteristic values `λ_mn(c)`, the angular functions
 * `S_mn(c, η)`, their continuation to `ξ ≥ 1` and the radial functions of the first kind.
 * The solutions are computed in `spheroidal-modes.ts`.
 *
 * As `c → 0`, `λ_mn → n(n+1)` and `S_mn(c, η) → P_n^m(η)` (Ferrers).
 *
 * @packageDocumentation
 */

import { assertLoopOrder, MAX_FERRERS_ORDER } from '../../shared/limits.js';
import {
  spheroidalAngularFactor,
  spheroidalContinuedFactor,
  spheroidalEigenvalue,
  spheroidalMode,
  spheroidalRadialFactor,
} from './spheroidal-modes.js';

type f64 = number;

function checkMN(m: number, n: number, name: string): void {
  if (!Number.isInteger(m) || m < 0) {
    throw new Error(`${name}: m must be a nonnegative integer`);
  }
  if (!Number.isInteger(n) || n < m) {
    throw new Error(`${name}: n must be an integer ≥ m`);
  }
}

/**
 * Ferrers associated Legendre `P_n^m(x)` on `[-1, 1]` via the standard
 * recurrence (stable for the modest `n` used by the expansion).
 */
export function ferrersP(n: number, m: number, x: f64): f64 {
  // The recurrences below count up to m and n, so a non-finite degree or order never ends.
  if (Number.isNaN(x) || !Number.isFinite(n) || !Number.isFinite(m)) return NaN;
  if (m < 0 || n < m) return 0;
  assertLoopOrder('ferrersP', 'n', n, MAX_FERRERS_ORDER);
  const s = Math.max(0, 1 - x * x);
  const somx2 = Math.sqrt(s);
  let pmm = 1;
  if (m > 0) {
    let fact = 1;
    for (let i = 1; i <= m; i += 1) {
      pmm *= -fact * somx2;
      fact += 2;
    }
  }
  if (n === m) return pmm;
  let pmmp1 = x * (2 * m + 1) * pmm;
  if (n === m + 1) return pmmp1;
  let pnn = pmmp1;
  for (let nn = m + 2; nn <= n; nn += 1) {
    pnn = ((2 * nn - 1) * x * pmmp1 - (nn + m - 1) * pmm) / (nn - m);
    pmm = pmmp1;
    pmmp1 = pnn;
  }
  return pnn;
}

/**
 * Angular characteristic value `λ_mn(c)` of the prolate spheroidal equation.
 * `λ_mn(0) = n(n+1)`.
 */
export function spheroidalLambda(m: number, n: number, c: f64): f64 {
  checkMN(m, n, 'spheroidalLambda');
  if (Number.isNaN(c)) return NaN;
  if (c === 0) return n * (n + 1);
  return spheroidalEigenvalue(m, n, c);
}

/** Alias matching the DLMF `λ_mn(c)` notation. */
export const spheroidalCharacteristic = spheroidalLambda;

/** `(2m - 1)!!`, the factor between `P_n^m` and the Gegenbauer polynomial. */
function oddFactorial(m: number): number {
  let out = 1;
  for (let i = 1; i <= m && Number.isFinite(out); i += 1) out *= 2 * i - 1;
  return out;
}

/**
 * Prolate angular spheroidal function `S_mn(c, η)` of the first kind on `η ∈ [-1, 1]`.
 *
 * Flammer's scale: `S_mn(c, η)` has the same value (for an odd `n − m`, the same slope) at `η = 0`
 * as the Ferrers function `P_n^m`, and `S_mn(0, η) = P_n^m(η)`. `P_n^m` has the factor `(-1)^m`,
 * which `scipy.special.pro_ang1` leaves out.
 */
export function spheroidalAngular(m: number, n: number, c: f64, eta: f64): f64 {
  checkMN(m, n, 'spheroidalAngular');
  if (!Number.isFinite(eta) || eta < -1 || eta > 1) {
    throw new Error('spheroidalAngular: eta must lie in [-1, 1]');
  }
  if (Number.isNaN(c)) return NaN;
  if (c === 0) return ferrersP(n, m, eta);
  const x = Math.abs(eta);
  const parity = eta < 0 && (n - m) % 2 === 1 ? -1 : 1;
  const front = (m % 2 === 0 ? 1 : -1) * oddFactorial(m) * Math.pow((1 - x) * (1 + x), m / 2);
  return parity * front * spheroidalAngularFactor(spheroidalMode(m, n, c), x);
}

/**
 * The continuation of the angular function `S_mn(c, x)` to `x = ξ ≥ 1`, which satisfies the radial
 * equation: `(ξ² − 1)^(m/2)` in the place of `(-1)^m (1 − x²)^(m/2)`, and the scale of
 * {@link spheroidalAngular}. `c = 0` gives the Legendre function `P_n^m(ξ)`.
 *
 * It is a multiple of the radial function of the first kind {@link proRad1}, which has the scale
 * `j_n(c ξ)` at infinity.
 */
export function spheroidalRadial(m: number, n: number, c: f64, xi: f64): f64 {
  checkMN(m, n, 'spheroidalRadial');
  if (!Number.isFinite(xi) || xi < 1) {
    throw new Error('spheroidalRadial: xi must be ≥ 1');
  }
  if (Number.isNaN(c)) return NaN;
  if (c === 0) return ferrersPContinued(n, m, xi);
  const { value } = spheroidalContinuedFactor(spheroidalMode(m, n, c), xi);
  return oddFactorial(m) * Math.pow((xi - 1) * (xi + 1), m / 2) * value;
}

function ferrersPContinued(n: number, m: number, x: f64): f64 {
  const somx2 = x * x >= 1 ? Math.sqrt(x * x - 1) : Math.sqrt(1 - x * x);
  let pmm = 1;
  if (m > 0) {
    let fact = 1;
    for (let i = 1; i <= m; i += 1) {
      pmm *= fact * somx2; // real continuation, drop the Ferrers (−1)^m
      fact += 2;
    }
  }
  if (n === m) return pmm;
  let pmmp1 = x * (2 * m + 1) * pmm;
  if (n === m + 1) return pmmp1;
  let pnn = pmmp1;
  for (let nn = m + 2; nn <= n; nn += 1) {
    pnn = ((2 * nn - 1) * x * pmmp1 - (nn + m - 1) * pmm) / (nn - m);
    pmm = pmmp1;
    pmmp1 = pnn;
  }
  return pnn;
}

/** Derivative `d/dx ferrersPContinued(n, m, x)` for `x > 1` via `(x^2 - 1) P'_n^m = n x P_n^m - (n + m) P_{n-1}^m`. */
function ferrersPContinuedDeriv(n: number, m: number, x: f64): f64 {
  if (x === 1) {
    if (m === 0) return (n * (n + 1)) / 2;
    if (m === 1) return Infinity;
    if (m === 2) return ((n - 1) * n * (n + 1) * (n + 2)) / 4;
    return 0;
  }
  const p = ferrersPContinued(n, m, x);
  const prev = n - 1 >= m ? ferrersPContinued(n - 1, m, x) : 0;
  return (n * x * p - (n + m) * prev) / (x * x - 1);
}

/**
 * Derivative `d/dxi spheroidalRadial(m, n, c, xi)` with respect to `xi >= 1`.
 */
export function spheroidalRadialPrime(m: number, n: number, c: f64, xi: f64): f64 {
  checkMN(m, n, 'spheroidalRadialPrime');
  if (Number.isNaN(c) || Number.isNaN(xi)) return NaN;
  if (!Number.isFinite(xi) || xi < 1) {
    throw new Error('spheroidalRadialPrime: xi must be >= 1');
  }
  if (c === 0) return ferrersPContinuedDeriv(n, m, xi);
  const g = spheroidalContinuedFactor(spheroidalMode(m, n, c), xi);
  return oddFactorial(m) * slopeWithFront(m, xi, g);
}

/** The derivative of `(xi^2 - 1)^(m/2) g(xi)`. */
function slopeWithFront(m: number, xi: f64, g: { value: f64; slope: f64 }): f64 {
  if (m === 0) return g.slope;
  if (xi === 1) return m === 1 ? g.value * Infinity : m === 2 ? 2 * g.value : 0;
  const square = (xi - 1) * (xi + 1);
  return Math.pow(square, m / 2) * (g.slope + (m * xi * g.value) / square);
}

/**
 * Prolate spheroidal radial function of the first kind and its derivative
 * `[R_mn^(1)(c, xi), R'_mn^(1)(c, xi)]`, normalized to match `scipy.special.pro_rad1`
 * by the spherical-Bessel expansion (DLMF §30.11.1). Where that sum cancels (a large `c`), the
 * equation is integrated from `xi = 1` and scaled by its asymptotic amplitude.
 */
export function proRad1(m: number, n: number, c: f64, xi: f64): [f64, f64] {
  checkMN(m, n, 'proRad1');
  if (Number.isNaN(c) || Number.isNaN(xi)) return [NaN, NaN];
  if (!Number.isFinite(c) || !Number.isFinite(xi) || xi < 1) {
    throw new Error('proRad1: c must be finite and xi must be >= 1');
  }
  if (c === 0) {
    return n === 0 ? [1, 0] : [0, 0];
  }
  const h = spheroidalRadialFactor(spheroidalMode(m, n, Math.abs(c)), xi);
  // j_n(-x) = (-1)^n j_n(x)
  const parity = c < 0 && n % 2 === 1 ? -1 : 1;
  const value = Math.pow((xi - 1) * (xi + 1), m / 2) * h.value;
  return [parity * value, parity * slopeWithFront(m, xi, h)];
}
