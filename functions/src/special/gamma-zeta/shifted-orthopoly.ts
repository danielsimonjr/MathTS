/**
 * Shifted classical orthogonal polynomials as `Poly1d` objects (`scipy.special.sh_*`) and the
 * radial Zernike polynomials (Wolfram `ZernikeR`), #1632.
 *
 * The coefficients of `shChebyt`, `shChebyu` and `shLegendre` are computed with exact integer
 * arithmetic, and each one is the double nearest to the true coefficient. (SciPy multiplies out
 * the roots, so its coefficients carry a rounding error.) The Gauss nodes and weights that SciPy
 * attaches to the object are the results of `rootsShChebyt`, `rootsShChebyu`, `rootsShJacobi` and
 * `rootsShLegendre`.
 *
 * @packageDocumentation
 */

import { Poly1d } from '../../typed/polynomial/poly1d.js';
import {
  broadcastKernel,
  integerArgument,
  realArgument,
  type BroadcastFunction,
} from '../broadcast-kernel.js';
import { jacobiP } from './polygamma-orthopoly.js';

/** Largest degree of a power-basis result: above it a coefficient exceeds the largest double. */
const MAX_POWER_BASIS_DEGREE = 400;

function checkPolyDegree(name: string, n: number): number {
  const degree = integerArgument(name, 'n', n, 0);
  if (degree > MAX_POWER_BASIS_DEGREE) {
    throw new RangeError(`${name}: n must be <= ${MAX_POWER_BASIS_DEGREE}, got ${degree}`);
  }
  return degree;
}

/** The quotient `a / b` of two big integers as the nearest double (to about 60 correct bits). */
function ratioToNumber(a: bigint, b: bigint): number {
  const direct = Number(a) / Number(b);
  if (Number.isFinite(direct) && b === 1n) return direct;
  const negative = a < 0n !== b < 0n;
  const p = a < 0n ? -a : a;
  const q = b < 0n ? -b : b;
  if (p === 0n) return 0;
  // Scale the quotient to more than 60 bits before the conversion.
  const shift = Math.max(0, 64 + q.toString(2).length - p.toString(2).length);
  const scaled = Number((p << BigInt(shift)) / q);
  const value =
    scaled / Math.pow(2, Math.min(shift, 1000)) / Math.pow(2, Math.max(0, shift - 1000));
  return negative ? -value : value;
}

/** Exact descending coefficients to a `Poly1d`, divided by the leading one when `monic`. */
function polyFromBigInts(descending: readonly bigint[], monic: boolean): Poly1d {
  const divisor = monic ? descending[0] : 1n;
  return new Poly1d(descending.map((c) => ratioToNumber(c, divisor)));
}

function checkMonic(name: string, monic: unknown): boolean {
  if (typeof monic !== 'boolean') throw new TypeError(`${name}: monic must be a boolean`);
  return monic;
}

/** `p_{k+1} = (4x - 2) p_k - p_{k-1}`, ascending big-integer coefficients, from `p_0 = 1` and `p1`. */
function shiftedChebyshev(n: number, p1: readonly bigint[]): bigint[] {
  let previous: bigint[] = [1n];
  if (n === 0) return previous;
  let current = [...p1];
  for (let k = 1; k < n; k++) {
    const next = new Array<bigint>(k + 2).fill(0n);
    for (let i = 0; i <= k; i++) {
      next[i + 1] += 4n * current[i];
      next[i] -= 2n * current[i];
      if (i < k) next[i] -= previous[i];
    }
    previous = current;
    current = next;
  }
  return current.reverse();
}

/**
 * Shifted Chebyshev polynomial of the first kind `T*_n(x) = T_n(2x - 1)` as a `Poly1d`
 * (`scipy.special.sh_chebyt`).
 *
 * @param n - Degree, `0 <= n <= 400`
 * @param monic - When `true`, scale the leading coefficient to 1 (default `false`)
 * @returns The polynomial, coefficients in descending order
 * @throws TypeError if `n` is not a number or `monic` is not a boolean
 * @throws RangeError if `n` is not an integer in `[0, 400]`
 *
 * @example
 * shChebyt(3).coeffs // [32, -48, 18, -1]
 */
export function shChebyt(n: number, monic = false): Poly1d {
  const degree = checkPolyDegree('shChebyt', n);
  return polyFromBigInts(shiftedChebyshev(degree, [-1n, 2n]), checkMonic('shChebyt', monic));
}

/**
 * Shifted Chebyshev polynomial of the second kind `U*_n(x) = U_n(2x - 1)` as a `Poly1d`
 * (`scipy.special.sh_chebyu`).
 *
 * @param n - Degree, `0 <= n <= 400`
 * @param monic - When `true`, scale the leading coefficient to 1 (default `false`)
 * @returns The polynomial, coefficients in descending order
 * @throws TypeError if `n` is not a number or `monic` is not a boolean
 * @throws RangeError if `n` is not an integer in `[0, 400]`
 *
 * @example
 * shChebyu(2).coeffs // [16, -16, 3]
 */
