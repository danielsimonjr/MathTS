/**
 * Extended elliptic functions: Arithmetic-Geometric Mean (`ArithmeticGeometricMean` / `agm`),
 * complementary complete elliptic integrals (`ellipticCK`, `ellipticCE`, `ellipticCPi`),
 * elliptic nome (`ellipticNome`, `InverseEllipticNomeQ`), Jacobi theta functions (`EllipticTheta`),
 * and Weierstrass elliptic functions (`WeierstrassP`, `InverseWeierstrassP`).
 *
 * - Complementary complete integrals use Bulirsch's `cel` algorithm (1969, Numerische
 *   Mathematik 13:305–315), avoiding cancellation near both `m = 0` and `m = 1`.
 * - Theta functions use rapidly convergent `q`-series (DLMF Ch. 20) plus Jacobi's imaginary
 *   transformation for `|q| > 0.5`.
 * - Weierstrass `P` and `InverseWeierstrassP` handle positive, negative, and zero discriminant
 *   invariants `(g2, g3)` via Jacobi elliptic functions and Carlson `RF` / incomplete `F` (DLMF Ch. 23).
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import { ellipticKScalar } from '@danielsimonjr/mathts-core/special';
import { carlsonRFScalar, ellipticFIncompleteScalar } from '../../wasm/special/wasm-bridge.js';
import { jacobiCN, jacobiDN, jacobiSN } from './jacobi-elliptic.js';

// =============================================================================
// Arithmetic-Geometric Mean (AGM)
// =============================================================================

/** Whether a product of this size has all its digits. */
function hasNormalSize(product: number): boolean {
  return product > 1e-290 && product < 1e300;
}

/** Real AGM for non-negative `a, b >= 0` (DLMF §19.8). */
function agmRealNonNeg(aInit: number, bInit: number): number {
  if (aInit === 0 || bInit === 0) return 0;
  if (!Number.isFinite(aInit) || !Number.isFinite(bInit)) return Infinity;
  let a = aInit;
  let b = bInit;
  for (let i = 0; i < 60; i++) {
    const aNext = 0.5 * a + 0.5 * b;
    const product = a * b;
    const bNext = hasNormalSize(product) ? Math.sqrt(product) : Math.sqrt(a) * Math.sqrt(b);
    if (Math.abs(aNext - bNext) <= 1e-16 * aNext) {
      return aNext;
    }
    a = aNext;
    b = bNext;
  }
  return 0.5 * a + 0.5 * b;
}

/** Complex AGM choosing the right-branch square root `Re(b_{n+1}/a_{n+1}) >= 0` (DLMF §19.8.1). */
function agmComplex(aInit: Complex, bInit: Complex): Complex {
  if (
    Number.isNaN(aInit.re) ||
    Number.isNaN(aInit.im) ||
    Number.isNaN(bInit.re) ||
    Number.isNaN(bInit.im)
  ) {
    return new Complex(NaN, NaN);
  }
  if ((aInit.re === 0 && aInit.im === 0) || (bInit.re === 0 && bInit.im === 0)) {
    return new Complex(0, 0);
  }
  let a = aInit;
  let b = bInit;
  // Check antipodal case a = -b -> 0
  if (Math.hypot(a.re + b.re, a.im + b.im) === 0) {
    return new Complex(0, 0);
  }
  for (let i = 0; i < 60; i++) {
    const aNext = new Complex(0.5 * a.re + 0.5 * b.re, 0.5 * a.im + 0.5 * b.im);
    // The sign of the root is chosen below.
    let bNext = hasNormalSize(a.abs() * b.abs()) ? a.mul(b).sqrt() : a.sqrt().mul(b.sqrt());
    // Choose sign of bNext so |aNext - bNext| <= |aNext + bNext| (right choice, DLMF §19.8.1)
    const dMinus = Math.hypot(aNext.re - bNext.re, aNext.im - bNext.im);
    const dPlus = Math.hypot(aNext.re + bNext.re, aNext.im + bNext.im);
    if (dPlus < dMinus) {
      bNext = new Complex(-bNext.re, -bNext.im);
    }
    if (Math.min(dMinus, dPlus) <= 1e-15 * Math.max(1e-300, aNext.abs())) {
      return aNext;
    }
    a = aNext;
    b = bNext;
  }
  return new Complex(0.5 * (a.re + b.re), 0.5 * (a.im + b.im));
}

/**
 * Arithmetic-Geometric Mean `agm(a, b)` (Mathematica `ArithmeticGeometricMean`, DLMF §19.8).
 *
 * For non-negative real `a, b`, returns a real `number`. For `Complex` inputs (or mixed real/complex),
 * returns a `Complex` result using the standard right-branch choice. For real negative inputs with
 * `a < 0, b < 0`, returns `-agm(-a, -b)` (matching real scaling homogeneity; opposite-sign real
 * inputs return `Complex` via `agmComplex`).
 *
 * @param a - First real or complex value
 * @param b - Second real or complex value
 * @returns `agm(a, b)`
 * @throws TypeError if either argument is not a number or `Complex`
 *
 * @example
 * ArithmeticGeometricMean(1, 2) // 1.4567910310469068
 */
