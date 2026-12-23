/**
 * Mathieu functions beyond `ce_n` and `se_n` (#1631): the Fourier coefficients `mathieuEvenCoef` and
 * `mathieuOddCoef`, the modified functions `mathieuModcem1/2` and `mathieuModsem1/2` of `scipy.special`,
 * the characteristic exponent and the derivatives of the Mathieu functions of a general
 * characteristic value (Wolfram `MathieuCharacteristicExponent`, `MathieuCPrime`, `MathieuSPrime`).
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  cxAbs,
  cxAdd,
  cxCos,
  cxDiv,
  cxMul,
  cxScale,
  cxSin,
  cxSqrt,
  cxSub,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { assertLoopOrder } from '../../shared/limits.js';
import { readScalar, requireInteger, requireNumber } from '../special-args.js';
import { classOf, mathieuA, mathieuB, solveMode } from '../wave-and-other/mathieu.js';
import { carryWave, outgoingWave, regularSolution } from './singular-wave-equation.js';
import {
  integrateLinearOde,
  type PolynomialOde,
  type ValueAndSlope,
} from './taylor-ode-stepper.js';

// =============================================================================
// Fourier coefficients
// =============================================================================

/** Highest order of the periodic Mathieu functions. */
const MAX_ORDER = 99;

function coefficients(fn: string, sine: boolean, m: number, q: number): number[] {
  requireInteger(fn, 'm', m, sine ? 1 : 0);
  requireNumber(fn, 'q', q);
  assertLoopOrder(fn, 'm', m, MAX_ORDER);
  if (Number.isNaN(q)) return [NaN];
  if (!(q >= 0) || q === Infinity) {
    throw new RangeError(`${fn}: q must be finite and >= 0, got ${q}`);
  }
  const mode = classOf(sine, m);
  const { coeffs } = solveMode(fn, mode.cls, m, mode.m, q);
  // The eigenvector has rounding noise behind its last significant coefficient.
  let last = coeffs.length - 1;
  while (last > mode.m && Math.abs(coeffs[last]) < 1e-17) last--;
  return Array.from(coeffs.subarray(0, last + 1));
}

/**
 * Fourier coefficients of the even Mathieu function `ce_m(z, q)` (`scipy.special.mathieu_even_coef`):
 * `A_0, A_2, A_4, …` for an even `m` and `A_1, A_3, …` for an odd one, with
 * `ce_m(z, q) = Σ A_k cos(k z)`.
 *
 * @param m - Order, an integer from 0 to 99
 * @param q - Parameter, `q >= 0`
 * @returns The coefficients up to the last one of at least `1e-17` in magnitude
 *
 * @example
 * mathieuEvenCoef(2, 0) // [0, 1]
 */
export function mathieuEvenCoef(m: number, q: number): number[] {
  return coefficients('mathieuEvenCoef', false, m, q);
}

/**
 * Fourier coefficients of the odd Mathieu function `se_m(z, q)` (`scipy.special.mathieu_odd_coef`):
 * `B_2, B_4, …` for an even `m` and `B_1, B_3, …` for an odd one, with `se_m(z, q) = Σ B_k sin(k z)`.
 *
 * @param m - Order, an integer from 1 to 99
 * @param q - Parameter, `q >= 0`
 * @returns The coefficients up to the last one of at least `1e-17` in magnitude
 *
 * @example
 * mathieuOddCoef(1, 0) // [1]
 */
export function mathieuOddCoef(m: number, q: number): number[] {
  return coefficients('mathieuOddCoef', true, m, q);
}

// =============================================================================
// Modified (radial) functions
// =============================================================================

/** Largest phase `2√q cosh x`: above it the phase keeps fewer than 6 correct digits. */
const MAX_PHASE = 1e10;

