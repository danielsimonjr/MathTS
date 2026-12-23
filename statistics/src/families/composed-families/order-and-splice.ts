import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions } from '../arguments.js';
import { betaDist } from '../beta.js';
import { mixtureDist, truncatedDist } from '../derived/composites.js';
import { rvContinuous } from '../derived/rv-continuous.js';
import { normalizedWeights } from '../parametric-families/data-families.js';
import { openUniform } from '../parametric-families/family-helper.js';
import { isDistribution } from '../../named-distributions/is-distribution.js';
import { latticeRange, tabulateLattice, withDraw } from './law-assembly.js';

/** An order law on integers, from its two tails. */
function latticeOrder(
  laws: readonly Distribution[],
  cdf: (x: f64) => f64,
  sf: (x: f64) => f64
): Distribution {
  const ranges = laws.map(latticeRange);
  const range = [Math.min(...ranges.map((r) => r[0])), Math.max(...ranges.map((r) => r[1]))];
  return tabulateLattice('orderDist', [range[0], range[1]], (k) => {
    const below = cdf(k - 1);
    return below < 0.5 ? cdf(k) - below : sf(k - 1) - sf(k);
  });
}

/** Order statistic `k` of `n` independent draws from one law. */
function identicalOrder(d: Distribution, n: number, k: number): Distribution {
  const b = betaDist(k, n - k + 1);
  // P(at least k draws <= x) = I_F(k, n - k + 1); each tail from its own beta tail.
  const cdf = (x: f64): f64 => {
    const s = d.sf(x);
    return s < 0.5 ? betaDist(n - k + 1, k).sf(s) : b.cdf(d.cdf(x));
  };
  const sf = (x: f64): f64 => {
    const s = d.sf(x);
    return s < 0.5 ? betaDist(n - k + 1, k).cdf(s) : b.sf(d.cdf(x));
  };
  if (d.kind === 'discrete') return latticeOrder([d], cdf, sf);
  const atEdge = b.logpdf(0.5) - (n - 1) * Math.log(0.5);
  const power = (count: number, log: f64): f64 => (count === 0 ? 0 : count * log);
  return rvContinuous({
    logpdf: (x) => d.logpdf(x) + atEdge + power(k - 1, d.logcdf(x)) + power(n - k, d.logsf(x)),
    cdf,
    sf,
    quantile: (p) => {
      const u = b.quantile(p);
      return u < 0.5 ? d.quantile(u) : d.isf(betaDist(n - k + 1, k).isf(p));
    },
    support: d.support(),
  });
}

/** Probabilities of `0 .. n` successes in independent trials. */
function successCounts(probs: readonly f64[]): Float64Array {
  const out = new Float64Array(probs.length + 1);
  out[0] = 1;
  probs.forEach((p, i) => {
    for (let j = i + 1; j >= 0; j--) out[j] = out[j] * (1 - p) + (j > 0 ? out[j - 1] * p : 0);
  });
  return out;
}

const sumRange = (a: Float64Array, from: number, to: number): f64 => {
  let s = 0;
  for (let i = from; i < to; i++) s += a[i];
  return s;
};

/** Order statistic `k` of one draw from each law. */
function mixedOrder(laws: readonly Distribution[], k: number): Distribution {
  const n = laws.length;
  // Trials "x_i <= x" give the lower tail, trials "x_i > x" the upper one.
  const cdf = (x: f64): f64 => sumRange(successCounts(laws.map((d) => d.cdf(x))), k, n + 1);
  const sf = (x: f64): f64 => sumRange(successCounts(laws.map((d) => d.sf(x))), n - k + 1, n + 1);
  if (laws[0].kind === 'discrete') return latticeOrder(laws, cdf, sf);
  const supports = laws.map((d) => d.support());
  return rvContinuous({
    pdf: (x) => {
      const f = laws.map((d) => d.cdf(x));
      return laws.reduce((s, d, i) => {
        const own = d.pdf(x);
        return own === 0 ? s : s + own * successCounts(f.filter((_, j) => j !== i))[k - 1];
      }, 0);
    },
    cdf,
    sf,
    support: [Math.min(...supports.map((s) => s[0])), Math.max(...supports.map((s) => s[1]))],
  });
}

/**
 * Distribution of an order statistic: the `k`-th smallest of independent random variables.
 * Wolfram: `OrderDistribution[{dist, n}, k]` and `OrderDistribution[{dist1, ..., distn}, k]`.
 *
 * @param sample - `[dist, n]` for `n` draws from one law, or an array of laws, all continuous or
 * all discrete
 * @param k - Rank from 1 (the minimum) to `n` (the maximum)
 * @returns A {@link Distribution}
 *
 * @example
 * ```ts
 * orderDist([uniformDist(0, 1), 5], 2).mean; // 1/3
 * ```
 */