export function ArithmeticGeometricMean(a: number, b: number): number;
export function ArithmeticGeometricMean(a: Complex, b: number | Complex): Complex;
export function ArithmeticGeometricMean(a: number, b: Complex): Complex;
export function ArithmeticGeometricMean(a: number | Complex, b: number | Complex): number | Complex;
export function ArithmeticGeometricMean(
  a: number | Complex,
  b: number | Complex
): number | Complex {
  if (typeof a === 'number' && typeof b === 'number') {
    if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
    if (a === 0 || b === 0) {
      if (!Number.isFinite(a) || !Number.isFinite(b)) return NaN;
      return 0;
    }
    if (a > 0 && b > 0) return agmRealNonNeg(a, b);
    if (a < 0 && b < 0) return -agmRealNonNeg(-a, -b);
    return NaN;
  }
  const ca = typeof a === 'number' ? new Complex(a, 0) : a;
  const cb = typeof b === 'number' ? new Complex(b, 0) : b;
  if (!(ca instanceof Complex) || !(cb instanceof Complex)) {
    throw new TypeError('ArithmeticGeometricMean: expected number or Complex arguments');
  }
  return agmComplex(ca, cb);
}

/**
 * Alias for {@link ArithmeticGeometricMean} (`agm(a, b)`).
 */
export const agm = ArithmeticGeometricMean;

// =============================================================================
// Bulirsch `cel` and Complementary Complete Elliptic Integrals
// =============================================================================

/**
 * Bulirsch's general complete elliptic integral `cel(kc, p, a, b)` (1969, Numer. Math. 13:305–315).
 *
 * Evaluates `int_0^{pi/2} (a cos^2 t + b sin^2 t) / ((cos^2 t + p sin^2 t) sqrt(cos^2 t + kc^2 sin^2 t)) dt`
 * without subtractive cancellation across `kc in (0, 1]`.
 */
function bulirschCel(kcInit: number, pInit: number, aInit: number, bInit: number): number {
  if (kcInit === 0) return Infinity;
  let kc = Math.abs(kcInit);
  let e = kc;
  let m = 1;
  let p = pInit;
  let a = aInit;
  let b = bInit;

  if (p > 0) {
    p = Math.sqrt(p);
    b = b / p;
  } else {
    let f = kc * kc;
    let q = 1 - f;
    const g = 1 - p;
    f = f - p;
    q = q * (b - a * p);
    p = Math.sqrt(f / g);
    a = (a - b) / g;
    b = -q / (g * g * p) + a * p;
  }

  for (let i = 0; i < 60; i++) {
    const f = a;
    a = a + b / p;
    let g = e / p;
    b = 2 * (b + f * g);
    p = g + p;
    g = m;
    m = kc + m;
    if (Math.abs(g - kc) <= g * 1e-15) {
      break;
    }
    kc = 2 * Math.sqrt(e);
    e = kc * m;
  }
  return (Math.PI / 2) * ((a * m + b) / (m * (m + p)));
}

/**
 * Complementary complete elliptic integral of the first kind `ellipticCK(m) = K(1 - m)`.
 *
 * Accurate across `m in (0, 1]` including near `m = 0` and `m = 1` via `K(1 - m) = pi / (2 * agm(1, sqrt(m)))`.
 *
 * @param m - Parameter in `[0, 1]`
 * @returns `K(1 - m)` (`Infinity` at `m = 0`, `pi/2` at `m = 1`, `NaN` outside `[0, 1]`)
 */
export function ellipticCKScalar(m: number): number {
  if (Number.isNaN(m) || m < 0 || m > 1) return NaN;
  if (m === 0) return Infinity;
  if (m === 1) return Math.PI / 2;
  return Math.PI / (2 * agmRealNonNeg(1, Math.sqrt(m)));
}

/**
 * Complementary complete elliptic integral of the second kind `ellipticCE(m) = E(1 - m)`.
 *
 * Uses Bulirsch's positive-term `cel(sqrt(m), 1, 1, m)` so precision stays ~1e-15 even at `m = 1e-14`.
 *
 * @param m - Parameter in `[0, 1]`
 * @returns `E(1 - m)` (`1` at `m = 0`, `pi/2` at `m = 1`, `NaN` outside `[0, 1]`)
 */
export function ellipticCEScalar(m: number): number {
  if (Number.isNaN(m) || m < 0 || m > 1) return NaN;
  if (m === 0) return 1;
  if (m === 1) return Math.PI / 2;
  return bulirschCel(Math.sqrt(m), 1, 1, m);
}

/**
 * Complementary complete elliptic integral of the third kind `ellipticCPi(n, m) = Pi(n, 1 - m)`.
 *
 * Computed via Bulirsch's `cel(sqrt(m), 1 - n, 1, 1)` (returning the Cauchy principal value for `n > 1`
 * and `Infinity` at `n = 1` or `m = 0`).
 *
 * @param n - Characteristic parameter
 * @param m - Complementary parameter in `[0, 1]`
 * @returns `Pi(n, 1 - m)`
 */
