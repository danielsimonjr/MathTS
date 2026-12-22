/**
 * Fixed-order Gauss-Legendre quadrature (`fixedQuad`) and Newton-Cotes quadrature weights
 * and error coefficients (`newtonCotes`), mirroring `scipy.integrate.fixed_quad` and
 * `scipy.integrate.newton_cotes`.
 *
 * @packageDocumentation
 */

import { _lgamma as logGamma } from '@danielsimonjr/mathts-core/special';
import { checkFiniteLimits } from './adaptive-quad.js';
import { rootsLegendre } from './gauss-nodes.js';

/** Result returned by {@link newtonCotes}: quadrature weights and error term coefficient. */
export interface NewtonCotesResult {
  /** Weights `a_0, ..., a_N` such that `∫_{x_0}^{x_N} f(x) dx ≈ Δx · Σ a_i f(x_i)`. */
  weights: number[];
  /** Error coefficient `B_N` matching `scipy.integrate.newton_cotes`. */
  errorCoeff: number;
}

/**
 * Single-interval `n`-point Gauss-Legendre quadrature of `f` over `[a, b]`.
 *
 * Unlike `gaussQuad(f, a, b, n)` (which interprets `n >= 6` as composite subintervals),
 * `fixedQuad` always uses a single `n`-point Gauss-Legendre rule on `[a, b]` for any positive
 * integer `n >= 1`, matching `scipy.integrate.fixed_quad(func, a, b, n=5)`. Exact for
 * polynomials of degree up to `2n - 1`.
 *
 * @param f - Scalar integrand function
 * @param a - Finite lower limit
 * @param b - Finite upper limit
 * @param n - Number of Gauss-Legendre quadrature points (positive integer, default `5`)
 * @returns Approximate definite integral
 * @throws TypeError when `f` is not a function or arguments are not numbers
 * @throws RangeError when limits are not finite or `n` is not a positive integer
 *
 * @example
 * fixedQuad((x) => x ** 7, 0, 1, 4) // => 0.125 (exact for degree <= 7)
 * fixedQuad(Math.sin, 0, Math.PI, 10) // => ~2
 */
export function fixedQuad(f: (x: number) => number, a: number, b: number, n: number = 5): number {
  if (typeof f !== 'function') {
    throw new TypeError('fixedQuad: integrand f must be a function');
  }
  if (typeof a !== 'number' || typeof b !== 'number') {
    throw new TypeError('fixedQuad: integration limits must be numbers');
  }
  if (typeof n !== 'number') {
    throw new TypeError('fixedQuad: n must be a positive integer');
  }
  checkFiniteLimits(a, b, 'fixedQuad');
  if (!Number.isInteger(n) || n < 1) {
    throw new RangeError('fixedQuad: n must be a positive integer');
  }
  if (a === b) return 0;

  const { nodes, weights } = rootsLegendre(n);
  const half = 0.5 * (b - a);
  const mid = 0.5 * (a + b);
  let sum = 0;
  for (let i = 0; i < n; i++) {
    sum += weights[i] * f(mid + half * nodes[i]);
  }
  return half * sum;
}

// Exact rational coefficients for equally spaced closed Newton-Cotes rules N = 1..14,
// matching scipy.integrate._quadrature._builtincoeffs: [na, da, vi, nb, db].
type BuiltinCotesRow = readonly [number, number, readonly number[], number, number];
const BUILTIN_NEWTON_COTES: Readonly<Record<number, BuiltinCotesRow>> = {
  1: [1, 2, [1, 1], -1, 12],
  2: [1, 3, [1, 4, 1], -1, 90],
  3: [3, 8, [1, 3, 3, 1], -3, 80],
  4: [2, 45, [7, 32, 12, 32, 7], -8, 945],
  5: [5, 288, [19, 75, 50, 50, 75, 19], -275, 12096],
  6: [1, 140, [41, 216, 27, 272, 27, 216, 41], -9, 1400],
  7: [7, 17280, [751, 3577, 1323, 2989, 2989, 1323, 3577, 751], -8183, 518400],
  8: [4, 14175, [989, 5888, -928, 10496, -4540, 10496, -928, 5888, 989], -2368, 467775],
  9: [9, 89600, [2857, 15741, 1080, 19344, 5778, 5778, 19344, 1080, 15741, 2857], -4671, 394240],
  10: [
    5,
    299376,
    [16067, 106300, -48525, 272400, -260550, 427368, -260550, 272400, -48525, 106300, 16067],
    -673175,
    163459296,
  ],
  11: [
    11,
    87091200,
    [
      2171465, 13486539, -3237113, 25226685, -9595542, 15493566, 15493566, -9595542, 25226685,
      -3237113, 13486539, 2171465,
    ],
    -2224234463,
    237758976000,
  ],
  12: [
    1,
    5255250,
    [
      1364651, 9903168, -7587864, 35725120, -51491295, 87516288, -87797136, 87516288, -51491295,
      35725120, -7587864, 9903168, 1364651,
    ],
    -3012,
    875875,
  ],
  13: [
    13,
    402361344000,
    [
      8181904909, 56280729661, -31268252574, 156074417954, -151659573325, 206683437987,
      -43111992612, -43111992612, 206683437987, -151659573325, 156074417954, -31268252574,
      56280729661, 8181904909,
    ],
    -2639651053,
    344881152000,
  ],
  14: [
    7,
    2501928000,
    [
      90241897, 710986864, -770720657, 3501442784, -6625093363, 12630121616, -16802270373,
      19534438464, -16802270373, 12630121616, -6625093363, 3501442784, -770720657, 710986864,
      90241897,
    ],
    -3740727473,
    1275983280000,
  ],
};

