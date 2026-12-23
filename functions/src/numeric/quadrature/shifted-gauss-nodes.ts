/**
 * Gauss rules of the scaled and shifted classical weights (`scipy.special.roots_*`, #1632).
 *
 * Each rule is an exact linear map of a rule of `weighted-gauss-nodes.ts`; the header of each
 * function states the weight and the interval, so `sum(weights[i] * f(nodes[i]))` approximates
 * `integral(weight(x) * f(x))`. SciPy returns the tuple `(x, w)`; here the result is the object
 * `{ nodes, weights }`, and SciPy's `mu` (`mu=True`) is the sum of the weights.
 *
 * @packageDocumentation
 */

import { rootsLegendre } from './gauss-nodes.js';
import {
  rootsChebyshevT,
  rootsChebyshevU,
  rootsHermite,
  rootsJacobi,
  rootsLaguerre,
  type GaussRule,
} from './weighted-gauss-nodes.js';

/** Map a rule on `[-1, 1]` to `[0, 1]` and multiply the weights by `factor`. */
function toUnitInterval(rule: GaussRule, factor: number): GaussRule {
  return {
    nodes: rule.nodes.map((t) => (t + 1) / 2),
    weights: rule.weights.map((w) => w * factor),
  };
}

function finiteParameter(name: string, label: string, value: number): void {
  if (typeof value !== 'number') {
    throw new TypeError(`${name}: ${label} must be a number, got ${typeof value}`);
  }
  if (!Number.isFinite(value)) throw new RangeError(`${name}: ${label} must be finite`);
}

/**
 * Gauss rule of the Chebyshev polynomials `S_n(x) = U_n(x / 2)`: weight `sqrt(1 - (x/2)^2)` on
 * `[-2, 2]` (`scipy.special.roots_chebys`).
 *
 * @param n - Number of nodes, `n >= 1`
 * @returns Ascending nodes and their weights
 * @throws RangeError if `n` is not a positive integer
 *
 * @example
 * rootsChebys(2).nodes // [-1, 1] up to rounding
 */
export function rootsChebys(n: number): GaussRule {
  const { nodes, weights } = rootsChebyshevU(n);
  return { nodes: nodes.map((t) => 2 * t), weights: weights.map((w) => 2 * w) };
}

/**
 * Gauss–Gegenbauer rule: weight `(1 - x^2)^(alpha - 1/2)` on `[-1, 1]`
 * (`scipy.special.roots_gegenbauer`). `alpha = 0` is the Chebyshev T rule, `alpha = 1/2` the
 * Legendre rule and `alpha = 1` the Chebyshev U rule.
 *
 * @param n - Number of nodes, `n >= 1`
 * @param alpha - Gegenbauer parameter, `alpha > -1/2`
 * @returns Ascending nodes (exactly symmetric about 0) and their weights
 * @throws RangeError if `n` is not a positive integer or `alpha <= -1/2`
 *
 * @example
 * rootsGegenbauer(2, 1).nodes // [-0.5, 0.5] up to rounding
 */
export function rootsGegenbauer(n: number, alpha: number): GaussRule {
  finiteParameter('rootsGegenbauer', 'alpha', alpha);
  if (alpha <= -0.5) throw new RangeError('rootsGegenbauer: alpha must be > -1/2');
  let rule: GaussRule;
  if (alpha === 0) rule = rootsChebyshevT(n);
  else if (alpha === 1) rule = rootsChebyshevU(n);
  else rule = rootsJacobi(n, alpha - 0.5, alpha - 0.5);
  const { nodes, weights } = rule;
  for (let i = 0; i < n >> 1; i++) {
    const j = n - 1 - i;
    const x = (nodes[j] - nodes[i]) / 2;
    const w = (weights[i] + weights[j]) / 2;
    nodes[i] = -x;
    nodes[j] = x;
    weights[i] = w;
    weights[j] = w;
  }
  if (n % 2 === 1) nodes[n >> 1] = 0;
  return { nodes, weights };
}