/**
 * Modified Mathieu function of the characteristic value `a`, `y'' = (a - 2q cosh 2x) y`. In
 * `t = cosh x` its even solution solves the mode equation with `m = -1/2`, and `sinh x` times the
 * solution with `m = 1/2` is its odd one. The function of the third kind is
 * `~ √(2/(π c t)) e^{i(c t - nπ/2 - π/4)}` with `c = 2√q` (DLMF 28.20.15).
 */
function modified(
  fn: string,
  odd: boolean,
  kind: 1 | 2,
  n: number,
  q: number,
  x: number
): ValueAndSlope {
  requireInteger(fn, 'm', n, odd ? 1 : 0);
  requireNumber(fn, 'q', q);
  requireNumber(fn, 'x', x);
  assertLoopOrder(fn, 'm', n, MAX_ORDER);
  if (Number.isNaN(q) || Number.isNaN(x)) return [NaN, NaN];
  if (!(q > 0) || q === Infinity) {
    throw new RangeError(`${fn}: q must be finite and > 0, got ${q}`);
  }
  const c = 2 * Math.sqrt(q);
  const t = Math.cosh(x);
  if (!(c * t <= MAX_PHASE)) {
    throw new RangeError(`${fn}: 2 sqrt(q) cosh(x) must be at most ${MAX_PHASE}, got ${c * t}`);
  }
  const a = odd ? mathieuB(n, q) : mathieuA(n, q);
  const k = 4 * q;
  const big = a + 2 * q;
  const ax = Math.abs(x);
  const sinh = Math.sinh(ax);

  /** The solution `E` with `E(0) = 1, E'(0) = 0` at `u = cosh x`. */
  const even = (u: number, s: number): ValueAndSlope => {
    const [y, dy] = regularSolution(k, -0.5, big - 0.25, u);
    return [y, s * dy];
  };
  /** The solution `O` with `O(0) = 0, O'(0) = 1`. */
  const oddSolution = (u: number, s: number): ValueAndSlope => {
    const [y, dy] = regularSolution(k, 0.5, big - 0.25, u);
    return [s * y, u * y + s * s * dy];
  };

  // Both kinds come from the even form in t: the odd functions solve the same equation in x.
  const angle = ((2 * n + 1) * Math.PI) / 4;
  const size = Math.sqrt(2 / (Math.PI * c));
  const lead: Cx = { re: size * Math.cos(angle), im: -size * Math.sin(angle) };
  const wave = outgoingWave(1, -0.5, c, big - 0.25, lead, t);
  const slopeFactor = Math.sqrt((wave.x - 1) * (wave.x + 1));
  const inX = ([y, dy]: ValueAndSlope, s: number): ValueAndSlope => [y, s * dy];

  if (kind === 1) {
    let result: ValueAndSlope;
    if (wave.x === t) result = inX(wave.first, sinh);
    else {
      const basis = odd ? oddSolution : even;
      const far = basis(wave.x, slopeFactor);
      const goal = inX(wave.first, slopeFactor);
      const w = 1 / (c * wave.x);
      const factor =
        (far[0] * goal[0] + w * w * far[1] * goal[1]) / (far[0] ** 2 + (w * far[1]) ** 2);
      const near = basis(t, sinh);
      result = [factor * near[0], factor * near[1]];
    }
    // The first kind has the parity of its basis solution.
    if (x >= 0) return result;
    return odd ? [-result[0], result[1]] : [result[0], -result[1]];
  }

  const near = 1.25;
  if (x > 0 && t >= near) {
    return inX(carryWave(1, k, -0.5, big - 0.25, wave.x, wave.second, t), sinh);
  }
  // y = A E + B O, with A and B from the Wronskian E O' - E' O = 1 at a point near 0.
  const s = Math.sqrt((near - 1) * (near + 1));
  const from = wave.x > near ? wave : outgoingWave(1, -0.5, c, big - 0.25, lead, near);
  const y = inX(carryWave(1, k, -0.5, big - 0.25, from.x, from.second, near), s);
  const e = even(near, s);
  const o = oddSolution(near, s);
  const A = y[0] * o[1] - y[1] * o[0];
  const B = e[0] * y[1] - e[1] * y[0];
  const e1 = even(t, sinh);
  const o1 = oddSolution(t, sinh);
  return x >= 0
    ? [A * e1[0] + B * o1[0], A * e1[1] + B * o1[1]]
    : [A * e1[0] - B * o1[0], B * o1[1] - A * e1[1]];
}

