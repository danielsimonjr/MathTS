/**
 * Orthogonal polynomials as `Poly1d` objects (power-basis coefficients): the Chebyshev families
 * `T`, `U`, `C`, `S`, the Gegenbauer polynomials and the generalized Laguerre polynomials
 * (`scipy.special.chebyt`, `chebyu`, `chebyc`, `chebys`, `gegenbauer`, `genlaguerre`).
 *
 * SciPy attaches the Gauss nodes and weights to its object. Here they are the results of
 * `rootsChebyshevT`, `rootsChebyshevU`, `rootsJacobi` and `rootsLaguerre`.
 *
 * The power basis is ill-conditioned for a large degree. To evaluate a polynomial of high degree,
 * use the value functions (`chebyshevT`, `evalChebyc`, `gegenbauerC`, `evalGenlaguerre`, ...).
 *
 * @packageDocumentation
 */
import { Poly1d } from '../../typed/polynomial/poly1d.js';

/** Largest degree of a power-basis result; the largest Chebyshev coefficients stay finite. */
const MAX_DEGREE = 500;

function checkArguments(name: string, n: unknown, monic: unknown): asserts n is number {
  if (typeof n !== 'number') throw new TypeError(`${name}: n must be a number, got ${typeof n}`);
  if (!Number.isInteger(n) || n < 0 || n > MAX_DEGREE) {
    throw new RangeError(`${name}: n must be an integer from 0 to ${MAX_DEGREE}, got ${n}`);
  }
  if (typeof monic !== 'boolean') throw new TypeError(`${name}: monic must be a boolean`);
}

function checkParameter(name: string, label: string, value: unknown): void {
  if (typeof value !== 'number') {
    throw new TypeError(`${name}: ${label} must be a number, got ${typeof value}`);
  }
  if (!Number.isFinite(value)) throw new RangeError(`${name}: ${label} must be finite`);
}

/** Exact descending coefficients of `p_{k+1} = step x p_k - p_{k-1}` from `p_0` and `p_1`. */
function chebyshevObject(n: number, monic: boolean, step: bigint, p0: bigint, p1: bigint): Poly1d {
  let previous = [p0];
  let current = [p1, 0n];
  if (n === 0) current = previous;
  for (let k = 1; k < n; k++) {
    const next = [...current.map((c) => step * c), 0n];
    for (const [i, c] of previous.entries()) next[i + 2] -= c;
    previous = current;
    current = next;
  }
  // Every lower coefficient divided by the leading power of 2 (or by 1) is a binary fraction.
  const lead = monic ? Number(current[0]) : 1;
  return new Poly1d(current.map((c) => Number(c) / lead));
}

/**
 * Chebyshev polynomial of the first kind `T_n` as a `Poly1d` (`scipy.special.chebyt`).
 * `chebyshevT(n, x)` gives its values, and `rootsChebyshevT(n)` its Gauss rule.
 *
 * @param n - Degree, `0 <= n <= 500`
 * @param monic - Scale the leading coefficient to 1 (default `false`)
 * @returns The polynomial, with coefficients in descending order
 *
 * @example
 * chebyt(3).coeffs // [4, 0, -3, 0]
 */
export function chebyt(n: number, monic = false): Poly1d {
  checkArguments('chebyt', n, monic);
  return chebyshevObject(n, monic, 2n, 1n, 1n);
}

/**
 * Chebyshev polynomial of the second kind `U_n` as a `Poly1d` (`scipy.special.chebyu`).
 * `chebyshevU(n, x)` gives its values, and `rootsChebyshevU(n)` its Gauss rule.
 *
 * @param n - Degree, `0 <= n <= 500`
 * @param monic - Scale the leading coefficient to 1 (default `false`)
 * @returns The polynomial, with coefficients in descending order
 *
 * @example
 * chebyu(3).coeffs // [8, 0, -4, 0]
 */
export function chebyu(n: number, monic = false): Poly1d {
  checkArguments('chebyu', n, monic);
  return chebyshevObject(n, monic, 2n, 1n, 2n);
}

/**
 * Rescaled Chebyshev polynomial `C_n(x) = 2 T_n(x / 2)` as a `Poly1d` (`scipy.special.chebyc`).
 * `evalChebyc(n, x)` gives its values. It is monic for `n >= 1`.
 *
 * @param n - Degree, `0 <= n <= 500`
 * @param monic - Scale the leading coefficient to 1 (default `false`)
 * @returns The polynomial, with coefficients in descending order
 *
 * @example
 * chebyc(3).coeffs // [1, 0, -3, 0]
 */
