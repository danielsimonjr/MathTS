/**
 * Dedekind eta function, elliptic nome for every parameter, and the derivative of the Jacobi theta
 * functions.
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
  cxSqrt,
  ellipticKCx,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { realArgument } from '../broadcast-kernel.js';
import { cxArgument, isFiniteCx } from '../scalar-or-complex.js';
import { ellipticNomeScalar } from './elliptic-extended.js';

/**
 * Dedekind eta function `eta(tau) = q^(1/24) prod_{n>=1} (1 - q^n)` with `q = exp(2 pi i tau)`
 * (Mathematica `DedekindEta`, DLMF 23.15.9).
 *
 * The argument is moved into the fundamental domain with `eta(tau + 1) = exp(pi i / 12) eta(tau)`
 * and `eta(-1 / tau) = sqrt(-i tau) eta(tau)`, where the pentagonal-number series needs at most
 * five terms.
 *
 * @param tau - Argument in the upper half-plane
 *
 * @example
 * DedekindEta(new Complex(0, 1)) // 0.7682254223260567 = Gamma(1/4) / (2 pi^(3/4))
 */
export function DedekindEta(tau: Complex): Complex {
  let t = cxArgument('DedekindEta', 'tau', tau);
  if (Number.isNaN(t.re) || Number.isNaN(t.im)) return new Complex(NaN, NaN);
  if (!(t.im > 0) || !isFiniteCx(t)) {
    throw new RangeError('DedekindEta: tau must be finite and have a positive imaginary part');
  }
  let factor: Cx = { re: 1, im: 0 };
  for (let i = 0; i < 2000; i++) {
    const shift = Math.round(t.re);
    if (shift !== 0) {
      const angle = (Math.PI * (shift % 24)) / 12;
      factor = cxMul(factor, { re: Math.cos(angle), im: Math.sin(angle) });
      t = { re: t.re - shift, im: t.im };
    }
    if (t.re * t.re + t.im * t.im >= 1 - 1e-12) break;
    // eta(tau) = eta(-1 / tau) / sqrt(-i tau)
    factor = cxDiv(factor, cxSqrt({ re: t.im, im: -t.re }));
    t = cxDiv({ re: -1, im: 0 }, t);
  }
  // q^e = exp(2 pi i tau e)
  const power = (e: number): Cx =>
    cxExp({ re: -2 * Math.PI * t.im * e, im: 2 * Math.PI * t.re * e });
  let sum: Cx = { re: 1, im: 0 };
  for (let n = 1; n <= 6; n++) {
    const pair = cxAdd(power((n * (3 * n - 1)) / 2), power((n * (3 * n + 1)) / 2));
    sum = cxAdd(sum, cxScale(pair, n % 2 === 0 ? 1 : -1));
  }
  const value = cxMul(factor, cxMul(power(1 / 24), sum));
  return new Complex(value.re, value.im);
}

/**
 * Elliptic nome `q(m) = exp(-pi K(1 - m) / K(m))` (Mathematica `EllipticNomeQ[m]`, DLMF 22.2.1).
 *
 * This is `ellipticNome` extended to every parameter: a real `m <= 1` gives a number, and a real
 * `m > 1` (where `K(m)` is complex) or a complex `m` gives a `Complex`.
 *
 * @param m - Elliptic parameter `k^2`
 *
 * @example
 * EllipticNomeQ(0.5) // exp(-pi) = 0.04321391826377225
 * EllipticNomeQ(2) // -0.2078795763507619i
 */
export function EllipticNomeQ(m: number | Complex): number | Complex {
  if (typeof m === 'number' && !(m > 1)) return ellipticNomeScalar(m);
  const z = cxArgument('EllipticNomeQ', 'm', m);
  if (z.im === 0 && z.re <= 1) return new Complex(ellipticNomeScalar(z.re), 0);
  if (!isFiniteCx(z)) return new Complex(NaN, NaN);
  if (Math.hypot(z.re, z.im) < 1e-4) {
    // K(1 - m) / K(m) loses the relative accuracy of a small m; DLMF 19.5.5 does not.
    let sum: Cx = { re: 0, im: 0 };
    for (const c of [6257 / 524288, 31 / 2048, 21 / 1024, 1 / 32, 1 / 16]) {
      sum = cxAdd(cxMul(sum, z), { re: c, im: 0 });
    }
    const small = cxMul(sum, z);
    return new Complex(small.re, small.im);
  }
  const ratio = cxDiv(ellipticKCx({ re: 1 - z.re, im: 0 - z.im }), ellipticKCx(z));
  const q = cxExp(cxScale(ratio, -Math.PI));
  return new Complex(q.re, q.im);
}