export function ellipticCPiScalar(n: number, m: number): number {
  if (Number.isNaN(n) || Number.isNaN(m) || m < 0 || m > 1) return NaN;
  if (n === 1) return Infinity;
  if (m === 0) return n < 1 ? Infinity : -Infinity;
  if (m === 1) {
    if (n < 1) return Math.PI / (2 * Math.sqrt(1 - n));
    return 0; // Cauchy principal value of int_0^{pi/2} dtheta / (1 - n sin^2 theta) for n > 1
  }
  return bulirschCel(Math.sqrt(m), 1 - n, 1, 1);
}

// =============================================================================
// Elliptic Nome and Inverse Elliptic Nome
// =============================================================================

/**
 * Elliptic nome `q(m) = exp(-pi * K(1 - m) / K(m))` (MATLAB `ellipticNome`, Mathematica `EllipticNomeQ`).
 *
 * Supports all real `m <= 1`: for `m in [0, 1]`, uses the exact power series near `m = 0` and
 * `exp(-pi * K'(m) / K(m))` elsewhere; for `m < 0`, uses the imaginary-modulus relation
 * `q(m) = -q(-m / (1 - m))` (DLMF §19.5.5).
 *
 * @param m - Real parameter `m <= 1`
 * @returns Elliptic nome `q(m)` in `(-1, 1]`
 */
export function ellipticNomeScalar(m: number): number {
  if (Number.isNaN(m) || m > 1) return NaN;
  if (m === 0) return 0;
  if (m === 1) return 1;
  if (m === -Infinity) return -1;
  if (m < 0) {
    const u = -m / (1 - m);
    return -ellipticNomeScalar(u);
  }
  if (m < 1e-4) {
    // DLMF §19.5.5 series avoids cancellation in K'/K as m -> 0+
    const m2 = m * m;
    return (
      m / 16 +
      m2 / 32 +
      (21 * m2 * m) / 1024 +
      (31 * m2 * m2) / 2048 +
      (6257 * m2 * m2 * m) / 524288
    );
  }
  return Math.exp((-Math.PI * ellipticCKScalar(m)) / ellipticKScalar(m));
}

/**
 * Inverse elliptic nome `m(q)` solving `ellipticNome(m) = q` (Mathematica `InverseEllipticNomeQ`, DLMF §22.2.2).
 *
 * Computed via `m(q) = (theta_2(0, q) / theta_3(0, q))^4` for `0 <= q <= 0.5`, Jacobi's imaginary
 * transformation `m(q) = 1 - m(exp(pi^2 / ln q))` for `0.5 < q < 1`, and `m(-q) = -m(q) / (1 - m(q))`
 * for `-1 < q < 0`.
 *
 * @param q - Elliptic nome in `[-1, 1]`
 * @returns Elliptic parameter `m`
 */
export function inverseEllipticNomeQScalar(q: number): number {
  if (Number.isNaN(q) || q < -1 || q > 1) return NaN;
  if (q === 0) return 0;
  if (q === 1) return 1;
  if (q === -1) return -Infinity;
  if (q < 0) {
    const aq = -q;
    if (aq > 0.3) {
      // 1 - m(aq) = m(exp(pi^2 / ln(aq))) avoids catastrophic cancellation in 1 - u
      const qPrime = Math.exp((Math.PI * Math.PI) / Math.log(aq));
      const uComp = inverseEllipticNomeQScalar(qPrime);
      return -(1 - uComp) / uComp;
    }
    const u = inverseEllipticNomeQScalar(aq);
    return -u / (1 - u);
  }
  if (q > 0.5) {
    const qPrime = Math.exp((Math.PI * Math.PI) / Math.log(q));
    return 1 - inverseEllipticNomeQScalar(qPrime);
  }
  // m(q) = 16 * q * (sum_{n>=0} q^{n(n+1)} / (1 + 2 * sum_{n>=1} q^{n^2}))^4
  let s2 = 0;
  for (let n = 0; n <= 20; n++) {
    const term = Math.pow(q, n * (n + 1));
    s2 += term;
    if (term <= s2 * 1e-17) break;
  }
  let s3 = 1;
  for (let n = 1; n <= 20; n++) {
    const term = 2 * Math.pow(q, n * n);
    s3 += term;
    if (term <= s3 * 1e-17) break;
  }
  const ratio = s2 / s3;
  const r2 = ratio * ratio;
  return 16 * q * r2 * r2;
}

// =============================================================================
// Jacobi Theta Functions EllipticTheta(a, u, q)
// =============================================================================

