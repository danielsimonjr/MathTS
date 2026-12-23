/**
 * Lommel functions (Wolfram `LommelS1`, `LommelS2`, `LommelT1`, `LommelT2`) for a positive real
 * argument (#1631), and the modified Fresnel integrals of `scipy.special`.
 *
 * `LommelS1` and `LommelS2` are `s_{μ,ν}(z)` and `S_{μ,ν}(z)` of DLMF §11.9, solutions of
 * `z² w'' + z w' + (z² - ν²) w = z^{μ+1}`. `LommelT1` and `LommelT2` are the corresponding solutions of
 * the modified equation `z² w'' + z w' - (z² + ν²) w = z^{μ+1}`: `T1` is its power series solution, and
 * `T2` is the solution without exponential growth.
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import {
  besselIeScalar,
  besselJScalar,
  besselKeScalar,
  besselYScalar,
  lgammaScalar,
  wofzCx,
} from '@danielsimonjr/mathts-core/special';
import { fromFixed, magnitudeBits, toFixedPoint } from '../extended-precision/fixed-point.js';
import { GAUSS_16_NODES, GAUSS_16_WEIGHTS } from '../gauss-legendre-16.js';
import { requireNumber } from '../special-args.js';
import { rgamma } from '../gamma-zeta/stable-scalars.js';
import {
  integrateLinearOde,
  type PolynomialOde,
  type ValueAndSlope,
} from './taylor-ode-stepper.js';

// =============================================================================
// Power series in exact fixed-point arithmetic
// =============================================================================

/**
 * `Σ_{k>=0} sign^k z^{2k+2} / Π_{j=0..k} ((μ+1+2j)² - ν²)`, DLMF 11.9.3 without the factor `z^{μ-1}`.
 * The precision grows until the sum keeps 64 bits after its cancellation. A zero factor gives NaN.
 */
function lommelSeries(mu: number, nu: number, z: number, sign: 1 | -1): number {
  for (let bits = 256; bits <= 1 << 15; bits *= 2) {
    const one = 1n << BigInt(bits);
    const shift = BigInt(bits);
    const zf = toFixedPoint(z, bits);
    const z2 = (zf * zf) >> shift;
    const muf = toFixedPoint(mu, bits) + one;
    const nuf = toFixedPoint(nu, bits);
    let term = one;
    let sum = 0n;
    let largest = 0;
    for (let k = 0; k < 100000; k++) {
      const base = muf + ((2n * BigInt(k)) << shift);
      const factor = ((base - nuf) * (base + nuf)) >> shift;
      if (factor === 0n) return NaN;
      term = (term * z2) / factor;
      if (k > 0 && sign < 0) term = -term;
      sum += term;
      largest = Math.max(largest, magnitudeBits(term));
      if (2 * k + 1 + mu > nu && 2 * k > z && magnitudeBits(term) <= 2) break;
    }
    if (magnitudeBits(sum) >= 80 && largest > 0) return fromFixed(sum, bits);
  }
  return NaN;
}

// =============================================================================
// Large-argument expansion
// =============================================================================

/** Sum of `Σ_k sign^k a_k z^{-2k}`, with `a_k = Π_{j=1..k} ((μ+1-2j)² - ν²)`, and its derivative. */
interface Asymptotic {
  /** The sum. */
  s: number;
  /** `Σ_k (μ-1-2k) · term_k`, that is `z/z^{μ-1} · d/dz (z^{μ-1} sum)`. */
  d: number;
  /** Relative size of the first neglected term. */
  error: number;
}

function lommelAsymptotic(mu: number, nu: number, z: number, sign: 1 | -1): Asymptotic {
  let term = 1;
  let s = 1;
  let d = mu - 1;
  let error = 1;
  const z2 = z * z;
  for (let k = 1; k < 400; k++) {
    const m = mu + 1 - 2 * k;
    const next = (term * sign * ((m - nu) * (m + nu))) / z2;
    if (next === 0) return { s, d, error: 0 };
    // The terms may rise first (large |μ| or |ν|); they diverge after the smallest one.
    if (Math.abs(next) >= Math.abs(term) && Math.abs(m) > Math.abs(nu) && m < 0) break;
    term = next;
    s += term;
    d += (m - 2) * term;
    error = Math.abs(term / s);
    if (error < 1e-18) break;
  }
  return { s, d, error };
}

/** Largest neglected term accepted from the large-argument expansion. */
const ASYMPTOTIC_TOLERANCE = 2e-17;

// =============================================================================
// Coefficients of the homogeneous part
// =============================================================================