export function orderDist(
  sample: readonly [Distribution, number] | readonly Distribution[],
  k: number
): Distribution {
  const fn = 'orderDist';
  _noIgnoredOptions(fn, arguments, 2);
  if (!Array.isArray(sample) || sample.length === 0) {
    throw new TypeError(`${fn}: the first argument must be [dist, n] or an array of distributions`);
  }
  const entries: readonly unknown[] = sample;
  const count = entries.length === 2 && typeof entries[1] === 'number' ? entries[1] : undefined;
  const laws = (count === undefined ? entries : [entries[0]]).map((d) => {
    if (!isDistribution(d)) throw new TypeError(`${fn}: every law must be a distribution`);
    return d;
  });
  const n = count ?? laws.length;
  if (!Number.isInteger(n) || n < 1) throw new RangeError(`${fn}: n must be a positive integer`);
  if (typeof k !== 'number') throw new TypeError(`${fn}: k must be a number`);
  if (!Number.isInteger(k) || k < 1 || k > n) {
    throw new RangeError(`${fn}: k must be an integer from 1 to ${n}`);
  }
  if (laws.some((d) => d.kind !== laws[0].kind)) {
    throw new TypeError(`${fn}: the laws must be all continuous or all discrete`);
  }
  return count === undefined ? mixedOrder(laws, k) : identicalOrder(laws[0], n, k);
}

/**
 * Spliced distribution: the law `dists[i]`, cut to the interval from `boundaries[i]` to
 * `boundaries[i + 1]`, with the probability `weights[i]`.
 * Wolfram: `SplicedDistribution[{w1, w2, ...}, {c0, c1, c2, ...}, {dist1, dist2, ...}]`.
 *
 * @param weights - Non-negative weights, scaled to the sum 1
 * @param boundaries - Increasing boundaries, one more than there are laws; the first and the last
 * can be infinite
 * @param dists - Continuous laws
 * @returns A {@link Distribution}
 *
 * @example
 * ```ts
 * // A normal body with an exponential upper tail.
 * splicedDist([9, 1], [-Infinity, 1, Infinity], [normalDist(0, 1), exponentialDist(2)]).cdf(1); // 0.9
 * ```
 */
export function splicedDist(
  weights: ArrayLike<number>,
  boundaries: ArrayLike<number>,
  dists: readonly Distribution[]
): Distribution {
  const fn = 'splicedDist';
  _noIgnoredOptions(fn, arguments, 3);
  if (!Array.isArray(dists) || dists.length === 0 || !dists.every(isDistribution)) {
    throw new TypeError(`${fn}: dists must be an array of distributions`);
  }
  if (dists.some((d) => d.kind !== 'continuous')) {
    throw new TypeError(`${fn}: the distributions must be continuous`);
  }
  const w = normalizedWeights(fn, weights, dists.length);
  if (
    boundaries === null ||
    typeof boundaries !== 'object' ||
    boundaries.length !== dists.length + 1
  ) {
    throw new RangeError(`${fn}: boundaries must have ${dists.length + 1} entries`);
  }
  const c = Array.from(boundaries);
  if (!c.every((v, i) => typeof v === 'number' && (i === 0 || c[i - 1] < v))) {
    throw new RangeError(`${fn}: boundaries must increase`);
  }
  // `null` for a law without weight. An interior boundary belongs to the law above it.
  const parts = dists.map((d, i) => (w[i] > 0 ? truncatedDist(d, c[i], c[i + 1]) : null));
  const used = parts.flatMap((d, i) => (d ? [{ d, w: w[i] }] : []));
  const mixture = mixtureDist(
    used.map((u) => u.d),
    used.map((u) => u.w)
  );
  const logpdf = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    const above = c.findIndex((v) => x < v);
    const i = above < 0 ? dists.length - 1 : Math.max(0, above - 1);
    return (parts[i]?.logpdf(x) ?? -Infinity) + Math.log(w[i]);
  };
  const quantile = (p: f64): f64 => {
    if (!(p >= 0 && p <= 1)) return NaN;
    let left = p;
    for (const u of used.slice(0, -1)) {
      if (left <= u.w) return u.d.quantile(left / u.w);
      left -= u.w;
    }
    const last = used[used.length - 1];
    return last.d.quantile(Math.min(1, left / last.w));
  };
  return withDraw(
    Object.assign(mixture, { logpdf, pdf: (x: f64) => Math.exp(logpdf(x)), quantile }),
    (rng) => quantile(openUniform(rng))
  );
}