/** Direct `q`-series evaluation of `theta_a(u, q)` for `|q| <= 0.55` (DLMF §20.2.1–20.2.4). */
function thetaDirect(a: 1 | 2 | 3 | 4, u: number, q: number): number {
  if (a === 1) {
    if (q === 0) return 0;
    const pref = 2 * Math.pow(q, 0.25);
    let sum = 0;
    for (let n = 0; n <= 40; n++) {
      const qPow = Math.pow(q, n * (n + 1));
      const sign = n % 2 === 0 ? 1 : -1;
      const term = sign * qPow * Math.sin((2 * n + 1) * u);
      sum += term;
      if (qPow <= 1e-17 * Math.max(1, Math.abs(sum))) break;
    }
    return pref * sum;
  }
  if (a === 2) {
    if (q === 0) return 0;
    const pref = 2 * Math.pow(q, 0.25);
    let sum = 0;
    for (let n = 0; n <= 40; n++) {
      const qPow = Math.pow(q, n * (n + 1));
      const term = qPow * Math.cos((2 * n + 1) * u);
      sum += term;
      if (qPow <= 1e-17 * Math.max(1, Math.abs(sum))) break;
    }
    return pref * sum;
  }
  // a === 3 or a === 4
  const alt = a === 4 ? -1 : 1;
  let sum = 1;
  for (let n = 1; n <= 40; n++) {
    const qPow = Math.pow(q, n * n);
    const sign = alt === -1 && n % 2 === 1 ? -1 : 1;
    const term = 2 * sign * qPow * Math.cos(2 * n * u);
    sum += term;
    if (Math.abs(qPow) <= 1e-17 * Math.max(1, Math.abs(sum))) break;
  }
  return sum;
}

/**
 * Jacobi imaginary transformation for `theta_a(u, q)` when `0.5 < q < 1` (DLMF §20.7.30–20.7.33).
 *
 * With `alpha = -ln(q) / pi > 0`, `q' = exp(-pi / alpha) < 6.5e-7`, and `u` reduced to `[-pi/2, pi/2]`:
 *   theta_1(u, q) = sqrt(1/alpha) * exp(-u^2 / (pi*alpha)) * sum ... (hyperbolic in u / alpha)
 * Using exact `exp(-pi * (n + s)^2 / alpha)` factored into `exp(-(u - (n + s)*pi)^2 / (pi*alpha))`
 * keeps every exponent bounded and avoids overflow!
 */
function thetaJacobiTransform(a: 1 | 2 | 3 | 4, uRaw: number, q: number): number {
  // Reduce u modulo pi using periodicity/quasi-periodicity:
  // theta_3, theta_4 have period pi; theta_1, theta_2 flip sign on u -> u + pi
  const k = Math.round(uRaw / Math.PI);
  const u = uRaw - k * Math.PI;
  if (a === 1 && u === 0) return 0;
  const periodSign = (a === 1 || a === 2) && Math.abs(k) % 2 === 1 ? -1 : 1;

  const negLnQ = -Math.log(q); // = pi * alpha > 0
  const pref = Math.sqrt(Math.PI / negLnQ);

  // DLMF §20.7.30–20.7.33 rewritten via Gaussian sums over shifted lattice points:
  //   theta_3(u, q) = sqrt(pi / (-ln q)) * sum_{n=-inf}^{inf} exp(-(u + n*pi)^2 / (-ln q))
  //   theta_4(u, q) = sqrt(pi / (-ln q)) * sum_{n=-inf}^{inf} exp(-(u + (n + 0.5)*pi)^2 / (-ln q))
  //   theta_2(u, q) = sqrt(pi / (-ln q)) * sum_{n=-inf}^{inf} (-1)^n * exp(-(u + n*pi)^2 / (-ln q))
  //   theta_1(u, q) = sqrt(pi / (-ln q)) * sum_{n=-inf}^{inf} (-1)^n * exp(-(u + (n - 0.5)*pi)^2 / (-ln q))
  // Wait: check theta_1 sign at u > 0 small:
  //   For n=0: -(u - pi/2)^2, for n=1: -(u + pi/2)^2 with (-1)^1 -> +(exp(-(u-pi/2)^2) - exp(-(u+pi/2)^2)) > 0!
  //   Check u = 0: n=0 gives +exp(-pi^2/4), n=1 gives -exp(-pi^2/4), n=-1 gives -exp(-9pi^2/4), n=2 gives +exp(-9pi^2/4) -> 0!
  let sum = 0;
  for (let n = -8; n <= 8; n++) {
    let shift: number;
    let sign = 1;
    if (a === 3) {
      shift = u + n * Math.PI;
    } else if (a === 4) {
      shift = u + (n + 0.5) * Math.PI;
    } else if (a === 2) {
      shift = u + n * Math.PI;
      sign = Math.abs(n) % 2 === 0 ? 1 : -1;
    } else {
      shift = u + (n - 0.5) * Math.PI;
      sign = Math.abs(n) % 2 === 0 ? 1 : -1;
    }
    const arg = -(shift * shift) / negLnQ;
    if (arg > -745) {
      sum += sign * Math.exp(arg);
    }
  }
  return periodSign * pref * sum;
}

/**
 * Jacobi elliptic theta function `EllipticTheta(a, u, q)` for `a in {1, 2, 3, 4}` (Mathematica
 * `EllipticTheta`, `mpmath.jtheta`, DLMF Ch. 20).
 *
 * Uses the rapidly convergent `q`-series for `|q| <= 0.5` and Jacobi's imaginary transformation
 * (Gaussian lattice sum) for `0.5 < q < 1` so precision stays `< 1e-14` even as `q -> 1^-`.
 *
 * @param a - Theta index (`1`, `2`, `3`, or `4`)
 * @param u - Real argument (radians)
 * @param q - Elliptic nome (`|q| < 1`; must satisfy `q >= 0` for `a = 1, 2` on real inputs)
 * @returns `theta_a(u, q)`
 * @throws TypeError if arguments are not numbers
 * @throws RangeError if `a` is not `1`, `2`, `3`, or `4`, or `|q| >= 1`
 *
 * @example
 * EllipticTheta(1, 0.5, 0.2) // 0.5879083840695392
 * EllipticTheta(3, 0.5, 0.9) // 0.5090256917897011
 */