/** Integrate `sum_k poly[k] * u^k` symmetrically over `[-half, half]`. */
function integrateSymPoly(poly: readonly number[], half: number): number {
  let sum = 0;
  let power = half;
  const halfSq = half * half;
  for (let k = 0; k < poly.length; k += 2) {
    sum += (poly[k] * 2 * power) / (k + 1);
    power *= halfSq;
  }
  return sum;
}

/**
 * Compute weights and error coefficient for closed Newton-Cotes numerical integration,
 * matching `scipy.integrate.newton_cotes(rn, equal=0)`.
 *
 * Given order `N` (equally spaced nodes `0, 1, ..., N`) or explicit relative node positions
 * `rn = [x_0, ..., x_N]` with `x_0 = 0` and `x_N = N`, returns `{ weights, errorCoeff }`
 * satisfying:
 *
 * `∫_{x_0}^{x_N} f(x) dx = Δx · Σ_{i=0}^{N} weights[i] · f(x_i) + errorCoeff · Δx^{p+1} · f^{(p)}(ξ)`
 *
 * where `Δx = (x_N - x_0) / N` and `p = N + 2` for equally spaced even `N` (otherwise `N + 1`).
 *
 * @param rn - Integer order `N >= 1` for equally spaced nodes, or relative positions starting at `0` and ending at `N`
 * @param equal - When `true` (or `1`), enforce equally spaced nodes of order `N`
 * @returns `{ weights, errorCoeff }`
 * @throws TypeError on invalid argument types
 * @throws RangeError when `N < 1`, positions do not start at `0` / end at `N`, or nodes are not distinct
 *
 * @example
 * newtonCotes(2) // Simpson's 1/3 rule: { weights: [1/3, 4/3, 1/3], errorCoeff: -1/90 }
 * newtonCotes([0, 0.5, 2]) // Unequally spaced quadratic rule
 */
export function newtonCotes(
  rn: number | readonly number[],
  equal: boolean | number = false
): NewtonCotesResult {
  let isEqual = Boolean(equal);
  let N: number;
  let nodes: number[];

  if (typeof rn === 'number') {
    if (!Number.isInteger(rn) || rn < 1) {
      throw new RangeError('newtonCotes: integer order rn must be >= 1');
    }
    N = rn;
    nodes = Array.from({ length: N + 1 }, (_, i) => i);
    isEqual = true;
  } else if (Array.isArray(rn)) {
    if (rn.length < 2) {
      throw new RangeError('newtonCotes: rn array must contain at least 2 positions');
    }
    for (let i = 0; i < rn.length; i++) {
      if (typeof rn[i] !== 'number' || !Number.isFinite(rn[i])) {
        throw new TypeError('newtonCotes: rn positions must be finite numbers');
      }
    }
    N = rn.length - 1;
    if (isEqual) {
      nodes = Array.from({ length: N + 1 }, (_, i) => i);
    } else {
      nodes = rn.slice();
      let allUnitDiff = true;
      for (let i = 1; i < nodes.length; i++) {
        if (nodes[i] - nodes[i - 1] !== 1) {
          allUnitDiff = false;
          break;
        }
      }
      if (allUnitDiff && nodes[0] === 0) isEqual = true;
    }
  } else {
    throw new TypeError('newtonCotes: rn must be a positive integer or an array of positions');
  }

  if (isEqual && Object.hasOwn(BUILTIN_NEWTON_COTES, N)) {
    const [na, da, vi, nb, db] = BUILTIN_NEWTON_COTES[N];
    const weights = vi.map((v) => (na * v) / da);
    return { weights, errorCoeff: nb / db };
  }

  if (nodes[0] !== 0 || nodes[N] !== N) {
    throw new RangeError('newtonCotes: sample positions must start at 0 and end at N');
  }

  const m = N + 1;
  const half = N / 2;
  const t = new Float64Array(m);
  for (let i = 0; i < m; i++) {
    t[i] = nodes[i] - half;
  }
  for (let i = 0; i < m; i++) {
    for (let j = i + 1; j < m; j++) {
      if (t[i] === t[j]) {
        throw new RangeError('newtonCotes: sample positions must be distinct');
      }
    }
  }

  // Build nodal polynomial omega(u) = prod_{j=0}^N (u - t_j) on the symmetric interval [-N/2, N/2].
  let omega: number[] = [1];
  for (let j = 0; j < m; j++) {
    const tj = t[j];
    const next = new Array<number>(omega.length + 1).fill(0);
    for (let k = 0; k < omega.length; k++) {
      next[k] -= omega[k] * tj;
      next[k + 1] += omega[k];
    }
    omega = next;
  }

  // Compute weights by exact symmetric integration of each Lagrange basis polynomial omega(u) / (u - t_i).
  const weights = new Array<number>(m);
  const quotient = new Array<number>(m);
  for (let i = 0; i < m; i++) {
    const ti = t[i];
    quotient[N] = omega[m];
    for (let k = N - 1; k >= 0; k--) {
      quotient[k] = omega[k + 1] + ti * quotient[k + 1];
    }
    let denom = 1;
    for (let j = 0; j < m; j++) {
      if (j !== i) denom *= ti - t[j];
    }
    weights[i] = integrateSymPoly(quotient, half) / denom;
  }

  // Compute Peano error constant directly from the nodal polynomial (zero cancellation).
  const evenEqual = N % 2 === 0 && isEqual;
  const power = evenEqual ? N + 2 : N + 1;
  const errPoly = evenEqual ? [0, ...omega] : omega;
  const integral = integrateSymPoly(errPoly, half);
  const errorCoeff = integral * Math.exp(-logGamma(power + 1));
  return { weights, errorCoeff };
}
