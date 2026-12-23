/**
 * The Hermite, Laguerre and Jacobi polynomials as `Poly1d` objects with power-basis coefficients
 * (`scipy.special.hermite`, `hermitenorm`, `laguerre`, `jacobi`).
 *
 * SciPy attaches the Gauss nodes and weights to its object. Here `rootsHermite`, `rootsLaguerre`
 * and `rootsJacobi` give them.
 *
 * The power basis is ill-conditioned for a large degree. To evaluate a polynomial of high degree,
 * use the value functions `hermiteH`, `laguerreL` and `jacobiP`.
 *
 * @packageDocumentation
 */

import { Poly1d } from '../../typed/polynomial/poly1d.js';
import { integerArgument, realArgument } from '../elementwise-args.js';

/** Largest degree; the leading coefficients of the Hermite polynomials stay finite. */
const MAX_DEGREE = 250;

/** Largest degree of `laguerre`: 170! is the last finite factorial. */
const MAX_LAGUERRE_DEGREE = 170;

function checkArguments(fn: string, n: unknown, monic: unknown, max = MAX_DEGREE): void {
  const degree = integerArgument(fn, 'n', n, 0);
  if (degree > max) throw new RangeError(`${fn}: n must be at most ${max}, got ${degree}`);
  if (typeof monic !== 'boolean') throw new TypeError(`${fn}: monic must be a boolean`);
}

function checkExponent(fn: string, label: string, value: unknown): number {
  const v = realArgument(fn, label, value);
  if (!(v > -1) || v === Infinity) {
    throw new RangeError(`${fn}: ${label} must be finite and above -1, got ${v}`);
  }
  return v;
}

/** `Σ_k (-1)^k n! / (k! (n-2k)! 2^k) (step x)^(n-2k)` in exact integers. */
function hermiteObject(n: number, monic: boolean, step: bigint): Poly1d {
  const coeffs = new Array<bigint>(n + 1).fill(0n);
  // He_n: 1, -n(n-1)/2, ...; H_n(x) has 2^(n-k) in the place of 1.
  let c = step ** BigInt(n);
  coeffs[0] = c;
  for (let k = 0; 2 * k + 2 <= n; k++) {
    const d = BigInt(n - 2 * k);
    c = (-c * d * (d - 1n)) / (2n * step * BigInt(k + 1));
    coeffs[2 * k + 2] = c;
  }
  // The leading coefficient is a power of 2, so the monic coefficients are exact fractions.
  const lead = monic ? Number(coeffs[0]) : 1;
  return new Poly1d(coeffs.map((v) => Number(v) / lead));
}

/**
 * Physicist's Hermite polynomial `H_n` as a `Poly1d` (`scipy.special.hermite`), orthogonal with
 * the weight `exp(-x²)`. `hermiteH(n, x)` gives its values and `rootsHermite(n)` its Gauss rule.
 *
 * @param n - Degree, an integer from 0 to 250
 * @param monic - Scale the leading coefficient to 1 (default `false`)
 * @returns The polynomial, with coefficients in descending order
 * @example
 * hermite(3).coeffs // [8, 0, -12, 0]
 */
export function hermite(n: number, monic = false): Poly1d {
  checkArguments('hermite', n, monic);
  return hermiteObject(n, monic, 2n);
}

/**
 * Probabilist's Hermite polynomial `He_n` as a `Poly1d` (`scipy.special.hermitenorm`), orthogonal
 * with the weight `exp(-x²/2)`. It is monic.
 *
 * @param n - Degree, an integer from 0 to 250
 * @param monic - Accepted for parity with SciPy; `He_n` is monic either way
 * @returns The polynomial, with coefficients in descending order
 * @example
 * hermitenorm(3).coeffs // [1, 0, -3, 0]
 */
export function hermitenorm(n: number, monic = false): Poly1d {
  checkArguments('hermitenorm', n, monic);
  return hermiteObject(n, monic, 1n);
}

/**
 * Laguerre polynomial `L_n` as a `Poly1d` (`scipy.special.laguerre`), orthogonal on `[0, ∞)` with
 * the weight `exp(-x)`. `laguerreL(n, x)` gives its values and `rootsLaguerre(n)` its Gauss rule.
 *
 * @param n - Degree, an integer from 0 to 170
 * @param monic - Scale the leading coefficient to 1 (default `false`)
 * @returns The polynomial, with coefficients in descending order
 * @example
 * laguerre(2).coeffs // [0.5, -2, 1]
 */
export function laguerre(n: number, monic = false): Poly1d {
  checkArguments('laguerre', n, monic, MAX_LAGUERRE_DEGREE);
  // The coefficient of x^k is (-1)^k binom(n, k) / k!, and (-1)^(n-k) binom(n, k) n!/k! when monic.
  let numerator = 1n;
  let factorial = 1n;
  if (!monic) for (let k = 2n; k <= BigInt(n); k++) factorial *= k;
  const coeffs: number[] = [];
  for (let k = n; k >= 0; k--) {
    const sign = (monic ? n - k : k) % 2 === 0 ? 1 : -1;
    // `numerator` is binom(n, k) n!/k!; without `monic` the common factor n! is divided out.
    coeffs.push((sign * Number(numerator)) / (monic ? 1 : Number(factorial)));
    if (k > 0) numerator = (numerator * BigInt(k) * BigInt(k)) / BigInt(n - k + 1);
  }
  return new Poly1d(coeffs.map((c) => (c === 0 ? 0 : c)));
}

/**
 * Jacobi polynomial `P_n^(α,β)` as a `Poly1d` (`scipy.special.jacobi`), orthogonal on `[-1, 1]`
 * with the weight `(1-x)^α (1+x)^β`. `jacobiP(n, alpha, beta, x)` gives its values and
 * `rootsJacobi(n, alpha, beta)` its Gauss rule.
 *
 * The differential equation gives each coefficient from the two above it.
 *
 * @param n - Degree, an integer from 0 to 250
 * @param alpha - Exponent of `1 - x`, above -1
 * @param beta - Exponent of `1 + x`, above -1
 * @param monic - Scale the leading coefficient to 1 (default `false`)
 * @returns The polynomial, with coefficients in descending order
 * @example
 * jacobi(2, 0, 0).coeffs // [1.5, 0, -0.5]
 */
export function jacobi(n: number, alpha: number, beta: number, monic = false): Poly1d {
  checkArguments('jacobi', n, monic);
  const a = checkExponent('jacobi', 'alpha', alpha);
  const b = checkExponent('jacobi', 'beta', beta);
  // Leading coefficient Π_{k=1}^n (n + k + α + β) / (2k). At n = 1 and α + β = -2 it is not 0,
  // because both exponents are above -1.
  let lead = 1;
  if (!monic) for (let k = 1; k <= n; k++) lead *= (n + k + a + b) / (2 * k);
  const coeffs = [lead];
  for (let k = n - 1; k >= 0; k--) {
    const above = coeffs[n - k - 1];
    const twoAbove = k + 2 <= n ? coeffs[n - k - 2] : 0;
    coeffs.push(
      (-(k + 1) * ((k + 2) * twoAbove + (b - a) * above)) / ((n - k) * (n + k + a + b + 1))
    );
  }
  return new Poly1d(coeffs.map((c) => (c === 0 ? 0 : c)));
}