export function EllipticTheta(a: number, u: number, q: number): number {
  if (typeof a !== 'number' || typeof u !== 'number' || typeof q !== 'number') {
    throw new TypeError('EllipticTheta: expected numeric arguments (a, u, q)');
  }
  if (a !== 1 && a !== 2 && a !== 3 && a !== 4) {
    throw new RangeError('EllipticTheta: index a must be 1, 2, 3, or 4');
  }
  if (Number.isNaN(u) || Number.isNaN(q)) return NaN;
  if (!Number.isFinite(u) || !Number.isFinite(q)) return NaN;
  if (Math.abs(q) >= 1) {
    throw new RangeError('EllipticTheta: nome q must satisfy |q| < 1');
  }
  if ((a === 1 || a === 2) && q < 0) {
    return NaN;
  }
  if (q > 0.5) {
    return thetaJacobiTransform(a, u, q);
  }
  return thetaDirect(a, u, q);
}

// =============================================================================
// Weierstrass Elliptic Function P(z; g2, g3) and InverseWeierstrassP
// =============================================================================

/** Roots of the Weierstrass cubic `4 e^3 - g2 e - g3`, by the sign of its discriminant. */
export type CubicRoots =
  | { kind: 'three-real'; e1: number; e2: number; e3: number }
  | { kind: 'one-real'; e2: number; alpha: number; beta: number }
  | { kind: 'degenerate'; c: number; sign: 0 | 1 | -1 };

/**
 * Solve the depressed cubic `4 e^3 - g2 e - g3 = 0` (DLMF §23.3).
 * Discriminant `Delta = g2^3 - 27 g3^2`.
 */
export function solveWeierstrassCubic(g2: number, g3: number): CubicRoots {
  const delta = g2 * g2 * g2 - 27 * g3 * g3;
  if (g2 === 0 && g3 === 0) {
    return { kind: 'degenerate', c: 0, sign: 0 };
  }
  const scale = Math.max(Math.abs(g2) ** 3, 27 * g3 * g3);
  if (Math.abs(delta) <= 1e-14 * scale) {
    // Double root: g2 = 12 c^2, g3 = +- 8 c^3
    const c = Math.sqrt(Math.max(0, g2 / 12));
    return { kind: 'degenerate', c, sign: g3 < 0 ? 1 : -1 };
  }
  if (delta > 0) {
    // Three distinct real roots via trigonometric form: e^3 - (g2/4)e - g3/4 = 0
    const r = Math.sqrt(g2 / 3);
    const cos3Theta = Math.max(-1, Math.min(1, (3 * Math.sqrt(3) * g3) / (g2 * Math.sqrt(g2))));
    const theta = Math.acos(cos3Theta) / 3;
    const roots = [
      r * Math.cos(theta),
      r * Math.cos(theta - (2 * Math.PI) / 3),
      r * Math.cos(theta + (2 * Math.PI) / 3),
    ];
    // Polish each root with 2 Newton iterations on 4e^3 - g2 e - g3
    for (let i = 0; i < 3; i++) {
      let e = roots[i];
      for (let it = 0; it < 3; it++) {
        const f = 4 * e * e * e - g2 * e - g3;
        const fp = 12 * e * e - g2;
        if (fp !== 0) e -= f / fp;
      }
      roots[i] = e;
    }
    roots.sort((u, v) => v - u); // e1 > e2 > e3
    return { kind: 'three-real', e1: roots[0], e2: roots[1], e3: roots[2] };
  }
  // delta < 0: one real root e2 via Cardano's formula
  const p = -g2 / 4;
  const q = -g3 / 4;
  const disc = Math.sqrt((q * q) / 4 + (p * p * p) / 27);
  let e2 = Math.cbrt(-q / 2 + disc) + Math.cbrt(-q / 2 - disc);
  for (let it = 0; it < 4; it++) {
    const f = 4 * e2 * e2 * e2 - g2 * e2 - g3;
    const fp = 12 * e2 * e2 - g2;
    if (fp !== 0) e2 -= f / fp;
  }
  // Remaining quadratic: e^2 + e2*e + (e2^2 - g2/4) = 0 -> -e2/2 +- i*beta
  const alpha = -0.5 * e2;
  const beta = Math.sqrt(Math.max(0, 0.75 * e2 * e2 - g2 / 4));
  return { kind: 'one-real', e2, alpha, beta };
}