export function chebyc(n: number, monic = false): Poly1d {
  checkArguments('chebyc', n, monic);
  return chebyshevObject(n, monic, 1n, 2n, 1n);
}

/**
 * Rescaled Chebyshev polynomial `S_n(x) = U_n(x / 2)` as a `Poly1d` (`scipy.special.chebys`).
 * `evalChebys(n, x)` gives its values. It is monic.
 *
 * @param n - Degree, `0 <= n <= 500`
 * @param monic - Accepted for parity with SciPy; `S_n` is monic either way
 * @returns The polynomial, with coefficients in descending order
 *
 * @example
 * chebys(3).coeffs // [1, 0, -2, 0]
 */
export function chebys(n: number, monic = false): Poly1d {
  checkArguments('chebys', n, monic);
  return chebyshevObject(n, monic, 1n, 1n, 1n);
}

/**
 * Gegenbauer polynomial `C_n^(alpha)` as a `Poly1d` (`scipy.special.gegenbauer`).
 * `gegenbauerC(n, alpha, x)` gives its values, and `rootsJacobi(n, alpha - 1/2, alpha - 1/2)` its
 * Gauss rule. The coefficient of `x^(n-2k)` is `(-1)^k (alpha)_(n-k) 2^(n-2k) / (k! (n-2k)!)`.
 *
 * @param n - Degree, `0 <= n <= 500`
 * @param alpha - Parameter, `alpha > -1/2` and not 0
 * @param monic - Scale the leading coefficient to 1 (default `false`)
 * @returns The polynomial, with coefficients in descending order
 *
 * @example
 * gegenbauer(2, 1).coeffs // [4, 0, -1]
 */
export function gegenbauer(n: number, alpha: number, monic = false): Poly1d {
  checkArguments('gegenbauer', n, monic);
  checkParameter('gegenbauer', 'alpha', alpha);
  if (!(alpha > -0.5) || (alpha === 0 && n > 0)) {
    throw new RangeError(`gegenbauer: alpha must be above -1/2 and not 0, got ${alpha}`);
  }
  let lead = 1;
  if (!monic) for (let k = 0; k < n; k++) lead *= (2 * (alpha + k)) / (k + 1);
  const coeffs = new Array<number>(n + 1).fill(0);
  coeffs[0] = lead;
  for (let k = 0; 2 * k + 2 <= n; k++) {
    const d = n - 2 * k;
    coeffs[2 * k + 2] = (-coeffs[2 * k] * d * (d - 1)) / (4 * (k + 1) * (alpha + n - k - 1));
  }
  return new Poly1d(coeffs);
}

/**
 * Generalized Laguerre polynomial `L_n^(alpha)` as a `Poly1d` (`scipy.special.genlaguerre`).
 * `evalGenlaguerre(n, alpha, x)` gives its values, and `rootsLaguerre(n, alpha)` its Gauss rule.
 * The coefficient of `x^k` is `(-1)^k binom(n + alpha, n - k) / k!`.
 *
 * @param n - Degree, `0 <= n <= 500`
 * @param alpha - Parameter, `alpha > -1`
 * @param monic - Scale the leading coefficient to 1 (default `false`)
 * @returns The polynomial, with coefficients in descending order
 *
 * @example
 * genlaguerre(2, 1).coeffs // [0.5, -3, 3]
 */
export function genlaguerre(n: number, alpha: number, monic = false): Poly1d {
  checkArguments('genlaguerre', n, monic);
  checkParameter('genlaguerre', 'alpha', alpha);
  if (!(alpha > -1)) {
    throw new RangeError(`genlaguerre: alpha must be above -1, got ${alpha}`);
  }
  let lead = 1;
  if (!monic) for (let k = 1; k <= n; k++) lead /= -k;
  if (lead === 0) throw new RangeError('genlaguerre: the leading coefficient 1/n! underflows');
  const coeffs = [lead];
  for (let k = n - 1; k >= 0; k--) {
    coeffs.push((-coeffs[coeffs.length - 1] * (k + 1) * (k + 1 + alpha)) / (n - k));
  }
  return new Poly1d(coeffs);
}