/** Replace `-0` by `0`. */
function plusZero([y, slope]: ValueAndSlope): ValueAndSlope {
  return [y + 0, slope + 0];
}

/**
 * Even modified Mathieu function of the first kind and its derivative (`scipy.special.mathieu_modcem1`),
 * `Mc_m^(1)(x, √q)` of DLMF §28.20.
 *
 * `x` is the argument of `y'' = (a - 2q cosh 2x) y`. (The SciPy documentation calls it an angle in
 * degrees, but SciPy evaluates the same function of the same `x`.)
 *
 * @param m - Order, an integer from 0 to 99
 * @param q - Parameter, `q > 0`
 * @param x - Real argument with `2 √q cosh x <= 1e10`
 * @returns `[Mc, Mc']`
 *
 * @example
 * mathieuModcem1(2, 5, 0) // [0.6055822516701012, 0]
 */
export function mathieuModcem1(m: number, q: number, x: number): ValueAndSlope {
  return plusZero(modified('mathieuModcem1', false, 1, m, q, x));
}

/**
 * Even modified Mathieu function of the second kind and its derivative (`scipy.special.mathieu_modcem2`),
 * `Mc_m^(2)(x, √q)` of DLMF §28.20.
 *
 * @param m - Order, an integer from 0 to 99
 * @param q - Parameter, `q > 0`
 * @param x - Real argument with `2 √q cosh x <= 1e10` (see {@link mathieuModcem1})
 * @returns `[Mc, Mc']`
 *
 * @example
 * mathieuModcem2(2, 5, 0) // [-0.2553525162783877, 1.0512523618581646]
 */
export function mathieuModcem2(m: number, q: number, x: number): ValueAndSlope {
  return plusZero(modified('mathieuModcem2', false, 2, m, q, x));
}

/**
 * Odd modified Mathieu function of the first kind and its derivative (`scipy.special.mathieu_modsem1`),
 * `Ms_m^(1)(x, √q)` of DLMF §28.20.
 *
 * @param m - Order, an integer from 1 to 99
 * @param q - Parameter, `q > 0`
 * @param x - Real argument with `2 √q cosh x <= 1e10` (see {@link mathieuModcem1})
 * @returns `[Ms, Ms']`
 *
 * @example
 * mathieuModsem1(2, 5, 0) // [0, 1.2820009121683158]
 */
export function mathieuModsem1(m: number, q: number, x: number): ValueAndSlope {
  return plusZero(modified('mathieuModsem1', true, 1, m, q, x));
}

/**
 * Odd modified Mathieu function of the second kind and its derivative (`scipy.special.mathieu_modsem2`),
 * `Ms_m^(2)(x, √q)` of DLMF §28.20.
 *
 * @param m - Order, an integer from 1 to 99
 * @param q - Parameter, `q > 0`
 * @param x - Real argument with `2 √q cosh x <= 1e10` (see {@link mathieuModcem1})
 * @returns `[Ms, Ms']`
 *
 * @example
 * mathieuModsem2(2, 5, 0) // [-0.49658293244958474, 0.07209591238048307]
 */
export function mathieuModsem2(m: number, q: number, x: number): ValueAndSlope {
  return plusZero(modified('mathieuModsem2', true, 2, m, q, x));
}

// =============================================================================
// Characteristic exponent
// =============================================================================

/** Largest `|a|` and `|q|` of the general functions. */
const MAX_PARAMETER = 1e6;

/** Values at `π/2` of the solutions with `(1, 0)` and `(0, 1)` at 0, and the zeros of the second in `(0, π)`. */
interface HalfPeriod {
  one: ValueAndSlope;
  two: ValueAndSlope;
  zeros: number;
}

