/**
 * q-analogues of the factorial functions (#1631): Wolfram `QPochhammer`, `QFactorial`, `QBinomial`,
 * `QGamma`, `QPolyGamma` and `QHypergeometricPFQ`.
 *
 * A product over `k` runs until `q^k` is small, and a power series gives the rest, so the cost is about
 * `1/(1-|q|)` steps, and a `q` so near to the unit circle that this exceeds 5e7 is a RangeError. Differences `1 - q^x` use `expm1`, so the functions keep their accuracy as `q` goes to 1.
 *
 * Real arguments give a real result unless a negative `q` has a non-integer power.
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  cxAbs,
  cxAdd,
  cxDigamma,
  cxDiv,
  cxExp,
  cxGamma,
  cxHurwitzZeta,
  cxLog,
  cxMul,
  cxPow,
  cxScale,
  cxSub,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { assertLoopOrder } from '../../shared/limits.js';
import {
  fixedDiv,
  fixedMul,
  fromFixed,
  magnitudeBits,
  toFixedCx,
  type FixedCx,
} from '../extended-precision/fixed-point.js';
import { readScalar, requireInteger } from '../special-args.js';

/** A real or complex argument. */
export type QArgument = number | Complex;

const ONE: Cx = { re: 1, im: 0 };
const ZERO: Cx = { re: 0, im: 0 };

/** Largest number of factors of a product or of terms of a sum. */
const MAX_FACTORS = 50_000_000;

/** `e^w - 1` without cancellation near `w = 0`. */
function cxExpm1(w: Cx): Cx {
  const half = Math.sin(w.im / 2);
  return {
    re: Math.expm1(w.re) * Math.cos(w.im) - 2 * half * half,
    im: Math.exp(w.re) * Math.sin(w.im),
  };
}

/** `1 - e^w`. */
function oneMinusExp(w: Cx): Cx {
  const v = cxExpm1(w);
  return { re: -v.re, im: -v.im };
}

function isNaNCx(...values: readonly Cx[]): boolean {
  return values.some((v) => Number.isNaN(v.re) || Number.isNaN(v.im));
}

/** The result as a number when every argument was one and the value is real. */
function pack(v: Cx, real: boolean): number | Complex {
  return real ? v.re : new Complex(v.re, v.im);
}

function isRealInteger(z: Cx): boolean {
  return z.im === 0 && Number.isInteger(z.re);
}

/** `ln q`, on the real axis for a positive `q`. */
function logBase(q: Cx): Cx {
  return q.im === 0 && q.re > 0 ? { re: Math.log(q.re), im: 0 } : cxLog(q);
}

/** The number of steps after which `scale · |q|^k <= 1/2`. */
function stepsToHalf(fn: string, scale: number, absQ: number): number {
  if (scale <= 0.5 || absQ === 0) return scale <= 0.5 ? 0 : 1;
  const steps = Math.ceil(Math.log(2 * scale) / -Math.log(absQ));
  if (!(steps <= MAX_FACTORS)) {
    throw new RangeError(
      `${fn}: |q| = ${absQ} is too close to 1; the product needs more than ${MAX_FACTORS} factors`
    );
  }
  return steps;
}

/** `ln (x; q)_∞ = -Σ_{n>=1} x^n / (n (1 - q^n))` for `|x| <= 1/2`. */
function logTail(x: Cx, L: Cx): Cx {
  let power = x;
  let sum: Cx = ZERO;
  for (let n = 1; n < 80; n++) {
    const term = cxDiv(power, cxScale(oneMinusExp(cxScale(L, n)), n));
    sum = cxSub(sum, term);
    if (cxAbs(term) <= 1e-18 * cxAbs(sum)) break;
    power = cxMul(power, x);
  }
  return sum;
}

/** `(a; q)_∞` for `|q| < 1`. */
function pochhammerInfinite(fn: string, a: Cx, q: Cx): Cx {
  if (cxAbs(a) === 0) return ONE;
  if (cxAbs(q) === 0) return cxSub(ONE, a);
  const L = logBase(q);
  const steps = stepsToHalf(fn, cxAbs(a), cxAbs(q));
  let product = ONE;
  let x = a;
  for (let k = 0; k < steps; k++) {
    // A fresh power every 32 steps stops the growth of the rounding error of x.
    if (k > 0 && k % 32 === 0) x = cxMul(a, cxExp(cxScale(L, k)));
    product = cxMul(product, cxSub(ONE, x));
    if (product.re === 0 && product.im === 0) return ZERO;
    x = cxMul(x, q);
  }
  const rest = steps === 0 ? a : cxMul(a, cxExp(cxScale(L, steps)));
  return cxMul(product, cxExp(logTail(rest, L)));
}

