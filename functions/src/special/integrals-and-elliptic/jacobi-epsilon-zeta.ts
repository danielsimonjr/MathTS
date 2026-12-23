/**
 * Jacobi's epsilon function, the two forms of the Jacobi zeta function, and Klein's absolute
 * invariant (Wolfram Language `JacobiEpsilon`, `JacobiZN`, `JacobiZeta`, `KleinInvariantJ`).
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import {
  cxAdd,
  cxDiv,
  cxExp,
  cxMul,
  cxScale,
  ellipticECompleteScalar,
  ellipticKECx,
  ellipticKScalar,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { carlsonRJ } from '../../typed/special.js';
import { fromCx, realArgument, toCx } from '../elementwise-args.js';
import { jacobiZeta } from './jacobi-elliptic.js';

/** `ε(u | m)` for `m <= 1`, as the periodic part `Z` plus the linear part `u E/K`. */
function epsilonBelowOne(u: number, m: number): number {
  if (m === 1) return Math.tanh(u);
  return jacobiZeta(u, m) + (u * ellipticECompleteScalar(m)) / ellipticKScalar(m);
}

/**
 * Jacobi's epsilon function `ε(u | m) = ∫_0^u dn²(t | m) dt` (Wolfram `JacobiEpsilon`, DLMF
 * 22.16.14). For `|u| <= K(m)` this is `E(am(u | m) | m)`.
 *
 * @param u - Real argument
 * @param m - Real parameter `m = k²`; `m > 1` uses the reciprocal-modulus transformation
 * @returns `ε(u | m)`
 * @example
 * JacobiEpsilon(0.5, 0.3) // 0.4882697476422407
 */
export function JacobiEpsilon(u: number, m: number): number {
  const x = realArgument('JacobiEpsilon', 'u', u);
  const p = realArgument('JacobiEpsilon', 'm', m);
  if (Number.isNaN(x) || !Number.isFinite(p)) return NaN;
  if (x === 0) return 0;
  if (!Number.isFinite(x)) return p === 1 ? Math.sign(x) : x;
  if (p <= 1) return epsilonBelowOne(x, p);
  // dn(u | m) = cn(k u | 1/m), and (1/m) sn² + cn² gives the integral of cn² from ε(· | 1/m).
  const k = Math.sqrt(p);
  return k * epsilonBelowOne(k * x, 1 / p) - (p - 1) * x;
}

/**
 * Jacobi zeta function of the argument `u`, `zn(u | m) = ε(u | m) - u E(m)/K(m)` (Wolfram
 * `JacobiZN`). For `m <= 1` it is the same function as MATLAB's {@link jacobiZeta}.
 *
 * @param u - Real argument
 * @param m - Real parameter `m = k²`
 * @returns A number for `m <= 1`; a `Complex` for `m > 1`, where `K(m)` and `E(m)` are complex
 * @example
 * JacobiZN(0.5, 0.3) // 0.0666080512158658
 */
export function JacobiZN(u: number, m: number): number | Complex {
  const x = realArgument('JacobiZN', 'u', u);
  const p = realArgument('JacobiZN', 'm', m);
  if (!(p > 1) || !Number.isFinite(p)) return Number.isFinite(p) ? jacobiZeta(x, p) : NaN;
  const [kc, ec] = ellipticKECx({ re: p, im: 0 });
  const ratio = cxDiv(ec, kc);
  return new Complex(JacobiEpsilon(x, p) - x * ratio.re, -x * ratio.im);
}

/**
 * Jacobi zeta function of the amplitude `φ`, `Z(φ | m) = E(φ | m) - F(φ | m) E(m)/K(m)` (Wolfram
 * `JacobiZeta`).
 *
 * The first argument is an angle. {@link jacobiZeta} (MATLAB) and {@link JacobiZN} take the
 * argument `u = F(φ | m)` instead: `JacobiZeta(jacobiAM(u, m), m) = jacobiZeta(u, m)`.
 *
 * Computed as `(m/(3K)) sin φ cos φ √(1 - m sin²φ) R_J(0, 1-m, 1, 1 - m sin²φ)`, which has no
 * cancellation. The function has period π in `φ`; at `m = 1` it is `sin φ` for `|φ| <= π/2`.
 *
 * @param phi - Amplitude in radians
 * @param m - Real parameter `m = k² <= 1`
 * @returns `Z(φ | m)`
 * @throws RangeError if `m > 1`
 * @example
 * JacobiZeta(0.5, 0.3) // 0.067151263917665
 */