function halfPeriod(a: number, q: number): HalfPeriod {
  const ode: PolynomialOde = {
    p: [1],
    q: [],
    r: [],
    // a - 2q cos 2x
    rSeries(x0, h, count) {
      const c = new Float64Array(count);
      const cycle = [Math.cos(2 * x0), -Math.sin(2 * x0), -Math.cos(2 * x0), Math.sin(2 * x0)];
      let scale = 1;
      for (let k = 0; k < count; k++) {
        c[k] = -2 * q * scale * cycle[k % 4];
        scale *= (2 * h) / (k + 1);
      }
      c[0] += a;
      return c;
    },
  };
  const step = Math.min(0.5, 1.5 / Math.sqrt(Math.abs(a) + 2 * q + 1));
  const steps = Math.ceil(Math.PI / 2 / step);
  let one: ValueAndSlope = [1, 0];
  let two: ValueAndSlope = [0, 1];
  let atHalf: HalfPeriod | undefined;
  let zeros = 0;
  for (let i = 0; i < 2 * steps; i++) {
    const from = (i * Math.PI) / 2 / steps;
    const to = ((i + 1) * Math.PI) / 2 / steps;
    const next = integrateLinearOde(ode, from, two, to, () => Infinity);
    if (i > 0 && next[0] > 0 !== two[0] > 0) zeros++;
    two = next;
    if (i < steps) one = integrateLinearOde(ode, from, one, to, () => Infinity);
    if (i === steps - 1) atHalf = { one, two, zeros: 0 };
    // Only the zeros matter in the second half: keep the solution inside the range of a double.
    if (i >= steps && Math.abs(two[0]) + Math.abs(two[1]) > 1e200) {
      two = [two[0] * 1e-200, two[1] * 1e-200];
    }
  }
  return { ...(atHalf as HalfPeriod), zeros };
}

/** The exponent `ν` with `y(z + π) = e^{iπν} y(z)`, unfolded so that it is continuous in `a`. */
function exponent(a: number, q: number): Cx {
  if (q === 0) return a >= 0 ? { re: Math.sqrt(a), im: 0 } : { re: 0, im: Math.sqrt(-a) };
  // ν(a, q) = ν(a, -q). The half-period products give sin² and cos² of πν/2 without cancellation.
  const { one, two, zeros } = halfPeriod(a, Math.abs(q));
  const s2 = -one[1] * two[0];
  const c2 = one[0] * two[1];
  const even = zeros % 2 === 0;
  const inside = even ? s2 : c2;
  if (inside >= 0) {
    // b_n < a_n < a < b_{n+1}: the stable interval (n, n+1) of ν.
    const fraction = (2 / Math.PI) * Math.atan2(Math.sqrt(s2), Math.sqrt(Math.max(0, c2)));
    return { re: even ? zeros + fraction : zeros + 1 - fraction, im: 0 };
  }
  return { re: zeros, im: (2 / Math.PI) * Math.asinh(Math.sqrt(-inside)) };
}

function checkParameters(fn: string, a: number, q: number): boolean {
  requireNumber(fn, 'a', a);
  requireNumber(fn, 'q', q);
  if (Number.isNaN(a) || Number.isNaN(q)) return true;
  if (Math.abs(a) > MAX_PARAMETER || Math.abs(q) > MAX_PARAMETER) {
    throw new RangeError(`${fn}: |a| and |q| must be at most ${MAX_PARAMETER}, got ${a} and ${q}`);
  }
  return false;
}

/** A complex result as a number when its imaginary part is zero. */
function simplify(v: Cx): number | Complex {
  return v.im === 0 ? v.re : new Complex(v.re, v.im);
}