/** `(a; q)_n` for an integer `n >= 0`. */
function pochhammerFinite(fn: string, a: Cx, q: Cx, n: number): Cx {
  assertLoopOrder(fn, 'n', n, MAX_FACTORS);
  let product = ONE;
  let x = a;
  for (let k = 0; k < n; k++) {
    product = cxMul(product, cxSub(ONE, x));
    if (product.re === 0 && product.im === 0) return ZERO;
    x = cxMul(x, q);
  }
  return product;
}

/**
 * q-Pochhammer symbol `(a; q)_n = Π_{k=0}^{n-1} (1 - a q^k)` (Wolfram `QPochhammer`).
 *
 * - `QPochhammer(q)` is `(q; q)_∞`, and `QPochhammer(a, q)` is `(a; q)_∞`; both need `|q| < 1`.
 * - A negative integer `n` gives `1 / (a q^n; q)_{-n}`.
 * - A non-integer `n` gives `(a; q)_∞ / (a q^n; q)_∞` and needs `|q| < 1`.
 *
 * @param a - First argument
 * @param q - Base
 * @param n - Number of factors (default: infinite)
 *
 * @example
 * QPochhammer(0.5, 0.25, 2) // 0.4375
 * QPochhammer(0.5) // 0.2887880950866024
 */
export function QPochhammer(a: number, q?: number, n?: number): number;
export function QPochhammer(a: QArgument, q?: QArgument, n?: QArgument): number | Complex;
export function QPochhammer(a: QArgument, q?: QArgument, n?: QArgument): number | Complex {
  const fn = 'QPochhammer';
  const a0 = readScalar(fn, 'a', a);
  const base = q === undefined ? a0 : readScalar(fn, 'q', q);
  const real = !isComplex(a) && !isComplex(q) && !isComplex(n);
  const size = cxAbs(base);
  const count = n === undefined ? undefined : readScalar(fn, 'n', n);
  if (isNaNCx(a0, base, count ?? ZERO)) return NaN;
  const needSmall = (): void => {
    if (!(size < 1)) {
      throw new RangeError(
        `${fn}: |q| must be < 1 for an infinite or non-integer n, got |q| = ${size}`
      );
    }
  };
  if (count === undefined || (count.re === Infinity && count.im === 0)) {
    needSmall();
    return pack(pochhammerInfinite(fn, a0, base), real);
  }
  if (isRealInteger(count)) {
    const m = count.re;
    if (m >= 0) return pack(pochhammerFinite(fn, a0, base, m), real);
    if (size === 0) throw new RangeError(`${fn}: q must not be 0 for a negative n`);
    // (a; q)_{-m} = 1 / Π_{k=1..m} (1 - a q^{-k})
    const inverse = cxDiv(ONE, base);
    const d = pochhammerFinite(fn, cxMul(a0, inverse), inverse, -m);
    return d.re === 0 && d.im === 0 ? Infinity : pack(cxDiv(ONE, d), real);
  }
  needSmall();
  if (size === 0) throw new RangeError(`${fn}: q must not be 0 for a non-integer n`);
  const shifted = cxMul(a0, cxExp(cxMul(count, logBase(base))));
  const value = cxDiv(pochhammerInfinite(fn, a0, base), pochhammerInfinite(fn, shifted, base));
  return pack(value, real && base.re > 0);
}

// =============================================================================
// QGamma, QFactorial, QBinomial
// =============================================================================

