import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { logSumExp2 } from '../family-core/tail-math.js';
import { requireFinite, requirePositive } from '../parametric-families/family-helper.js';
import { defineQuantileFamily, powerDifference, scaledLog } from './quantile-family.js';

/** Largest order below which `E |X|^n` exists when a tail behaves like `p^power`. */
const tailLimit = (power: f64): f64 => (power < 0 ? -1 / power : Infinity);

/** Read one number or a pair `[lower, upper]`. */
function pairOf(fn: string, name: string, value: number | readonly [number, number]): [f64, f64] {
  const pair: readonly unknown[] = Array.isArray(value) ? value : [value, value];
  if (pair.length !== 2) throw new RangeError(`${fn}: ${name} must be a number or two numbers`);
  const [a, b] = pair.map((v) => _numberArg(fn, name, v));
  requireFinite(fn, name, a);
  requireFinite(fn, name, b);
  return [a, b];
}

/**
 * Tukey lambda distribution, given by its quantile function
 * `mu + sigma (p^lambda - (1 - p)^lambda) / lambda` (the logistic law for `lambda = 0`).
 *
 * SciPy: `tukeylambda(lam, loc, scale)`; Wolfram: `TukeyLambdaDistribution[lambda, mu, sigma]`. A
 * pair for `lambda` or `sigma` gives each tail its own value, as in
 * `TukeyLambdaDistribution[{l1, l2}, mu, {s1, s2}]`:
 * `mu + s1 (p^l1 - 1) / l1 - s2 ((1 - p)^l2 - 1) / l2`.
 *
 * @param lambda - Shape, or `[lower, upper]`; the support is bounded where it is positive
 * @param mu - Location (default 0)
 * @param sigma - Scale > 0, or `[lower, upper]` (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * tukeyLambdaDist(2).support(); // [-0.5, 0.5]
 * ```
 */
export function tukeyLambdaDist(
  lambda: number | readonly [number, number],
  mu: number = 0,
  sigma: number | readonly [number, number] = 1
): Distribution {
  const fn = 'tukeyLambdaDist';
  _noIgnoredOptions(fn, arguments, 3);
  const [l1, l2] = pairOf(fn, 'lambda', lambda);
  mu = _numberArg(fn, 'mu', mu);
  requireFinite(fn, 'mu', mu);
  const [s1, s2] = pairOf(fn, 'sigma', sigma);
  requirePositive(fn, 'sigma', s1);
  requirePositive(fn, 'sigma', s2);
  const symmetric = l1 === l2 && s1 === s2;
  return defineQuantileFamily(
    {
      support: [l1 > 0 ? -s1 / l1 : -Infinity, l2 > 0 ? s2 / l2 : Infinity],
      quantile: (lp, lq) => s1 * powerDifference(l1, lp) - s2 * powerDifference(l2, lq),
      logSparsity: (lp, lq) =>
        logSumExp2(Math.log(s1) + scaledLog(l1 - 1, lp), Math.log(s2) + scaledLog(l2 - 1, lq)),
      momentLimit: Math.min(tailLimit(l1), tailLimit(l2)),
      mode: symmetric && (l1 <= 1 || l1 >= 2) ? 0 : undefined,
    },
    mu
  );
}

/**
 * Wakeby distribution, given by its quantile function
 * `mu + alpha/beta (1 - (1 - p)^beta) - gamma/delta (1 - (1 - p)^-delta)`.
 * Wolfram: `WakebyDistribution[alpha, beta, gamma, delta, mu]`.
 *
 * The parameters must give an increasing quantile function: `gamma >= 0`, `alpha + gamma > 0`, and
 * `beta + delta >= 0` when both `alpha` and `gamma` are nonzero and `alpha` is negative.
 *
 * @param alpha - Scale of the first part
 * @param beta - Shape of the first part
 * @param gamma - Scale >= 0 of the second part (default 0)
 * @param delta - Shape of the second part; the upper tail is heavy for `delta > 0` (default 0)
 * @param mu - Lower end of the support (default 0)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * wakebyDist(1, 1).cdf(0.25); // 0.25, the uniform law
 * ```
 */