/**
 * Characteristic exponent `ν` of `y'' + (a - 2q cos 2z) y = 0` (Wolfram `MathieuCharacteristicExponent`):
 * the solutions have the form `e^{iνz}` times a function of the period `π`.
 *
 * The exponent is unfolded: it is `√a` at `q = 0` and continuous in `a`. In a stability interval
 * `a_n < a < b_{n+1}` it is a real number in `(n, n+1)`. In an instability interval `b_n < a < a_n` it is
 * `n + iμ`, and below `a_0` it is `iμ`, with `μ > 0`.
 *
 * @param a - Real characteristic value, `|a| <= 1e6`
 * @param q - Real parameter, `|q| <= 1e6`
 *
 * @example
 * mathieuCharacteristicExponent(4, 0) // 2
 */
export function mathieuCharacteristicExponent(a: number, q: number): number | Complex {
  if (checkParameters('mathieuCharacteristicExponent', a, q)) return NaN;
  return simplify(exponent(a, q));
}

// =============================================================================
// General functions C(a, q, z) and S(a, q, z)
// =============================================================================

/** The coefficients of `Σ_k c_k e^{i(ν+2k)z}`, for `k = -reach..reach`. */
interface FloquetSeries {
  nu: Cx;
  reach: number;
  c: Cx[];
}

/**
 * Coefficients from `(a - (ν+2k)²) c_k = q (c_{k-1} + c_{k+1})`: the ratios run inwards from both ends,
 * in which direction they are stable, and join at the index where the recurrence has the smallest
 * residual.
 */
function floquetSeries(a: number, q: number): FloquetSeries {
  const nu = exponent(a, q);
  const reach = Math.ceil(nu.re / 2 + Math.abs(q) ** 0.5 + Math.abs(a) ** 0.5 / 2) + 30;
  const size = 2 * reach + 1;
  const zero: Cx = { re: 0, im: 0 };
  const diagonal: Cx[] = [];
  for (let i = 0; i < size; i++) {
    const h: Cx = { re: nu.re + 2 * (i - reach), im: nu.im };
    diagonal.push(cxSub({ re: a, im: 0 }, cxMul(h, h)));
  }
  const divide = (d: Cx): Cx =>
    cxDiv({ re: q, im: 0 }, d.re === 0 && d.im === 0 ? { re: 1e-300, im: 0 } : d);
  const up = new Array<Cx>(size).fill(zero); // c_{i-1} / c_i
  const down = new Array<Cx>(size).fill(zero); // c_{i+1} / c_i
  for (let i = 1; i < size; i++) {
    up[i] = divide(cxSub(diagonal[i - 1], cxScale(up[i - 1], q)));
  }
  for (let i = size - 2; i >= 0; i--) {
    down[i] = divide(cxSub(diagonal[i + 1], cxScale(down[i + 1], q)));
  }
  let join = reach;
  let best = Infinity;
  for (let i = 0; i < size; i++) {
    const residual = cxAbs(cxSub(diagonal[i], cxScale(cxAdd(up[i], down[i]), q)));
    if (residual < best) {
      best = residual;
      join = i;
    }
  }
  const c = new Array<Cx>(size).fill(zero);
  c[join] = { re: 1, im: 0 };
  for (let i = join; i > 0; i--) c[i - 1] = cxMul(c[i], up[i]);
  for (let i = join; i < size - 1; i++) c[i + 1] = cxMul(c[i], down[i]);
  // Normalisation Σ c_k² = 1 (DLMF 28.12.5), with the sign that makes C(0) = Σ c_k positive.
  const total = c.reduce((s, v) => cxAdd(s, cxMul(v, v)), zero);
  let scale = cxDiv({ re: 1, im: 0 }, cxSqrt(total));
  const start = cxMul(
    c.reduce((s, v) => cxAdd(s, v), zero),
    scale
  );
  if (start.re < -1e-14 * cxAbs(start) || (start.re <= 1e-14 * cxAbs(start) && start.im < 0)) {
    scale = cxScale(scale, -1);
  }
  return { nu, reach, c: c.map((v) => cxMul(v, scale)) };
}