/**
 * Generalized Gauss–Laguerre rule: weight `x^alpha exp(-x)` on `[0, inf)`
 * (`scipy.special.roots_genlaguerre`). The same function as {@link rootsLaguerre}, with `alpha`
 * required as in SciPy.
 *
 * @param n - Number of nodes, `n >= 1`
 * @param alpha - Exponent, `alpha > -1`
 * @returns Ascending nodes and their weights
 * @throws RangeError if `n` is not a positive integer or `alpha <= -1`
 *
 * @example
 * rootsGenlaguerre(1, 0.5).nodes // [1.5]
 */
export function rootsGenlaguerre(n: number, alpha: number): GaussRule {
  finiteParameter('rootsGenlaguerre', 'alpha', alpha);
  return rootsLaguerre(n, alpha);
}

/**
 * Gauss rule of the probabilists' Hermite polynomials `He_n`: weight `exp(-x^2 / 2)` on the real
 * line (`scipy.special.roots_hermitenorm`). The weights sum to `sqrt(2 pi)`.
 *
 * @param n - Number of nodes, `n >= 1`
 * @returns Ascending nodes and their weights
 * @throws RangeError if `n` is not a positive integer
 *
 * @example
 * rootsHermitenorm(2).nodes // [-1, 1] up to rounding
 */
export function rootsHermitenorm(n: number): GaussRule {
  const { nodes, weights } = rootsHermite(n);
  return { nodes: nodes.map((t) => t * Math.SQRT2), weights: weights.map((w) => w * Math.SQRT2) };
}

/**
 * Gauss rule of the shifted Chebyshev polynomials of the first kind: weight `1 / sqrt(x - x^2)` on
 * `[0, 1]` (`scipy.special.roots_sh_chebyt`).
 *
 * @param n - Number of nodes, `n >= 1`
 * @returns Ascending nodes and their weights
 * @throws RangeError if `n` is not a positive integer
 *
 * @example
 * rootsShChebyt(1) // { nodes: [0.5], weights: [Math.PI] }
 */
export function rootsShChebyt(n: number): GaussRule {
  return toUnitInterval(rootsChebyshevT(n), 1);
}

/**
 * Gauss rule of the shifted Chebyshev polynomials of the second kind: weight `sqrt(x - x^2)` on
 * `[0, 1]` (`scipy.special.roots_sh_chebyu`).
 *
 * @param n - Number of nodes, `n >= 1`
 * @returns Ascending nodes and their weights
 * @throws RangeError if `n` is not a positive integer
 *
 * @example
 * rootsShChebyu(1).nodes // [0.5]
 */
export function rootsShChebyu(n: number): GaussRule {
  return toUnitInterval(rootsChebyshevU(n), 0.25);
}

/**
 * Gauss rule of the shifted Jacobi polynomials `G_n^(p, q)`: weight `(1 - x)^(p - q) x^(q - 1)` on
 * `[0, 1]` (`scipy.special.roots_sh_jacobi`).
 *
 * @param n - Number of nodes, `n >= 1`
 * @param p - First parameter, `p > q - 1`
 * @param q - Second parameter, `q > 0`
 * @returns Ascending nodes and their weights
 * @throws RangeError if `n` is not a positive integer, `p - q <= -1` or `q <= 0`
 *
 * @example
 * rootsShJacobi(3, 1, 1) // the shifted Legendre rule
 */
export function rootsShJacobi(n: number, p: number, q: number): GaussRule {
  finiteParameter('rootsShJacobi', 'p', p);
  finiteParameter('rootsShJacobi', 'q', q);
  if (p - q <= -1 || q <= 0) {
    throw new RangeError('rootsShJacobi: the parameters must satisfy p - q > -1 and q > 0');
  }
  return toUnitInterval(rootsJacobi(n, p - q, q - 1), Math.pow(2, -p));
}

/**
 * Gauss rule of the shifted Legendre polynomials: weight 1 on `[0, 1]`
 * (`scipy.special.roots_sh_legendre`).
 *
 * @param n - Number of nodes, `n >= 1`
 * @returns Ascending nodes and their weights
 * @throws RangeError if `n` is not a positive integer
 *
 * @example
 * rootsShLegendre(1) // { nodes: [0.5], weights: [1] }
 */
export function rootsShLegendre(n: number): GaussRule {
  finiteParameter('rootsShLegendre', 'n', n);
  if (!Number.isInteger(n) || n < 1) {
    throw new RangeError('rootsShLegendre: n must be a positive integer');
  }
  return toUnitInterval(rootsLegendre(n), 0.5);
}