/** Complex Jacobi `sn(u + i*v | m)` via addition theorem (DLMF §22.8.1). */
function complexJacobiSN(u: number, v: number, m: number): Complex {
  const snU = jacobiSN(u, m);
  const cnU = jacobiCN(u, m);
  const dnU = jacobiDN(u, m);
  const m1 = 1 - m;
  const snV = jacobiSN(v, m1);
  const cnV = jacobiCN(v, m1);
  const dnV = jacobiDN(v, m1);
  const denom = cnV * cnV + m * snU * snU * snV * snV;
  return new Complex((snU * dnV) / denom, (cnU * dnU * snV * cnV) / denom);
}

/** Complex Jacobi `cn(u + i*v | m)` via addition theorem (DLMF §22.8.2). */
function complexJacobiCN(u: number, v: number, m: number): Complex {
  const snU = jacobiSN(u, m);
  const cnU = jacobiCN(u, m);
  const dnU = jacobiDN(u, m);
  const m1 = 1 - m;
  const snV = jacobiSN(v, m1);
  const cnV = jacobiCN(v, m1);
  const dnV = jacobiDN(v, m1);
  const denom = cnV * cnV + m * snU * snU * snV * snV;
  return new Complex((cnU * cnV) / denom, (-snU * dnU * snV * dnV) / denom);
}

/**
 * `P(z; g2, g3)` by its Laurent series at 0 (DLMF §23.9), or undefined where `|z|` is not small
 * against the periods. The closed forms cancel near the pole.
 */
function weierstrassNearPole(z: Complex, g2: number, g3: number): Complex | undefined {
  const size =
    z.abs() * Math.max(Math.sqrt(Math.sqrt(Math.abs(g2))), Math.cbrt(Math.sqrt(Math.abs(g3))));
  if (!(size < 0.5) || size === 0) return undefined;
  const square = z.mul(z);
  // P = z^-2 (1 + sum_(k >= 2) c_k z^(2k))
  const c = [0, 0, g2 / 20, g3 / 28];
  let power = square.mul(square);
  let sum = scaleComplex(power, c[2]);
  power = power.mul(square);
  sum = sum.add(scaleComplex(power, c[3]));
  for (let k = 4; k <= 16; k++) {
    let value = 0;
    for (let j = 2; j <= k - 2; j++) value += c[j] * c[k - j];
    c.push((3 * value) / ((2 * k + 1) * (k - 3)));
    power = power.mul(square);
    sum = sum.add(scaleComplex(power, c[k]));
  }
  return sum.add(new Complex(1, 0)).div(square);
}

/** Parse `(g2OrPair, g3?)` accepting both Mathematica `[g2, g3]` and 3-arg `(g2, g3)`. */
function parseInvariants(
  fnName: string,
  g2OrPair: number | readonly [number, number],
  g3?: number
): [number, number] {
  if (Array.isArray(g2OrPair)) {
    if (
      g2OrPair.length !== 2 ||
      typeof g2OrPair[0] !== 'number' ||
      typeof g2OrPair[1] !== 'number'
    ) {
      throw new TypeError(`${fnName}: invariants pair must be [g2, g3] of two numbers`);
    }
    return [g2OrPair[0], g2OrPair[1]];
  }
  if (typeof g2OrPair === 'number' && typeof g3 === 'number') {
    return [g2OrPair, g3];
  }
  throw new TypeError(`${fnName}: expected (z, [g2, g3]) or (z, g2, g3)`);
}

/** Multiply a `Complex` value by a real scalar `s`. */
function scaleComplex(c: Complex, s: number): Complex {
  return new Complex(c.re * s, c.im * s);
}

/** Complex Carlson symmetric integral `RF(x, y, z)` via duplication algorithm (DLMF §19.36.1). */
function complexCarlsonRF(xInit: Complex, yInit: Complex, zInit: Complex): Complex {
  let x = xInit;
  let y = yInit;
  let z = zInit;
  for (let i = 0; i < 40; i++) {
    const sx = x.sqrt();
    const sy = y.sqrt();
    const sz = z.sqrt();
    const lam = sx.mul(sy).add(sy.mul(sz)).add(sz.mul(sx));
    x = scaleComplex(x.add(lam), 0.25);
    y = scaleComplex(y.add(lam), 0.25);
    z = scaleComplex(z.add(lam), 0.25);
    const mean = scaleComplex(x.add(y).add(z), 1 / 3);
    const dx = mean.sub(x).div(mean).abs();
    const dy = mean.sub(y).div(mean).abs();
    const dz = mean.sub(z).div(mean).abs();
    if (Math.max(dx, dy, dz) < 1e-4) {
      const X = mean.sub(x).div(mean);
      const Y = mean.sub(y).div(mean);
      const Z = mean.sub(z).div(mean);
      const e2 = X.mul(Y).add(Y.mul(Z)).add(Z.mul(X));
      const e3 = X.mul(Y).mul(Z);
      const e2Sq = e2.mul(e2);
      // 1 - e2/10 + e3/14 + e2^2/24 - 3*e2*e3/44
      const poly = new Complex(1, 0)
        .sub(scaleComplex(e2, 0.1))
        .add(scaleComplex(e3, 1 / 14))
        .add(scaleComplex(e2Sq, 1 / 24))
        .sub(scaleComplex(e2.mul(e3), 3 / 44));
      return poly.div(mean.sqrt());
    }
  }
  const mean = scaleComplex(x.add(y).add(z), 1 / 3);
  return new Complex(1, 0).div(mean.sqrt());
}