/** `2^{μ-1} Γ((μ-ν+1)/2) Γ((μ+ν+1)/2)`. */
function homogeneousFactor(mu: number, nu: number): number {
  const a = (mu - nu + 1) / 2;
  const b = (mu + nu + 1) / 2;
  const direct = 2 ** (mu - 1) / (rgamma(a) * rgamma(b));
  if (Number.isFinite(direct) && direct !== 0) return direct;
  if (a > 0 && b > 0) return Math.exp((mu - 1) * Math.LN2 + lgammaScalar(a) + lgammaScalar(b));
  return direct;
}

/** `sin(π x / 2)` and `cos(π x / 2)`, exact at the integers. */
function quarterTurns(x: number): [number, number] {
  const n = Math.round(x);
  const t = ((x - n) * Math.PI) / 2;
  const s = Math.sin(t);
  const c = Math.cos(t);
  switch (((n % 4) + 4) % 4) {
    case 0:
      return [s, c];
    case 1:
      return [c, -s];
    case 2:
      return [-s, -c];
    default:
      return [-c, s];
  }
}

/** `S_{μ,ν}(z) - s_{μ,ν}(z)` (DLMF 11.9.5). */
function lommelHomogeneous(mu: number, nu: number, z: number): number {
  const [s, c] = quarterTurns(mu - nu);
  const j = s === 0 ? 0 : s * besselJScalar(nu, z);
  const y = c === 0 ? 0 : c * besselYScalar(nu, z);
  return homogeneousFactor(mu, nu) * (j - y);
}

/** True when `μ+ν` or `μ-ν` is a negative odd integer, where `s_{μ,ν}` and `T1` have a pole. */
function isPole(mu: number, nu: number): boolean {
  for (const x of [mu + nu, mu - nu]) {
    if (x < 0 && Number.isInteger(x) && Math.abs(x % 2) === 1) return true;
  }
  return false;
}

/** Check the arguments; returns true when one is NaN. */
function checkLommel(fn: string, mu: number, nu: number, z: number): boolean {
  requireNumber(fn, 'mu', mu);
  requireNumber(fn, 'nu', nu);
  requireNumber(fn, 'z', z);
  if (Number.isNaN(mu) || Number.isNaN(nu) || Number.isNaN(z)) return true;
  if (!Number.isFinite(mu) || !Number.isFinite(nu)) {
    throw new RangeError(`${fn}: mu and nu must be finite, got ${mu} and ${nu}`);
  }
  if (!(z > 0) || z === Infinity) {
    throw new RangeError(`${fn}: z must be a finite positive number, got ${z}`);
  }
  return false;
}

// =============================================================================
// LommelS1, LommelS2
// =============================================================================

function lommelS2Kernel(mu: number, nu: number, z: number): number {
  const far = lommelAsymptotic(mu, nu, z, -1);
  if (far.error <= ASYMPTOTIC_TOLERANCE) return z ** (mu - 1) * far.s;
  if (!isPole(mu, nu)) {
    // s + homogeneous part, unless the two cancel or a pole is near.
    const s1 = z ** (mu - 1) * lommelSeries(mu, nu, z, -1);
    const h = lommelHomogeneous(mu, nu, z);
    const sum = s1 + h;
    if (Number.isFinite(sum) && Math.abs(s1) + Math.abs(h) < 16 * Math.abs(sum)) return sum;
  }
  // Inwards from the large-argument expansion.
  let start = Math.max(20, Math.abs(nu) + Math.abs(mu));
  let expansion = lommelAsymptotic(mu, nu, start, -1);
  while (expansion.error > ASYMPTOTIC_TOLERANCE) {
    start *= 1.15;
    expansion = lommelAsymptotic(mu, nu, start, -1);
  }
  const power = start ** (mu - 1);
  const initial: ValueAndSlope = [power * expansion.s, (power / start) * expansion.d];
  const ode: PolynomialOde = {
    p: [0, 0, 1],
    q: [0, 1],
    r: [-nu * nu, 0, 1],
    forcing(x0, h, count) {
      const c = new Float64Array(count);
      c[0] = x0 ** (mu + 1);
      for (let k = 1; k < count; k++) c[k] = (c[k - 1] * (mu + 2 - k) * h) / (k * x0);
      return c;
    },
  };
  return integrateLinearOde(ode, start, initial, z, (x) => Math.min(0.3 * x, 2))[0];
}

/**
 * Lommel function `s_{μ,ν}(z)` (Wolfram `LommelS1`), the solution of
 * `z² w'' + z w' + (z² - ν²) w = z^{μ+1}` given by `z^{μ+1}/((μ+1)²-ν²) · 1F2(1; (μ-ν+3)/2, (μ+ν+3)/2; -z²/4)`.
 *
 * @param mu - Order `μ`
 * @param nu - Order `ν` (the function is even in it)
 * @param z - Finite positive real argument
 * @returns The value; `NaN` at a pole (`μ+ν` or `μ-ν` a negative odd integer)
 *
 * @example
 * LommelS1(1, 0, 2) // 0.7761092208587643 (= 1 - J0(2))
 */