/** `Γ_q(z)` for `0 < |q| < 1`: `Π_k (1 - q^{k+1}) / (1 - q^{k+z}) · (1-q)^{1-z}`. */
function gammaInside(fn: string, z: Cx, q: Cx): Cx {
  const L = logBase(q);
  const steps = stepsToHalf(fn, Math.max(1, cxAbs(cxExp(cxMul(z, L)))), cxAbs(q));
  let product = ONE;
  for (let k = 0; k < steps; k++) {
    const top = oneMinusExp(cxScale(L, k + 1));
    const bottom = oneMinusExp(cxMul(cxAdd(z, { re: k, im: 0 }), L));
    if (bottom.re === 0 && bottom.im === 0) return { re: Infinity, im: 0 };
    product = cxMul(product, cxDiv(top, bottom));
  }
  const x = cxExp(cxScale(L, steps + 1));
  const y = cxExp(cxMul(cxAdd(z, { re: steps, im: 0 }), L));
  const power = cxMul(cxSub(ONE, z), logBase(cxSub(ONE, q)));
  return cxMul(product, cxExp(cxAdd(cxSub(logTail(x, L), logTail(y, L)), power)));
}

function checkBase(fn: string, q: Cx): void {
  const size = cxAbs(q);
  if (size === 0 || size === Infinity) throw new RangeError(`${fn}: q must be finite and not 0`);
  if (size === 1 && !(q.re === 1 && q.im === 0)) {
    throw new RangeError(`${fn}: |q| must not be 1, except q = 1`);
  }
}

function qGammaKernel(fn: string, z: Cx, q: Cx): Cx {
  if (isRealInteger(z) && z.re <= 0) return { re: Infinity, im: 0 };
  if (q.re === 1 && q.im === 0) return cxGamma(z);
  if (cxAbs(q) < 1) return gammaInside(fn, z, q);
  // Γ_q(z) = q^{(z-1)(z-2)/2} Γ_{1/q}(z)
  const exponent = cxScale(cxMul(cxSub(z, ONE), cxSub(z, { re: 2, im: 0 })), 0.5);
  return cxMul(cxExp(cxMul(exponent, logBase(q))), gammaInside(fn, z, cxDiv(ONE, q)));
}

/** True when `f(z, q)` of real arguments is real. */
function staysReal(z: QArgument, q: QArgument): boolean {
  return !isComplex(z) && !isComplex(q) && (q > 0 || Number.isInteger(z));
}

/**
 * q-gamma function `Γ_q(z) = (1-q)^{1-z} (q; q)_∞ / (q^z; q)_∞` (Wolfram `QGamma`), continued to `|q| > 1`
 * by `Γ_q(z) = q^{(z-1)(z-2)/2} Γ_{1/q}(z)`. `q = 1` gives `Γ(z)`.
 *
 * @param z - Argument. A pole (`0, -1, -2, …`) gives `Infinity`.
 * @param q - Base, not 0 and not another point of the unit circle than 1
 *
 * @example
 * QGamma(4, 2) // 21 (= 1 · 3 · 7)
 */
export function QGamma(z: number, q: number): number;
export function QGamma(z: QArgument, q: QArgument): number | Complex;
export function QGamma(z: QArgument, q: QArgument): number | Complex {
  const t = readScalar('QGamma', 'z', z);
  const base = readScalar('QGamma', 'q', q);
  if (isNaNCx(t, base)) return NaN;
  checkBase('QGamma', base);
  return pack(qGammaKernel('QGamma', t, base), staysReal(z, q));
}

/**
 * q-factorial `[n]_q! = Π_{k=1}^{n} (1-q^k)/(1-q)`, and `Γ_q(n+1)` for a non-integer `n` (Wolfram
 * `QFactorial`). `q = 1` gives `n!`.
 *
 * @param n - Argument. A negative integer gives `Infinity` (a pole).
 * @param q - Base
 *
 * @example
 * QFactorial(3, 2) // 21
 */
export function QFactorial(n: number, q: number): number;
export function QFactorial(n: QArgument, q: QArgument): number | Complex;
export function QFactorial(n: QArgument, q: QArgument): number | Complex {
  const fn = 'QFactorial';
  const t = readScalar(fn, 'n', n);
  const base = readScalar(fn, 'q', q);
  if (isNaNCx(t, base)) return NaN;
  if (isRealInteger(t)) {
    if (t.re < 0) return Infinity;
    if (t.re <= 1000) {
      // Σ_{j<k} q^j has no division, so it holds for every q.
      let bracket = ONE;
      let product = ONE;
      for (let k = 2; k <= t.re; k++) {
        bracket = cxAdd(cxMul(bracket, base), ONE);
        product = cxMul(product, bracket);
      }
      return pack(product, !isComplex(n) && !isComplex(q));
    }
  }
  checkBase(fn, base);
  return pack(qGammaKernel(fn, cxAdd(t, ONE), base), staysReal(n, q));
}