/**
 * Weierstrass elliptic function `P(z; g2, g3)` (Mathematica `WeierstrassP`, DLMF Ch. 23).
 *
 * Accepts either Mathematica pair notation `WeierstrassP(z, [g2, g3])` or 3-argument form
 * `WeierstrassP(z, g2, g3)`. Supports real `number` or `Complex` `z` and all real invariants
 * `(g2, g3)` (positive, negative, and zero discriminant).
 *
 * @param z - Real or complex argument
 * @param g2OrPair - Invariant `g2` or pair `[g2, g3]`
 * @param g3Opt - Invariant `g3` when passed as 3 arguments
 * @returns `P(z; g2, g3)`
 * @throws TypeError if arguments have invalid types
 *
 * @example
 * WeierstrassP(0.5, [16, 0]) // ~4.1014...
 */
export function WeierstrassP(z: number, invariants: readonly [number, number]): number;
export function WeierstrassP(z: number, g2: number, g3: number): number;
export function WeierstrassP(z: Complex, invariants: readonly [number, number]): Complex;
export function WeierstrassP(z: Complex, g2: number, g3: number): Complex;
export function WeierstrassP(
  z: number | Complex,
  g2OrPair: number | readonly [number, number],
  g3Opt?: number
): number | Complex {
  const [g2, g3] = parseInvariants('WeierstrassP', g2OrPair, g3Opt);
  if (typeof z !== 'number' && !(z instanceof Complex)) {
    throw new TypeError('WeierstrassP: z must be a number or Complex');
  }
  const isC = z instanceof Complex;
  if (Number.isNaN(g2) || Number.isNaN(g3)) {
    return isC ? new Complex(NaN, NaN) : NaN;
  }
  if (!Number.isFinite(g2) || !Number.isFinite(g3)) {
    return isC ? new Complex(NaN, NaN) : NaN;
  }

  const cubic = solveWeierstrassCubic(g2, g3);

  if (!isC) {
    if (Number.isNaN(z)) return NaN;
    if (z === 0) return Infinity;
    if (!Number.isFinite(z)) return NaN;

    if (cubic.kind === 'degenerate') {
      if (cubic.sign === 0) return 1 / (z * z);
      const s = Math.sqrt(3 * cubic.c);
      if (cubic.sign === 1) {
        const sh = Math.sinh(z * s);
        return cubic.c + (3 * cubic.c) / (sh * sh);
      }
      const sn = Math.sin(z * s);
      return -cubic.c + (3 * cubic.c) / (sn * sn);
    }

    const near = weierstrassNearPole(new Complex(z, 0), g2, g3);
    if (near !== undefined) return near.re;

    if (cubic.kind === 'three-real') {
      const { e1, e2, e3 } = cubic;
      const m = (e2 - e3) / (e1 - e3);
      const s = Math.sqrt(e1 - e3);
      const sn = jacobiSN(z * s, m);
      return e3 + (e1 - e3) / (sn * sn);
    }

    // Delta < 0: one real root e2
    const { e2 } = cubic;
    const H = Math.sqrt(3 * e2 * e2 - g2 / 4);
    const m = 0.5 - (3 * e2) / (4 * H);
    const cn = jacobiCN(2 * z * Math.sqrt(H), m);
    return e2 + H * ((1 + cn) / (1 - cn));
  }

  // Complex z
  if (Number.isNaN(z.re) || Number.isNaN(z.im)) return new Complex(NaN, NaN);
  if (z.re === 0 && z.im === 0) return new Complex(Infinity, 0);

  if (cubic.kind === 'degenerate') {
    if (cubic.sign === 0) return new Complex(1, 0).div(z.mul(z));
    const s = Math.sqrt(3 * cubic.c);
    const zs = scaleComplex(z, s);
    if (cubic.sign === 1) {
      const sh = zs.sinh();
      return new Complex(cubic.c, 0).add(new Complex(3 * cubic.c, 0).div(sh.mul(sh)));
    }
    const sn = zs.sin();
    return new Complex(-cubic.c, 0).add(new Complex(3 * cubic.c, 0).div(sn.mul(sn)));
  }

  const near = weierstrassNearPole(z, g2, g3);
  if (near !== undefined) return near;

  if (cubic.kind === 'three-real') {
    const { e1, e2, e3 } = cubic;
    const m = (e2 - e3) / (e1 - e3);
    const s = Math.sqrt(e1 - e3);
    const sn = complexJacobiSN(z.re * s, z.im * s, m);
    return new Complex(e3, 0).add(new Complex(e1 - e3, 0).div(sn.mul(sn)));
  }

  const { e2 } = cubic;
  const H = Math.sqrt(3 * e2 * e2 - g2 / 4);
  const m = 0.5 - (3 * e2) / (4 * H);
  const s = 2 * Math.sqrt(H);
  const cn = complexJacobiCN(z.re * s, z.im * s, m);
  const onePlus = new Complex(1 + cn.re, cn.im);
  const oneMinus = new Complex(1 - cn.re, -cn.im);
  return new Complex(e2, 0).add(scaleComplex(onePlus.div(oneMinus), H));
}