export function LommelS1(mu: number, nu: number, z: number): number {
  if (checkLommel('LommelS1', mu, nu, z) || isPole(mu, nu)) return NaN;
  const order = Math.abs(nu);
  if (z > 500 && order < z / 2)
    return lommelS2Kernel(mu, order, z) - lommelHomogeneous(mu, order, z);
  return z ** (mu - 1) * lommelSeries(mu, order, z, -1);
}

/**
 * Lommel function `S_{μ,ν}(z)` (Wolfram `LommelS2`), the solution of
 * `z² w'' + z w' + (z² - ν²) w = z^{μ+1}` with the expansion `S ~ z^{μ-1}` for a large `z`
 * (DLMF 11.9.5). It stays finite where `LommelS1` has a pole.
 *
 * @param mu - Order `μ`
 * @param nu - Order `ν` (the function is even in it)
 * @param z - Finite positive real argument
 *
 * @example
 * LommelS2(1, 0, 2) // 1
 */
export function LommelS2(mu: number, nu: number, z: number): number {
  if (checkLommel('LommelS2', mu, nu, z)) return NaN;
  return lommelS2Kernel(mu, Math.abs(nu), z);
}

// =============================================================================
// LommelT1, LommelT2
// =============================================================================

/**
 * Modified Lommel function (Wolfram `LommelT1`), the power series solution
 * `z^{μ+1}/((μ+1)²-ν²) · 1F2(1; (μ-ν+3)/2, (μ+ν+3)/2; z²/4)` of `z² w'' + z w' - (z² + ν²) w = z^{μ+1}`.
 *
 * @param mu - Order `μ`
 * @param nu - Order `ν` (the function is even in it)
 * @param z - Finite positive real argument
 * @returns The value; `NaN` at a pole (`μ+ν` or `μ-ν` a negative odd integer)
 *
 * @example
 * LommelT1(1, 0, 2) // 1.2795853023360673 (= I0(2) - 1)
 */
export function LommelT1(mu: number, nu: number, z: number): number {
  if (checkLommel('LommelT1', mu, nu, z) || isPole(mu, nu)) return NaN;
  if (z > 5000) return Infinity;
  return z ** (mu - 1) * lommelSeries(mu, Math.abs(nu), z, 1);
}

/** `e^z ∫_z^∞ K_ν(t) t^μ dt` by composite Gauss–Legendre; every term is positive. */
function besselKTail(mu: number, nu: number, z: number): number {
  let total = 0;
  let from = z;
  for (let panel = 0; panel < 400; panel++) {
    const half = Math.min(0.25 * from, 1.5);
    const mid = from + half;
    let part = 0;
    for (let i = 0; i < GAUSS_16_NODES.length; i++) {
      for (const t of [mid - half * GAUSS_16_NODES[i], mid + half * GAUSS_16_NODES[i]]) {
        part += GAUSS_16_WEIGHTS[i] * besselKeScalar(nu, t) * Math.exp(z - t) * t ** mu;
      }
    }
    part *= half;
    total += part;
    from += 2 * half;
    if (part < 1e-18 * total && from > mu) break;
  }
  return total;
}

/** `∫_0^z I_ν(t) t^μ dt` by its positive power series, for `μ + ν > -1`. */
function besselIHead(mu: number, nu: number, z: number): number {
  const s = mu + nu + 1;
  const q = (z * z) / 4;
  let term = Math.exp(nu * Math.log(z / 2) - lgammaScalar(nu + 1));
  let sum = term / s;
  for (let k = 1; k < 10000; k++) {
    term *= q / (k * (nu + k));
    const add = term / (s + 2 * k);
    sum += add;
    if (add < 1e-18 * sum) break;
  }
  return z ** (mu + 1) * sum;
}

function lommelT2Kernel(mu: number, nu: number, z: number): number {
  const far = lommelAsymptotic(mu, nu, z, 1);
  if (far.error <= ASYMPTOTIC_TOLERANCE) return -(z ** (mu - 1)) * far.s;
  if (mu + nu > -1) {
    // Variation of parameters: -T2 = I_ν(z) ∫_z^∞ K_ν t^μ dt + K_ν(z) ∫_0^z I_ν t^μ dt.
    const outer = besselIeScalar(nu, z) * besselKTail(mu, nu, z);
    const inner = besselKeScalar(nu, z) * Math.exp(-z) * besselIHead(mu, nu, z);
    return -(outer + inner);
  }
  // T_{μ+2} = ((μ+1)² - ν²) T_μ - z^{μ+1}, downwards in μ.
  const factor = (mu + 1 - nu) * (mu + 1 + nu);
  if (Math.abs(mu + 1 + nu) > 0.02 && Math.abs(mu + 1 - nu) > 0.02) {
    return (lommelT2Kernel(mu + 2, nu, z) + z ** (mu + 1)) / factor;
  }
  // T2 is analytic in μ across the zero of the factor: interpolate in 16 Chebyshev points.
  const size = 16;
  let numerator = 0;
  let denominator = 0;
  for (let k = 0; k < size; k++) {
    const angle = ((2 * k + 1) * Math.PI) / (2 * size);
    const node = 0.5 * Math.cos(angle);
    const weight = ((k % 2 === 0 ? 1 : -1) * Math.sin(angle)) / -node;
    numerator += weight * lommelT2Kernel(mu + node, nu, z);
    denominator += weight;
  }
  return numerator / denominator;
}