/** `Σ_k c_k (ν+2k) trig((ν+2k) z)`. */
function derivativeSeries(series: FloquetSeries, z: Cx, trig: (v: Cx) => Cx): Cx {
  let sum: Cx = { re: 0, im: 0 };
  series.c.forEach((v, i) => {
    if (v.re === 0 && v.im === 0) return;
    const h: Cx = { re: series.nu.re + 2 * (i - series.reach), im: series.nu.im };
    sum = cxAdd(sum, cxMul(cxMul(v, h), trig(cxMul(h, z))));
  });
  return sum;
}

function generalDerivative(
  fn: string,
  a: number,
  q: number,
  z: number | Complex,
  trig: (v: Cx) => Cx,
  sign: 1 | -1
): number | Complex {
  const nan = checkParameters(fn, a, q);
  const t = readScalar(fn, 'z', z);
  if (nan || Number.isNaN(t.re) || Number.isNaN(t.im)) return NaN;
  if (!Number.isFinite(t.re) || !Number.isFinite(t.im)) {
    throw new RangeError(`${fn}: z must be finite`);
  }
  const series = floquetSeries(a, q);
  // The exponents ν and -ν give S and -S; the sign of S makes S'(0) positive, or i times positive.
  let factor: number = sign;
  if (sign === 1) {
    const slope = derivativeSeries(series, { re: 0, im: 0 }, cxCos);
    const size = 1e-9 * cxAbs(slope);
    if (slope.re < -size || (slope.re <= size && slope.im < 0)) factor = -1;
  }
  const v = cxScale(derivativeSeries(series, t, trig), factor);
  if (isComplex(z)) return new Complex(v.re, v.im);
  // For a real z the value is real or purely imaginary: remove the rounding of the other part.
  const size = cxAbs(v);
  if (Math.abs(v.im) <= 1e-9 * size) return v.re === 0 ? 0 : v.re;
  return Math.abs(v.re) <= 1e-9 * size ? new Complex(0, v.im) : new Complex(v.re, v.im);
}

/**
 * Derivative with respect to `z` of the even Mathieu function `C(a, q, z)` of a general
 * characteristic value (Wolfram `MathieuCPrime`).
 *
 * `C` is the even part of the Floquet solution `Σ c_k e^{i(ν+2k)z}` with `Σ c_k² = 1` and `C(0) > 0`
 * (DLMF §28.12, there `ce_ν`), so `C(a, 0, z) = cos(√a z)`. At `a = a_n(q)` the same normalisation gives
 * `√2 ce_n`. In an instability interval of `a`, one of `C` and `S` is purely imaginary for a real `z`.
 *
 * @param a - Real characteristic value, `|a| <= 1e6`
 * @param q - Real parameter, `|q| <= 1e6`
 * @param z - Real or complex argument
 *
 * @example
 * mathieuCPrime(4, 0, 0.5) // -1.682941969615793 (= -2 sin 1)
 */
export function mathieuCPrime(a: number, q: number, z: number | Complex): number | Complex {
  return generalDerivative('mathieuCPrime', a, q, z, cxSin, -1);
}

/**
 * Derivative with respect to `z` of the odd Mathieu function `S(a, q, z)` of a general
 * characteristic value (Wolfram `MathieuSPrime`).
 *
 * `i S` is the odd part of the Floquet solution of {@link mathieuCPrime}, so `S(a, 0, z) = sin(√a z)`; its sign
 * makes `S'(0)` positive, or `i` times a positive number. In
 * an instability interval of `a`, one of `C` and `S` is purely imaginary for a real `z`, as
 * `sin(√a z)` is for a negative `a`.
 *
 * @param a - Real characteristic value, `|a| <= 1e6`
 * @param q - Real parameter, `|q| <= 1e6`
 * @param z - Real or complex argument
 *
 * @example
 * mathieuSPrime(4, 0, 0.5) // 1.0806046117362795 (= 2 cos 1)
 */
export function mathieuSPrime(a: number, q: number, z: number | Complex): number | Complex {
  return generalDerivative('mathieuSPrime', a, q, z, cxCos, 1);
}