/**
 * Inverse Weierstrass elliptic function `InverseWeierstrassP(p, [g2, g3])` solving
 * `WeierstrassP(z, [g2, g3]) = p` (Mathematica `InverseWeierstrassP`, DLMF §23.6.34).
 *
 * Uses `carlsonRF(p - e1, p - e2, p - e3)` for positive discriminant (`p >= e1`), exact real
 * `ellipticF` inversion for negative discriminant (`p >= e2`), closed forms for zero discriminant,
 * and complex Carlson `RF` whenever the inverse is complex.
 *
 * @param p - Real or complex target value
 * @param g2OrPair - Invariant `g2` or pair `[g2, g3]`
 * @param g3Opt - Invariant `g3` when passed as 3 arguments
 * @returns `z` such that `WeierstrassP(z, [g2, g3]) = p`
 * @throws TypeError if arguments have invalid types
 *
 * @example
 * InverseWeierstrassP(4.1014..., [16, 0]) // ~0.5
 */
export function InverseWeierstrassP(
  p: number | Complex,
  invariants: readonly [number, number]
): number | Complex;
export function InverseWeierstrassP(p: number | Complex, g2: number, g3: number): number | Complex;
export function InverseWeierstrassP(
  p: number | Complex,
  g2OrPair: number | readonly [number, number],
  g3Opt?: number
): number | Complex {
  const [g2, g3] = parseInvariants('InverseWeierstrassP', g2OrPair, g3Opt);
  if (typeof p !== 'number' && !(p instanceof Complex)) {
    throw new TypeError('InverseWeierstrassP: p must be a number or Complex');
  }
  const isC = p instanceof Complex;
  if (Number.isNaN(g2) || Number.isNaN(g3)) {
    return isC ? new Complex(NaN, NaN) : NaN;
  }
  if (!isC) {
    if (Number.isNaN(p)) return NaN;
    if (p === Infinity) return 0;
  }

  const cubic = solveWeierstrassCubic(g2, g3);

  if (!isC) {
    if (cubic.kind === 'degenerate') {
      if (cubic.sign === 0) {
        return p >= 0 ? 1 / Math.sqrt(p) : new Complex(0, 1 / Math.sqrt(-p));
      }
      const s = Math.sqrt(3 * cubic.c);
      if (cubic.sign === 1 && p > cubic.c) {
        return Math.asinh(Math.sqrt((3 * cubic.c) / (p - cubic.c))) / s;
      }
      if (cubic.sign === -1 && p >= 2 * cubic.c) {
        return Math.asin(Math.sqrt((3 * cubic.c) / (p + cubic.c))) / s;
      }
    } else if (cubic.kind === 'three-real') {
      const { e1, e2, e3 } = cubic;
      if (p >= e1) {
        return carlsonRFScalar(p - e1, p - e2, p - e3);
      }
      return complexCarlsonRF(
        new Complex(p - e1, 0),
        new Complex(p - e2, 0),
        new Complex(p - e3, 0)
      );
    } else {
      const { e2, alpha, beta } = cubic;
      if (p >= e2) {
        const H = Math.sqrt(3 * e2 * e2 - g2 / 4);
        const m = 0.5 - (3 * e2) / (4 * H);
        // cos(phi) = (p - e2 - H) / (p - e2 + H)
        const phi = 2 * Math.atan(Math.sqrt(H / (p - e2)));
        const fVal =
          phi <= Math.PI / 2
            ? ellipticFIncompleteScalar(phi, m)
            : 2 * ellipticKScalar(m) - ellipticFIncompleteScalar(Math.PI - phi, m);
        return fVal / (2 * Math.sqrt(H));
      }
      return complexCarlsonRF(
        new Complex(p - alpha, -beta),
        new Complex(p - e2, 0),
        new Complex(p - alpha, beta)
      );
    }
  }

  // General complex p (or degenerate branch cut)
  const cp = isC ? p : new Complex(p, 0);
  if (Number.isNaN(cp.re) || Number.isNaN(cp.im)) return new Complex(NaN, NaN);
  if (cubic.kind === 'three-real') {
    return complexCarlsonRF(
      cp.sub(new Complex(cubic.e1, 0)),
      cp.sub(new Complex(cubic.e2, 0)),
      cp.sub(new Complex(cubic.e3, 0))
    );
  }
  if (cubic.kind === 'one-real') {
    return complexCarlsonRF(
      cp.sub(new Complex(cubic.alpha, cubic.beta)),
      cp.sub(new Complex(cubic.e2, 0)),
      cp.sub(new Complex(cubic.alpha, -cubic.beta))
    );
  }
  if (cubic.sign === 0) {
    return new Complex(1, 0).div(cp.sqrt());
  }
  const c1 = cubic.sign === 1 ? cubic.c : -cubic.c;
  const c2 = cubic.sign === 1 ? -2 * cubic.c : 2 * cubic.c;
  return complexCarlsonRF(
    cp.sub(new Complex(c1, 0)),
    cp.sub(new Complex(c1, 0)),
    cp.sub(new Complex(c2, 0))
  );
}