/**
 * Modified Lommel function (Wolfram `LommelT2`), the solution of
 * `z² w'' + z w' - (z² + ν²) w = z^{μ+1}` that behaves as `-z^{μ-1}` for a large `z`:
 * `T1(μ, ν, z) - 2^{μ-1} Γ((μ-ν+1)/2) Γ((μ+ν+1)/2) I_ν(z)`. It extends the modified Struve function
 * `M_ν = L_ν - I_ν` (DLMF 11.2.6), which is the case `μ = ν`.
 *
 * @param mu - Order `μ`
 * @param nu - Order `ν` (the function is even in it)
 * @param z - Finite positive real argument
 *
 * @example
 * LommelT2(1, 0, 2) // -1
 */
export function LommelT2(mu: number, nu: number, z: number): number {
  if (checkLommel('LommelT2', mu, nu, z)) return NaN;
  return lommelT2Kernel(mu, Math.abs(nu), z);
}

// =============================================================================
// Modified Fresnel integrals
// =============================================================================

/** `[F₊(x), K₊(x)]` of the modified Fresnel integrals. */
function modifiedFresnelPlus(x: number): [Complex, Complex] {
  // K₊(x) = w(e^{iπ/4} x) / 2 with the Faddeeva function w; F₊ = √π e^{i(x² + π/4)} K₊.
  const w = wofzCx({ re: x * Math.SQRT1_2, im: x * Math.SQRT1_2 });
  const k = new Complex(w.re / 2, w.im / 2);
  const phase = x * x;
  const c = (Math.cos(phase) - Math.sin(phase)) * Math.SQRT1_2;
  const s = (Math.cos(phase) + Math.sin(phase)) * Math.SQRT1_2;
  const root = Math.sqrt(Math.PI);
  return [new Complex(root * (c * k.re - s * k.im), root * (c * k.im + s * k.re)), k];
}

/** Values of the modified Fresnel integrals at the infinite arguments. */
function modifiedFresnelLimit(x: number): [Complex, Complex] {
  if (x === Infinity) return [new Complex(0, 0), new Complex(0, 0)];
  if (x === -Infinity) {
    // F₊(-∞) = √π e^{iπ/4}; K₊ has no limit there.
    const v = Math.sqrt(Math.PI / 2);
    return [new Complex(v, v), new Complex(NaN, NaN)];
  }
  return [new Complex(NaN, NaN), new Complex(NaN, NaN)];
}

/**
 * Modified Fresnel integrals with the positive sign (`scipy.special.modfresnelp`):
 * `F₊(x) = ∫_x^∞ e^{i t²} dt` and `K₊(x) = e^{-i(x² + π/4)} F₊(x) / √π`.
 *
 * @param x - Real argument
 * @returns `[F₊, K₊]`
 *
 * @example
 * modfresnelp(0) // [0.6266570686577501 + 0.6266570686577501i, 0.5]
 */
export function modfresnelp(x: number): [Complex, Complex] {
  requireNumber('modfresnelp', 'x', x);
  return Number.isFinite(x) ? modifiedFresnelPlus(x) : modifiedFresnelLimit(x);
}

/**
 * Modified Fresnel integrals with the negative sign (`scipy.special.modfresnelm`):
 * `F₋(x) = ∫_x^∞ e^{-i t²} dt` and `K₋(x) = e^{i(x² + π/4)} F₋(x) / √π`.
 *
 * @param x - Real argument
 * @returns `[F₋, K₋]`, the complex conjugates of the values of {@link modfresnelp}
 *
 * @example
 * modfresnelm(0) // [0.6266570686577501 - 0.6266570686577501i, 0.5]
 */
export function modfresnelm(x: number): [Complex, Complex] {
  requireNumber('modfresnelm', 'x', x);
  const [f, k] = Number.isFinite(x) ? modifiedFresnelPlus(x) : modifiedFresnelLimit(x);
  return [new Complex(f.re, -f.im), new Complex(k.re, -k.im)];
}