/** Largest number of additions of the q-Pascal recurrence. */
const MAX_PASCAL = 20_000_000;

/** Gaussian polynomial at a root of unity (or close to one), by the q-Pascal recurrence. */
function gaussianByPascal(n: number, m: number, q: Cx): Cx {
  assertLoopOrder('QBinomial', 'n * m near a root of unity', n * m, MAX_PASCAL);
  const row: Cx[] = [ONE];
  const powers: Cx[] = [ONE];
  for (let j = 1; j <= m; j++) powers.push(cxMul(powers[j - 1], q));
  for (let i = 1; i <= n; i++) {
    // [i, j] = [i-1, j-1] + q^j [i-1, j]
    for (let j = Math.min(i, m); j >= 1; j--) {
      row[j] = cxAdd(row[j - 1], cxMul(powers[j], row[j] ?? ZERO));
    }
  }
  return row[m];
}

/**
 * q-binomial coefficient `[n]_q! / ([m]_q! [n-m]_q!)` (Wolfram `QBinomial`), the Gaussian polynomial for
 * integers. It exists for every `q` then, the roots of unity included. `q = 1` gives the binomial
 * coefficient.
 *
 * @param n - Upper argument
 * @param m - Lower argument
 * @param q - Base
 *
 * @example
 * QBinomial(4, 2, 2) // 35
 * QBinomial(4, 2, -1) // 2
 */
export function QBinomial(n: number, m: number, q: number): number;
export function QBinomial(n: QArgument, m: QArgument, q: QArgument): number | Complex;
export function QBinomial(n: QArgument, m: QArgument, q: QArgument): number | Complex {
  const fn = 'QBinomial';
  const top = readScalar(fn, 'n', n);
  const low = readScalar(fn, 'm', m);
  const base = readScalar(fn, 'q', q);
  if (isNaNCx(top, low, base)) return NaN;
  const real = !isComplex(n) && !isComplex(m) && !isComplex(q);
  if (isRealInteger(top) && isRealInteger(low) && top.re >= 0) {
    const N = top.re;
    const k = Math.min(low.re, N - low.re);
    if (k < 0) return 0;
    assertLoopOrder(fn, 'm', k, MAX_FACTORS);
    // Π_{i=1..k} (1 - q^{N-k+i}) / (1 - q^i) with (1 - q^i)/(1 - q) = Σ_{j<i} q^j.
    let product = ONE;
    let bracket: Cx = ZERO;
    let upper = geometric(base, N - k);
    for (let i = 1; i <= k; i++) {
      bracket = cxAdd(cxMul(bracket, base), ONE);
      upper = cxAdd(cxMul(upper, base), ONE);
      if (cxAbs(bracket) < 1e-6) return pack(gaussianByPascal(N, k, base), real);
      product = cxMul(product, cxDiv(upper, bracket));
    }
    return pack(product, real);
  }
  checkBase(fn, base);
  if (isRealInteger(low) && low.re >= 0) {
    // Π_{i=1..m} (1 - q^{n-i+1}) / (1 - q^i) holds for every n.
    assertLoopOrder(fn, 'm', low.re, MAX_FACTORS);
    const L = logBase(base);
    let product = ONE;
    for (let i = 1; i <= low.re; i++) {
      const p = cxAdd(top, { re: 1 - i, im: 0 });
      const factor =
        base.re === 1 && base.im === 0
          ? cxScale(p, 1 / i)
          : cxDiv(oneMinusExp(cxMul(p, L)), oneMinusExp(cxScale(L, i)));
      product = cxMul(product, factor);
    }
    return pack(product, real && (base.re > 0 || isRealInteger(top)));
  }
  const g = (z: Cx): Cx => qGammaKernel(fn, cxAdd(z, ONE), base);
  const numerator = g(top);
  const d1 = g(low);
  const d2 = g(cxSub(top, low));
  if (numerator.re === Infinity) return Infinity;
  if (d1.re === Infinity || d2.re === Infinity) return 0;
  return pack(cxDiv(numerator, cxMul(d1, d2)), real && base.re > 0);
}

/** `Σ_{j<n} q^j`. */
function geometric(q: Cx, n: number): Cx {
  if (n === 0) return ZERO;
  if (q.re === 1 && q.im === 0) return { re: n, im: 0 };
  if (cxAbs(q) === 0) return ONE;
  if (n <= 64) {
    let s = ONE;
    for (let j = 1; j < n; j++) s = cxAdd(cxMul(s, q), ONE);
    return s;
  }
  const L = logBase(q);
  return cxDiv(oneMinusExp(cxScale(L, n)), oneMinusExp(L));
}