export function JacobiZeta(phi: number, m: number): number {
  const p = realArgument('JacobiZeta', 'phi', phi);
  const k2 = realArgument('JacobiZeta', 'm', m);
  if (Number.isNaN(k2) || !Number.isFinite(p)) return NaN;
  if (k2 > 1) throw new RangeError(`JacobiZeta: m must be at most 1, got ${k2}`);
  if (k2 === -Infinity) return NaN;
  const s = Math.sin(p);
  const c = Math.cos(p);
  if (k2 === 1) return c < 0 ? -s : s;
  if (k2 === 0 || s === 0) return 0;
  // cos²φ + (1 - m) sin²φ = 1 - m sin²φ without cancellation near m = 1
  const delta = c * c + (1 - k2) * s * s;
  const rj = carlsonRJ(0, 1 - k2, 1, delta) as number;
  return (k2 * s * c * Math.sqrt(delta) * rj) / (3 * ellipticKScalar(k2));
}

/**
 * Klein's absolute invariant `J(τ) = j(τ)/1728` (Wolfram `KleinInvariantJ`), normalised so that
 * `J(i) = 1` and `J(e^{2πi/3}) = 0`.
 *
 * `τ` is moved to the fundamental domain with `τ → τ + 1` and `τ → -1/τ`. There
 * `J = E_4³/(1728 Δ)` with the Lambert series of `E_4` and the product of `Δ` in
 * `q = e^{2πiτ}`, `|q| < 0.0044`.
 *
 * @param tau - Half-period ratio, a `Complex` with a positive imaginary part
 * @returns `J(τ)`; about `e^{-2πiτ}/1728` for a large imaginary part, so it overflows above 114
 * @throws RangeError if the imaginary part is not positive (the real axis is a natural boundary)
 * @example
 * KleinInvariantJ(new Complex(0, 2)) // 166.375 + 0i
 */
export function KleinInvariantJ(tau: Complex): Complex {
  let t: Cx = toCx('KleinInvariantJ', 'tau', tau);
  if (Number.isNaN(t.re) || Number.isNaN(t.im)) return new Complex(NaN, NaN);
  if (!(t.im > 0) || !Number.isFinite(t.re)) {
    throw new RangeError(
      'KleinInvariantJ: tau must have a finite real and a positive imaginary part'
    );
  }
  for (let i = 0; i < 2000; i++) {
    t = { re: t.re - Math.round(t.re), im: t.im };
    if (t.re * t.re + t.im * t.im >= 1 - 1e-15) break;
    t = cxDiv({ re: -1, im: 0 }, t);
  }
  const angle = 2 * Math.PI * t.re;
  const size = Math.exp(-2 * Math.PI * t.im);
  // On the two lines of symmetry q is real.
  const imag = t.re === 0 || Math.abs(t.re) === 0.5 ? 0 : Math.sin(angle);
  const q: Cx = { re: size * Math.cos(angle), im: size * imag };
  let e4: Cx = { re: 1, im: 0 };
  let product: Cx = { re: 1, im: 0 };
  let power: Cx = { re: 1, im: 0 };
  for (let n = 1; n <= 12; n++) {
    power = cxMul(power, q);
    const oneMinus: Cx = { re: 1 - power.re, im: -power.im };
    e4 = cxAdd(e4, cxScale(cxDiv(power, oneMinus), 240 * n * n * n));
    product = cxMul(product, oneMinus);
  }
  // Δ = q Π (1 - q^n)^24; the factor 1/q is applied through the exponential to delay underflow.
  let p = product;
  for (let i = 0; i < 3; i++) p = cxMul(p, p);
  const p24 = cxMul(cxMul(p, p), p);
  const inverseQ = cxExp({ re: 2 * Math.PI * t.im, im: imag === 0 ? 0 : -angle });
  const sign = imag === 0 && Math.abs(t.re) === 0.5 ? -1 : 1;
  const cube = cxMul(cxMul(e4, e4), e4);
  return fromCx(cxScale(cxMul(cxDiv(cube, p24), inverseQ), sign / 1728));
}