/** `d/du theta_a(u, q)` for `0 <= q <= 1/2`, from the Fourier series (DLMF 20.2). */
function thetaPrimeSeries(a: number, u: number, q: number): number {
  let sum = 0;
  for (let n = 0; n < 40; n++) {
    const odd = a <= 2;
    const e = odd ? (n + 0.5) * (n + 0.5) : (n + 1) * (n + 1);
    const size = Math.pow(q, e);
    if (size < 1e-300) break;
    const f = odd ? 2 * n + 1 : 2 * n + 2;
    const alternate = a === 1 ? n % 2 === 1 : a === 4 && n % 2 === 0;
    const wave = a === 1 ? Math.cos(f * u) : -Math.sin(f * u);
    sum += (alternate ? -2 : 2) * size * f * wave;
  }
  return sum;
}

/** The same for `1/2 < q < 1`, from the Gaussian sum of Jacobi's transformation (DLMF 20.7). */
function thetaPrimeGaussian(a: number, u: number, q: number): number {
  const width = -Math.log(q);
  const offset = a === 1 ? u - Math.PI / 2 : a === 4 ? u + Math.PI / 2 : u;
  const center = -Math.round(offset / Math.PI);
  let sum = 0;
  for (let n = center - 8; n <= center + 8; n++) {
    const x = offset + n * Math.PI;
    const sign = a <= 2 && n % 2 !== 0 ? -1 : 1;
    sum += sign * ((-2 * x) / width) * Math.exp((-x * x) / width);
  }
  return Math.sqrt(Math.PI / width) * sum;
}

/**
 * Derivative `d/du theta_a(u, q)` of the Jacobi theta function (Mathematica
 * `EllipticThetaPrime[a, u, q]`), and its value `EllipticThetaPrime(a, q)` at `u = 0`.
 *
 * The domain is the one of `EllipticTheta`: `|q| < 1`, and NaN for `a = 1, 2` with `q < 0`, where
 * `q^(1/4)` is not real.
 *
 * @param a - Theta index 1, 2, 3 or 4
 * @param uOrQ - Real argument `u` in radians, or the nome `q` in the two-argument form
 * @param third - Elliptic nome `q` in the three-argument form
 *
 * @example
 * EllipticThetaPrime(3, 0.5, 0.2) // -0.6848166618716589
 * EllipticThetaPrime(1, 0.2) // theta_1'(0) = theta_2 theta_3 theta_4 at u = 0
 */
export function EllipticThetaPrime(a: number, q: number): number;
export function EllipticThetaPrime(a: number, u: number, q: number): number;
export function EllipticThetaPrime(a: number, uOrQ: number, third?: number): number {
  const name = 'EllipticThetaPrime';
  realArgument(name, 'a', a);
  const u = third === undefined ? 0 : realArgument(name, 'u', uOrQ);
  const q = realArgument(name, 'q', third === undefined ? uOrQ : third);
  if (Number.isNaN(a)) return NaN;
  if (a !== 1 && a !== 2 && a !== 3 && a !== 4) {
    throw new RangeError(`${name}: a must be 1, 2, 3 or 4, got ${a}`);
  }
  if (!Number.isFinite(u) || Number.isNaN(q)) return NaN;
  if (Math.abs(q) >= 1) throw new RangeError(`${name}: |q| must be below 1, got ${q}`);
  if (q < 0) {
    if (a <= 2) return NaN;
    // theta_3(u, -q) = theta_4(u, q)
    return EllipticThetaPrime(a === 3 ? 4 : 3, u, -q);
  }
  return q > 0.5 ? thetaPrimeGaussian(a, u, q) : thetaPrimeSeries(a, u, q);
}
