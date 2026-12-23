import { type Distribution, type f64 } from '../types.js';
import { quadGK } from '../family-core/quadrature.js';
import { log1mexp } from '../family-core/tail-math.js';
import { defineContinuousFamily, numericMode } from '../parametric-families/family-helper.js';

/** A continuous law given by its quantile function, in terms of the logs of both tails. */
export interface QuantileFamilySpec {
  /** Support, the limits of `quantile`. */
  support: readonly [f64, f64];
  /** Quantile from `ln p` and `ln(1 - p)`; increasing in `p`. */
  quantile: (logp: f64, logq: f64) => f64;
  /** `ln` of the derivative of the quantile in `p`: the density at the quantile is its inverse. */
  logSparsity: (logp: f64, logq: f64) => f64;
  /** Moments of the order `n` exist for `n < momentLimit`. */
  momentLimit: f64;
  /** `ln F(x)` in closed form; solved from `quantile` when absent. */
  logcdf?: (x: f64) => f64;
  /** Mode, when it is known; found from `logSparsity` when absent. */
  mode?: f64;
}

/** `(e^(c u) - 1) / c`, which is `u` for `c = 0`. */
export function powerDifference(c: f64, u: f64): f64 {
  return c === 0 ? u : Math.expm1(c * u) / c;
}

/** `c * u`, 0 for `c = 0` also when `u` is infinite. */
export const scaledLog = (c: f64, u: f64): f64 => (c === 0 ? 0 : c * u);

/**
 * Build a {@link Distribution} from a quantile function. A value of the distribution function is the
 * root of `quantile(p) = x`, found by a safeguarded Newton iteration in the log of the smaller
 * tail, so both tails keep their relative accuracy.
 */
export function defineQuantileFamily(
  spec: QuantileFamilySpec,
  loc: f64 = 0,
  scale: f64 = 1
): Distribution {
  const { quantile, logSparsity } = spec;
  const LOG_HALF = -Math.LN2;
  const median = quantile(LOG_HALF, LOG_HALF);
  const other = (l: f64): f64 => log1mexp(-l);

  /** `ln p` and `ln(1 - p)` at `x`. */
  const solve = (x: f64): [f64, f64] => {
    if (spec.logcdf) {
      const lp = spec.logcdf(x);
      return [lp, other(lp)];
    }
    if (x === median) return [LOG_HALF, LOG_HALF];
    const lower = x < median;
    /** Positive when `l` is too large. */
    const excess = (l: f64): f64 => (lower ? quantile(l, other(l)) - x : x - quantile(other(l), l));
    let hi = LOG_HALF;
    let lo = -2;
    for (let i = 0; i < 1000 && excess(lo) > 0; i++) {
      hi = lo;
      lo *= 2;
    }
    let l = (lo + hi) / 2;
    for (let i = 0; i < 200; i++) {
      const value = excess(l);
      if (value === 0) break;
      if (value > 0) hi = l;
      else lo = l;
      const slope = Math.exp(l + (lower ? logSparsity(l, other(l)) : logSparsity(other(l), l)));
      let next = l - value / slope;
      if (!(next > lo && next < hi)) next = (lo + hi) / 2;
      if (Math.abs(next - l) <= 2.3e-16 * Math.abs(l)) {
        l = next;
        break;
      }
      l = next;
    }
    return lower ? [l, other(l)] : [other(l), l];
  };

  /** `E[g(X)]` over the log of each tail, where a heavy tail is an exponential one. */
  const expectation = (g: (x: f64) => f64): f64 => {
    const opts = { absTol: 0, relTol: 1e-13, maxSubdivisions: 200 };
    const lower = quadGK((l) => Math.exp(l) * g(quantile(l, other(l))), -Infinity, LOG_HALF, opts);
    const upper = quadGK((l) => Math.exp(l) * g(quantile(other(l), l)), -Infinity, LOG_HALF, opts);
    return lower + upper;
  };
  const limit = spec.momentLimit;
  const mean = limit > 1 ? expectation((x) => x) : NaN;
  const variance = limit > 2 ? expectation((x) => (x - mean) ** 2) : limit > 1 ? Infinity : NaN;
  const mode =
    spec.mode ??
    ((): f64 => {
      const p = numericMode((u) => -logSparsity(Math.log(u), Math.log1p(-u)), 0, 1);
      return p === 0
        ? spec.support[0]
        : p === 1
          ? spec.support[1]
          : quantile(Math.log(p), Math.log1p(-p));
    })();

  return defineContinuousFamily(
    {
      support: spec.support,
      logpdf: (x) => {
        if (x === spec.support[0]) return -logSparsity(-Infinity, 0);
        if (x === spec.support[1]) return -logSparsity(0, -Infinity);
        return -logSparsity(...solve(x));
      },
      cdf: (x) => Math.exp(solve(x)[0]),
      sf: (x) => Math.exp(solve(x)[1]),
      logcdf: (x) => solve(x)[0],
      logsf: (x) => solve(x)[1],
      quantile: (p) => quantile(Math.log(p), Math.log1p(-p)),
      isf: (q) => quantile(Math.log1p(-q), Math.log(q)),
      mean,
      variance,
      skewness: limit > 3 ? expectation((x) => ((x - mean) / Math.sqrt(variance)) ** 3) : NaN,
      kurtosis: limit > 4 ? expectation((x) => ((x - mean) / Math.sqrt(variance)) ** 4) - 3 : NaN,
      mode,
      // H = E[ln Q'(U)].
      entropy: () => {
        const opts = { absTol: 1e-14, relTol: 1e-13, maxSubdivisions: 200 };
        const part = (at: (l: f64) => f64): f64 =>
          quadGK((l) => Math.exp(l) * at(l), -Infinity, LOG_HALF, opts);
        return part((l) => logSparsity(l, other(l))) + part((l) => logSparsity(other(l), l));
      },
      rawMoment: (n) => (n < limit ? expectation((x) => x ** n) : n % 2 === 0 ? Infinity : NaN),
    },
    loc,
    scale
  );
}