// =============================================================================
// QPolyGamma
// =============================================================================

/** Highest derivative order: the Eulerian numbers and the powers stay inside the range of a double. */
const MAX_POLYGAMMA_ORDER = 100;

/** Eulerian numbers `A(n, 0..n-1)`. */
function eulerianRow(n: number): number[] {
  let row = [1];
  for (let m = 2; m <= n; m++) {
    const next = new Array<number>(m).fill(0);
    for (let j = 0; j < m; j++) {
      next[j] = (j + 1) * (row[j] ?? 0) + (m - j) * (row[j - 1] ?? 0);
    }
    row = next;
  }
  return row;
}

/** `d^n/dz^n ψ_q(z)` for `0 < |q| < 1`, from the Lambert series `ln q Σ_k q^{k+z}/(1-q^{k+z})`. */
function polyGammaInside(fn: string, n: number, z: Cx, q: Cx): Cx {
  const L = logBase(q);
  const steps = stepsToHalf(fn, cxAbs(cxExp(cxMul(z, L))), cxAbs(q));
  const euler = eulerianRow(Math.max(1, n));
  let sum: Cx = ZERO;
  for (let k = 0; k < steps; k++) {
    const w = cxMul(cxAdd(z, { re: k, im: 0 }), L);
    const x = cxExp(w);
    const d = oneMinusExp(w);
    // Σ_j j^n x^j = Σ_i A(n, i) x^{i+1} / (1-x)^{n+1}
    let term: Cx;
    if (n === 0) term = cxDiv(x, d);
    else {
      let p: Cx = ZERO;
      for (let i = n - 1; i >= 0; i--) p = cxAdd(cxMul(p, x), { re: euler[i], im: 0 });
      term = cxDiv(cxMul(p, x), d);
      for (let i = 0; i < n; i++) term = cxDiv(term, d);
    }
    sum = cxAdd(sum, term);
  }
  // Rest: Σ_j j^n y^j / (1 - q^j), y = q^{steps+z}.
  const y = cxExp(cxMul(cxAdd(z, { re: steps, im: 0 }), L));
  let power = y;
  let rest: Cx = ZERO;
  for (let j = 1; j < 2000; j++) {
    const term = cxDiv(cxScale(power, j ** n), oneMinusExp(cxScale(L, j)));
    rest = cxAdd(rest, term);
    if (j > 2 * n && cxAbs(term) <= 1e-18 * cxAbs(rest)) break;
    if (cxAbs(power) === 0) break;
    power = cxMul(power, y);
  }
  let value = cxAdd(sum, rest);
  for (let i = 0; i <= n; i++) value = cxMul(value, L);
  return n === 0 ? cxSub(value, logBase(cxSub(ONE, q))) : value;
}

/**
 * q-polygamma function (Wolfram `QPolyGamma`): `QPolyGamma(z, q)` is `ψ_q(z) = d/dz ln Γ_q(z)`, and
 * `QPolyGamma(n, z, q)` is its `n`-th derivative. `q = 1` gives the polygamma function.
 *
 * @param n - Derivative order, an integer from 0 to 100
 * @param z - Argument. A pole (`0, -1, -2, …`) gives `Infinity`.
 * @param q - Base, not 0 and not another point of the unit circle than 1
 *
 * @example
 * QPolyGamma(1, 1) // -0.5772156649015329
 */
export function QPolyGamma(z: number, q: number): number;
export function QPolyGamma(z: QArgument, q: QArgument): number | Complex;
export function QPolyGamma(n: number, z: number, q: number): number;
export function QPolyGamma(n: number, z: QArgument, q: QArgument): number | Complex;
export function QPolyGamma(n: QArgument, z: QArgument, q?: QArgument): number | Complex {
  return q === undefined ? qPolyGammaKernel(0, n, z) : qPolyGammaKernel(n, z, q);
}

