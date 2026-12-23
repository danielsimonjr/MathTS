/**
 * Exponentially scaled Bessel functions of order 0 and 1, scaled Hankel functions, and
 * derivatives of any order of the Bessel functions (`scipy.special` `i0e`, `i1e`, `k0e`, `k1e`,
 * `ive`, `jve`, `kve`, `hankel1e`, `hankel2e`, `ivp`, `jvp`, `kvp`, `h2vp`).
 *
 * Scaling factors: `exp(-|x|)` for `I`, `exp(z)` for `K`, `exp(-|Im z|)` for `J`, `exp(-iz)` for
 * the first Hankel function and `exp(iz)` for the second one.
 *
 * The derivatives use DLMF 10.6.7 and 10.29.5: the n-th derivative is `2^-n` times a binomial sum
 * of the functions of order `nu - n, nu - n + 2, ..., nu + n`.
 *
 * @packageDocumentation
 */

import type { Complex } from '@danielsimonjr/mathts-core';
import {
  besselICx,
  besselIeScalar,
  besselIScalar,
  besselJCx,
  besselJeCx,
  besselJScalar,
  besselKCx,
  besselKeCx,
  besselKeScalar,
  besselKScalar,
  besselYCx,
  besselYeCx,
  cxAdd,
  cxExp,
  cxMul,
  cxScale,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { besselIe, besselJe, besselKe } from '../../typed/special.js';
import {
  mapComplex,
  mapReal,
  mapToComplex,
  integerArgument,
  realArgument,
  type AlwaysComplexResult,
  type ComplexInput,
  type ComplexResult,
  type RealInput,
  type RealResult,
} from '../elementwise-args.js';

/** Largest derivative order: the binomial sum has `n + 1` terms and loses about `n/4` digits. */
const MAX_DERIVATIVE_ORDER = 500;

const TWO_OVER_PI = 2 / Math.PI;

/**
 * Exponentially scaled Bessel function `exp(-|Im z|) J_nu(z)` (`scipy.special.jve`).
 * The same function as {@link besselJe}.
 */
export const jve = besselJe;

/**
 * Exponentially scaled modified Bessel function `exp(-|Re z|) I_nu(z)` (`scipy.special.ive`).
 * The same function as {@link besselIe}.
 */
export const ive = besselIe;

/**
 * Exponentially scaled modified Bessel function `exp(z) K_nu(z)` (`scipy.special.kve`).
 * The same function as {@link besselKe}.
 */
export const kve = besselKe;

/**
 * Exponentially scaled modified Bessel function of order 0, `exp(-|x|) I_0(x)`
 * (`scipy.special.i0e`). The value stays finite where `I_0` overflows.
 *
 * @param x - Real argument, or an array of them
 * @returns `exp(-|x|) I_0(x)` in the shape of `x`
 * @example
 * i0e(1000) // 0.012617240455891257
 */
export function i0e<T extends RealInput>(x: T): RealResult<T> {
  return mapReal('i0e', x, (v) => besselIeScalar(0, v));
}

/**
 * Exponentially scaled modified Bessel function of order 1, `exp(-|x|) I_1(x)`
 * (`scipy.special.i1e`).
 *
 * @param x - Real argument, or an array of them
 * @returns `exp(-|x|) I_1(x)` in the shape of `x`
 * @example
 * i1e(-2) // -0.2152692892489376
 */
export function i1e<T extends RealInput>(x: T): RealResult<T> {
  return mapReal('i1e', x, (v) => besselIeScalar(1, v));
}

/**
 * Exponentially scaled modified Bessel function of the second kind of order 0, `exp(x) K_0(x)`
 * (`scipy.special.k0e`).
 *
 * @param x - Real argument, or an array of them (`Infinity` at 0, NaN below 0)
 * @returns `exp(x) K_0(x)` in the shape of `x`
 */
export function k0e<T extends RealInput>(x: T): RealResult<T> {
  return mapReal('k0e', x, (v) => (v < 0 ? NaN : besselKeScalar(0, v)));
}

/**
 * Exponentially scaled modified Bessel function of the second kind of order 1, `exp(x) K_1(x)`
 * (`scipy.special.k1e`).
 *
 * @param x - Real argument, or an array of them (`Infinity` at 0, NaN below 0)
 * @returns `exp(x) K_1(x)` in the shape of `x`
 */
export function k1e<T extends RealInput>(x: T): RealResult<T> {
  return mapReal('k1e', x, (v) => (v < 0 ? NaN : besselKeScalar(1, v)));
}

/**
 * Scaled Hankel function: `exp(-iz) H1_nu(z)` for `kind` 1, `exp(iz) H2_nu(z)` for `kind` 2.
 *
 * In the half-plane where the Hankel function decays, `J + iY` cancels, so the value comes from
 * `K_nu(-+iz)` (DLMF 10.27.8). Elsewhere the scaled `J` and `Y` add without cancellation.
 */
function hankelScaledCx(nu: number, z: Cx, kind: 1 | 2): Cx {
  const s = kind === 1 ? 1 : -1;
  const decays = s * z.im > 0 || (z.im === 0 && s === 1 && z.re < 0);
  if (decays) {
    // w = -s i z has a principal argument here, and exp(w) K_nu(w) is the scaled kernel.
    const w: Cx = { re: s * z.im, im: -s * z.re };
    const phase = -s * (0.5 * nu + 0.5) * Math.PI;
    const factor: Cx = { re: TWO_OVER_PI * Math.cos(phase), im: TWO_OVER_PI * Math.sin(phase) };
    return cxMul(factor, besselKeCx({ re: nu, im: 0 }, w));
  }
  const order: Cx = { re: nu, im: 0 };
  const j = besselJeCx(order, z);
  const y = besselYeCx(order, z);
  // exp(|Im z|) exp(-s i z) = exp(-s i Re z) because s Im z <= 0 here.
  return cxMul(
    { re: j.re - s * y.im, im: j.im + s * y.re },
    { re: Math.cos(z.re), im: -s * Math.sin(z.re) }
  );
}

/**
 * Exponentially scaled Hankel function of the first kind, `exp(-iz) H1_nu(z)`
 * (`scipy.special.hankel1e`).
 *
 * @param nu - Real order
 * @param z - Real or complex argument, or an array of them
 * @returns The scaled value as a `Complex`
 * @example
 * hankel1e(0, 2) // 0.3709118463831393 - 0.4159745309869338i
 */
export function hankel1e<T extends ComplexInput>(nu: number, z: T): AlwaysComplexResult<T> {
  const order = realArgument('hankel1e', 'nu', nu);
  return mapToComplex('hankel1e', z, (v) => hankelScaledCx(order, v, 1));
}

/**
 * Exponentially scaled Hankel function of the second kind, `exp(iz) H2_nu(z)`
 * (`scipy.special.hankel2e`).
 *
 * @param nu - Real order
 * @param z - Real or complex argument, or an array of them
 * @returns The scaled value as a `Complex`
 */
export function hankel2e<T extends ComplexInput>(nu: number, z: T): AlwaysComplexResult<T> {
  const order = realArgument('hankel2e', 'nu', nu);
  return mapToComplex('hankel2e', z, (v) => hankelScaledCx(order, v, 2));
}

/** `H2_nu(z)` from the scaled kernel. */
function hankel2Cx(nu: number, z: Cx): Cx {
  if (z.im === 0 && z.re > 0) {
    const order: Cx = { re: nu, im: 0 };
    const j = besselJCx(order, z);
    const y = besselYCx(order, z);
    return { re: j.re + y.im, im: j.im - y.re };
  }
  return cxMul(cxExp({ re: z.im, im: -z.re }), hankelScaledCx(nu, z, 2));
}

/** Binomial sum of DLMF 10.6.7 (`phase` -1) and 10.29.5 (`phase` 1) with real terms. */
function derivativeReal(
  n: number,
  phase: 1 | -1,
  f: (order: number) => number,
  nu: number
): number {
  let binomial = 1;
  let sum = f(nu - n);
  for (let i = 1; i <= n; i++) {
    binomial = (phase * (binomial * (n - i + 1))) / i;
    sum += binomial * f(nu - n + 2 * i);
  }
  return sum / Math.pow(2, n);
}

/** Binomial sum of DLMF 10.6.7 (`phase` -1) and 10.29.5 (`phase` 1) with complex terms. */
function derivativeCx(n: number, phase: 1 | -1, f: (order: number) => Cx, nu: number): Cx {
  let binomial = 1;
  let sum = f(nu - n);
  for (let i = 1; i <= n; i++) {
    binomial = (phase * (binomial * (n - i + 1))) / i;
    sum = cxAdd(sum, cxScale(f(nu - n + 2 * i), binomial));
  }
  return cxScale(sum, Math.pow(2, -n));
}

/** Validate the order `nu` and the derivative count `n` of a derivative function. */
function derivativeArgs(fn: string, nu: unknown, n: unknown): [number, number] {
  const order = realArgument(fn, 'nu', nu);
  const count = integerArgument(fn, 'n', n, 0);
  if (count > MAX_DERIVATIVE_ORDER) {
    throw new RangeError(`${fn}: n = ${count} exceeds the maximum ${MAX_DERIVATIVE_ORDER}`);
  }
  return [order, count];
}

/**
 * The `n`-th derivative of `J_nu(z)` with respect to `z` (`scipy.special.jvp`).
 *
 * @param nu - Real order
 * @param z - Real or complex argument, or an array of them
 * @param n - Derivative count, an integer >= 0 (default 1; 0 gives the function itself)
 * @returns The derivative; real for real `z`
 * @example
 * jvp(0, 1) // -0.4400505857449335
 */
export function jvp<T extends ComplexInput>(nu: number, z: T, n = 1): ComplexResult<T> {
  const [order, count] = derivativeArgs('jvp', nu, n);
  return mapComplex(
    'jvp',
    z,
    (x) => derivativeReal(count, -1, (k) => besselJScalar(k, x), order),
    (v) => derivativeCx(count, -1, (k) => besselJCx({ re: k, im: 0 }, v), order)
  );
}

/**
 * The `n`-th derivative of `I_nu(z)` with respect to `z` (`scipy.special.ivp`).
 *
 * @param nu - Real order
 * @param z - Real or complex argument, or an array of them
 * @param n - Derivative count, an integer >= 0 (default 1; 0 gives the function itself)
 * @returns The derivative; real for real `z`
 * @example
 * ivp(0, 1) // 0.565159103992485
 */
export function ivp<T extends ComplexInput>(nu: number, z: T, n = 1): ComplexResult<T> {
  const [order, count] = derivativeArgs('ivp', nu, n);
  return mapComplex(
    'ivp',
    z,
    (x) => derivativeReal(count, 1, (k) => besselIScalar(k, x), order),
    (v) => derivativeCx(count, 1, (k) => besselICx({ re: k, im: 0 }, v), order)
  );
}

/**
 * The `n`-th derivative of `K_nu(z)` with respect to `z` (`scipy.special.kvp`).
 *
 * @param nu - Real order
 * @param z - Real or complex argument, or an array of them
 * @param n - Derivative count, an integer >= 0 (default 1; 0 gives the function itself)
 * @returns The derivative; real for real `z`, NaN for `z < 0`
 * @example
 * kvp(0, 1) // -0.6019072301972346
 */
export function kvp<T extends ComplexInput>(nu: number, z: T, n = 1): ComplexResult<T> {
  const [order, count] = derivativeArgs('kvp', nu, n);
  const sign = count % 2 === 0 ? 1 : -1;
  return mapComplex(
    'kvp',
    z,
    (x) =>
      x < 0 ? NaN : sign * derivativeReal(count, 1, (k) => besselKScalar(Math.abs(k), x), order),
    (v) =>
      cxScale(
        derivativeCx(count, 1, (k) => besselKCx({ re: Math.abs(k), im: 0 }, v), order),
        sign
      )
  );
}

/**
 * The `n`-th derivative of the Hankel function `H2_nu(z)` with respect to `z`
 * (`scipy.special.h2vp`).
 *
 * @param nu - Real order
 * @param z - Real or complex argument, or an array of them
 * @param n - Derivative count, an integer >= 0 (default 1; 0 gives the function itself)
 * @returns The derivative as a `Complex`
 */
export function h2vp(nu: number, z: number | Complex, n?: number): Complex;
export function h2vp<T extends ComplexInput>(nu: number, z: T, n?: number): AlwaysComplexResult<T>;
export function h2vp<T extends ComplexInput>(nu: number, z: T, n = 1): AlwaysComplexResult<T> {
  const [order, count] = derivativeArgs('h2vp', nu, n);
  return mapToComplex('h2vp', z, (v) => derivativeCx(count, -1, (k) => hankel2Cx(k, v), order));
}