export function wakebyDist(
  alpha: number,
  beta: number,
  gamma: number = 0,
  delta: number = 0,
  mu: number = 0
): Distribution {
  const fn = 'wakebyDist';
  _noIgnoredOptions(fn, arguments, 5);
  const values = { alpha, beta, gamma, delta, mu };
  for (const [name, value] of Object.entries(values)) {
    requireFinite(fn, name, _numberArg(fn, name, value));
  }
  if (!(gamma >= 0) || !(alpha + gamma > 0) || (alpha < 0 && !(beta + delta >= 0))) {
    throw new RangeError(
      `${fn}: gamma >= 0, alpha + gamma > 0 and, for alpha < 0, beta + delta >= 0 must hold`
    );
  }
  const secondEnd = gamma === 0 ? 0 : delta < 0 ? -gamma / delta : Infinity;
  const firstEnd = alpha === 0 ? 0 : beta > 0 ? alpha / beta : Infinity;
  const logSum = (a: f64, b: f64): f64 =>
    alpha >= 0
      ? logSumExp2(Math.log(alpha) + a, Math.log(gamma) + b)
      : Math.log(gamma) + b + Math.log1p((alpha / gamma) * Math.exp(a - b));
  return defineQuantileFamily(
    {
      support: [0, secondEnd === Infinity ? Infinity : firstEnd + secondEnd],
      quantile: (_lp, lq) =>
        -(alpha === 0 ? 0 : alpha * powerDifference(beta, lq)) -
        (gamma === 0 ? 0 : gamma * powerDifference(-delta, lq)),
      logSparsity: (_lp, lq) => logSum(scaledLog(beta - 1, lq), scaledLog(-delta - 1, lq)),
      momentLimit: Math.min(
        alpha === 0 ? Infinity : tailLimit(beta),
        gamma === 0 ? Infinity : tailLimit(-delta)
      ),
    },
    mu
  );
}

/**
 * Four-parameter kappa distribution with the distribution function
 * `(1 - h (1 - k x)^(1/k))^(1/h)`. SciPy: `kappa4(h, k, loc, scale)`.
 *
 * `h = 0` is the generalized extreme value law, `h = 1` the generalized Pareto law and `h = -1` the
 * generalized logistic law; `k = 0` is the limit with `exp(-x)` for `(1 - k x)^(1/k)`.
 *
 * @param h - First shape
 * @param k - Second shape
 * @param loc - Location (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * kappa4Dist(1, 1).cdf(0.25); // 0.25, the uniform law
 * ```
 */
export function kappa4Dist(h: number, k: number, loc: number = 0, scale: number = 1): Distribution {
  const fn = 'kappa4Dist';
  _noIgnoredOptions(fn, arguments, 4);
  h = _numberArg(fn, 'h', h);
  k = _numberArg(fn, 'k', k);
  loc = _numberArg(fn, 'loc', loc);
  scale = _numberArg(fn, 'scale', scale);
  requireFinite(fn, 'h', h);
  requireFinite(fn, 'k', k);
  requireFinite(fn, 'loc', loc);
  requirePositive(fn, 'scale', scale);
  // With y = (1 - k x)^(1/k): p = (1 - h y)^(1/h) and x = (1 - y^k) / k.
  const logY = (lp: f64): f64 => Math.log(-powerDifference(h, lp));
  const fromLogY = (ly: f64): f64 => -powerDifference(k, ly);
  return defineQuantileFamily(
    {
      support: [
        h > 0 ? fromLogY(-Math.log(h)) : k < 0 ? 1 / k : -Infinity,
        k > 0 ? 1 / k : Infinity,
      ],
      quantile: (lp) => fromLogY(logY(lp)),
      logSparsity: (lp) =>
        lp === 0 ? scaledLog(k - 1, -Infinity) : scaledLog(h - 1, lp) + scaledLog(k - 1, logY(lp)),
      logcdf: (x) => {
        const y = Math.exp(k === 0 ? -x : Math.log1p(-k * x) / k);
        return h === 0 ? -y : Math.log1p(-h * y) / h;
      },
      momentLimit: Math.min(tailLimit(k), h < 0 && k > 0 ? tailLimit(h * k) : Infinity),
    },
    loc,
    scale
  );
}