function qPolyGammaKernel(n: QArgument, z: QArgument, q: QArgument): number | Complex {
  const fn = 'QPolyGamma';
  requireInteger(fn, 'n', n, 0);
  assertLoopOrder(fn, 'n', n, MAX_POLYGAMMA_ORDER);
  const t = readScalar(fn, 'z', z);
  const base = readScalar(fn, 'q', q);
  if (isNaNCx(t, base)) return NaN;
  checkBase(fn, base);
  if (isRealInteger(t) && t.re <= 0) return Infinity;
  const real = staysReal(z, q) && (q as number) > 0;
  if (base.re === 1 && base.im === 0) {
    if (n === 0) return pack(cxDigamma(t), real);
    let factor = n % 2 === 0 ? -1 : 1;
    for (let k = 2; k <= n; k++) factor *= k;
    return pack(cxScale(cxHurwitzZeta({ re: n + 1, im: 0 }, t), factor), real);
  }
  if (cxAbs(base) < 1) return pack(polyGammaInside(fn, n, t, base), real);
  // ln Γ_q(z) = (z-1)(z-2)/2 ln q + ln Γ_{1/q}(z)
  const L = logBase(base);
  let value = polyGammaInside(fn, n, t, cxDiv(ONE, base));
  if (n === 0) value = cxAdd(value, cxMul(cxSub(t, { re: 1.5, im: 0 }), L));
  if (n === 1) value = cxAdd(value, L);
  return pack(value, real);
}

// =============================================================================
// QHypergeometricPFQ
// =============================================================================

/** Largest number of terms of the basic hypergeometric series. */
const MAX_TERMS = 5_000_000;

/**
 * Basic hypergeometric series `rφs(a; b; q; z) = Σ_n Π(a_i; q)_n / (Π(b_j; q)_n (q; q)_n)
 * · ((-1)^n q^{n(n-1)/2})^{1+s-r} z^n` (Wolfram `QHypergeometricPFQ`).
 *
 * When the terms cancel, the sum runs again in fixed-point `bigint` arithmetic with enough bits.
 *
 * @param a - Upper parameters `a_1, …, a_r`
 * @param b - Lower parameters `b_1, …, b_s`
 * @param q - Base, `|q| < 1`
 * @param z - Argument. For `r = s+1` a series that does not end needs `|z| < 1`, and for `r > s+1` it diverges.
 *
 * @example
 * QHypergeometricPFQ([], [], 0.5, 0.25) // 0.5775761901732049
 */
export function QHypergeometricPFQ(
  a: readonly number[],
  b: readonly number[],
  q: number,
  z: number
): number;
export function QHypergeometricPFQ(
  a: readonly QArgument[],
  b: readonly QArgument[],
  q: QArgument,
  z: QArgument
): number | Complex;
export function QHypergeometricPFQ(
  a: readonly QArgument[],
  b: readonly QArgument[],
  q: QArgument,
  z: QArgument
): number | Complex {
  const fn = 'QHypergeometricPFQ';
  if (!Array.isArray(a) || !Array.isArray(b)) {
    throw new TypeError(`${fn}: a and b must be arrays of numbers`);
  }
  const top = a.map((v, i) => readScalar(fn, `a[${i}]`, v));
  const low = b.map((v, i) => readScalar(fn, `b[${i}]`, v));
  const base = readScalar(fn, 'q', q);
  const x = readScalar(fn, 'z', z);
  if (isNaNCx(base, x, ...top, ...low)) return NaN;
  if (!(cxAbs(base) < 1)) throw new RangeError(`${fn}: |q| must be < 1, got ${cxAbs(base)}`);
  const real = ![...a, ...b, q, z].some((v) => isComplex(v));
  const extra = 1 + low.length - top.length;
  let term = ONE;
  let sum = ONE;
  let power = ONE; // q^k
  let quiet = 0;
  let largest = 1;
  const finish = (terms: number): number | Complex =>
    largest <= 8 * cxAbs(sum) ? pack(sum, real) : pack(exactSeries(top, low, base, x, terms), real);
  for (let k = 0; ; k++) {
    if (k >= MAX_TERMS) {
      throw new RangeError(`${fn}: the series did not converge in ${MAX_TERMS} terms`);
    }
    // A factor that is zero up to the rounding of a = q^{-k} ends the series.
    const eps = 1e-15 * (k + 1);
    let next = cxMul(term, x);
    let ends = false;
    for (const v of top) {
      const f = cxSub(ONE, cxMul(v, power));
      if (cxAbs(f) <= eps) ends = true;
      next = cxMul(next, f);
    }
    if (ends || cxAbs(next) === 0) return finish(k);
    for (const v of low) {
      const f = cxSub(ONE, cxMul(v, power));
      if (cxAbs(f) <= eps) {
        throw new RangeError(`${fn}: a lower parameter q^-${k} makes a term infinite`);
      }
      next = cxDiv(next, f);
    }
    if (extra < 0 && k === 0 && !endsLater(top, base)) {
      throw new RangeError(`${fn}: the series diverges for r > s + 1`);
    }
    if (extra === 0 && k === 0 && cxAbs(x) >= 1 && !endsLater(top, base)) {
      throw new RangeError(`${fn}: the series diverges for |z| >= 1 when r = s + 1`);
    }
    // ((-1)^k q^{k(k-1)/2})^extra advances by the factor (-q^k)^extra.
    const step = cxScale(power, -1);
    for (let i = 0; i < extra; i++) next = cxMul(next, step);
    for (let i = 0; i > extra; i--) next = cxDiv(next, step);
    power = cxMul(power, base);
    term = cxDiv(next, cxSub(ONE, power));
    sum = cxAdd(sum, term);
    largest = Math.max(largest, cxAbs(term));
    quiet = cxAbs(term) <= 1e-17 * cxAbs(sum) ? quiet + 1 : 0;
    if (quiet > 3) return finish(Infinity);
  }
}