export function shChebyu(n: number, monic = false): Poly1d {
  const degree = checkPolyDegree('shChebyu', n);
  return polyFromBigInts(shiftedChebyshev(degree, [-2n, 4n]), checkMonic('shChebyu', monic));
}

/**
 * Shifted Legendre polynomial `P*_n(x) = P_n(2x - 1)` as a `Poly1d` (`scipy.special.sh_legendre`).
 * The coefficient of `x^k` is `(-1)^(n+k) C(n, k) C(n + k, k)`.
 *
 * @param n - Degree, `0 <= n <= 400`
 * @param monic - When `true`, scale the leading coefficient to 1 (default `false`)
 * @returns The polynomial, coefficients in descending order
 * @throws TypeError if `n` is not a number or `monic` is not a boolean
 * @throws RangeError if `n` is not an integer in `[0, 400]`
 *
 * @example
 * shLegendre(2).coeffs // [6, -6, 1]
 */
export function shLegendre(n: number, monic = false): Poly1d {
  const degree = checkPolyDegree('shLegendre', n);
  const ascending: bigint[] = [];
  let product = 1n;
  for (let k = 0; k <= degree; k++) {
    if (k > 0) {
      // C(n,k) C(n+k,k) from the previous product: times (n-k+1)(n+k) / k^2.
      product = (product * BigInt((degree - k + 1) * (degree + k))) / BigInt(k * k);
    }
    ascending.push((degree + k) % 2 === 0 ? product : -product);
  }
  return polyFromBigInts(ascending.reverse(), checkMonic('shLegendre', monic));
}

/**
 * Shifted Jacobi polynomial `G_n^(p, q)(x) = P_n^(p-q, q-1)(2x - 1) / C(2n + p - 1, n)` as a
 * `Poly1d` (`scipy.special.sh_jacobi`). It is orthogonal on `[0, 1]` for the weight
 * `(1 - x)^(p - q) x^(q - 1)`.
 *
 * The normalisation of SciPy makes the leading coefficient 1, so `monic` changes nothing; the
 * parameter exists for signature parity.
 *
 * @param n - Degree, `0 <= n <= 400`
 * @param p - First parameter, `p > q - 1`
 * @param q - Second parameter, `q > 0`
 * @param monic - Accepted for parity with SciPy; the result is monic either way
 * @returns The polynomial, coefficients in descending order
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError if `n` is not an integer in `[0, 400]`, `p - q <= -1` or `q <= 0`
 *
 * @example
 * shJacobi(2, 3, 2).coeffs // [1, -1, 0.2]
 */
export function shJacobi(n: number, p: number, q: number, monic = false): Poly1d {
  const degree = checkPolyDegree('shJacobi', n);
  realArgument('shJacobi', 'p', p);
  realArgument('shJacobi', 'q', q);
  checkMonic('shJacobi', monic);
  if (!(p - q > -1) || !(q > 0) || !Number.isFinite(p)) {
    throw new RangeError('shJacobi: the parameters must satisfy p - q > -1 and q > 0');
  }
  // c_n = 1 and c_k / c_{k+1} = -(k+1)(q+k) / ((n-k)(n+k+p)).
  const descending = [1];
  for (let k = degree - 1; k >= 0; k--) {
    const last = descending[descending.length - 1];
    descending.push((-last * ((k + 1) * (q + k))) / ((degree - k) * (degree + k + p)));
  }
  return new Poly1d(descending);
}

function zernikeRadialScalar(n: number, m: number, r: number): number {
  integerArgument('ZernikeR', 'n', n, 0);
  const order = Math.abs(integerArgument('ZernikeR', 'm', m));
  if (Number.isNaN(r)) return NaN;
  const gap = n - order;
  if (gap < 0 || gap % 2 !== 0) return 0;
  return Math.pow(r, order) * jacobiP(gap / 2, 0, order, 2 * r * r - 1);
}

/**
 * Radial Zernike polynomial `R_n^m(r)` (Wolfram `ZernikeR[n, m, r]`), normalised by
 * `R_n^m(1) = 1`: `R_n^m(r) = r^m P_((n-m)/2)^(0, m)(2 r^2 - 1)`.
 *
 * It is 0 when `n - |m|` is negative or odd. The polynomials are orthogonal on the unit disk;
 * `integral_0^1 R_n^m(r)^2 r dr = 1 / (2n + 2)`. Each argument may be a flat vector.
 *
 * @param n - Radial degree, a non-negative integer
 * @param m - Azimuthal order, an integer; only `|m|` matters
 * @param r - Radius (any real number)
 * @returns `R_n^m(r)`
 * @throws TypeError if an argument is not a number or a flat numeric vector
 * @throws RangeError if `n` or `m` is not an integer, or `n` is negative
 *
 * @example
 * ZernikeR(4, 2, 0.5) // -0.5
 */
export const ZernikeR: BroadcastFunction<[n: number, m: number, r: number]> =
  /* @__PURE__ */ broadcastKernel('ZernikeR', zernikeRadialScalar);