/** The series in fixed-point arithmetic: `count` terms after the first one, or until they vanish. */
function exactSeries(top: readonly Cx[], low: readonly Cx[], q: Cx, z: Cx, count: number): Cx {
  const extra = 1 + low.length - top.length;
  for (let bits = 192; ; bits *= 2) {
    const one: FixedCx = { re: 1n << BigInt(bits), im: 0n };
    const complement = (v: FixedCx, p: FixedCx): FixedCx => {
      const w = fixedMul(v, p, bits);
      return { re: one.re - w.re, im: -w.im };
    };
    // A divisor that is zero at this precision asks for more bits; an exact zero is a pole.
    let pole = false;
    const over = (v: FixedCx, divisor: FixedCx): FixedCx => {
      const ratio = fixedDiv(v, divisor, bits);
      pole ||= ratio === undefined;
      return ratio ?? v;
    };
    const a = top.map((v) => toFixedCx(v, bits));
    const b = low.map((v) => toFixedCx(v, bits));
    const base = toFixedCx(q, bits);
    const x = toFixedCx(z, bits);
    let term = one;
    let power = one;
    let re = one.re;
    let im = 0n;
    let quiet = 0;
    for (let k = 0; k < count && quiet < 4 && !pole; k++) {
      term = fixedMul(term, x, bits);
      for (const v of a) term = fixedMul(term, complement(v, power), bits);
      for (const v of b) term = over(term, complement(v, power));
      const step: FixedCx = { re: -power.re, im: -power.im };
      for (let i = 0; i < extra; i++) term = fixedMul(term, step, bits);
      for (let i = 0; i > extra; i--) term = over(term, step);
      power = fixedMul(power, base, bits);
      term = over(term, { re: one.re - power.re, im: -power.im });
      re += term.re;
      im += term.im;
      quiet = magnitudeBits(term.re) + magnitudeBits(term.im) <= 8 ? quiet + 1 : 0;
    }
    if (pole) {
      if (bits > 2000) return { re: NaN, im: NaN };
      continue;
    }
    // 90 bits of the sum are left, or the sum is zero to 2000 bits.
    if (Math.max(magnitudeBits(re), magnitudeBits(im)) >= 90 || bits > 2000) {
      return { re: fromFixed(re, bits), im: fromFixed(im, bits) };
    }
  }
}

/** True when an upper parameter is `q^{-k}` for an integer `k >= 0`, so that the series ends. */
function endsLater(top: readonly Cx[], q: Cx): boolean {
  if (cxAbs(q) === 0) return top.some((v) => v.re === 1 && v.im === 0);
  return top.some((v) => {
    if (cxAbs(v) === 0) return false;
    const k = Math.round(-Math.log(cxAbs(v)) / Math.log(cxAbs(q)));
    if (k < 0 || k > MAX_TERMS) return false;
    const back = cxMul(v, cxPow(q, { re: k, im: 0 }));
    return cxAbs(cxSub(back, ONE)) <= 1e-14 * (k + 1);
  });
}
