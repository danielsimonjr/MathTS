import { type Distribution, type f64 } from '../types.js';
import { quadGK } from '../family-core/quadrature.js';
import { assertOptions, finiteSample, kernelDist } from '../parametric-families/data-families.js';
import { generalizedParetoDist } from '../parametric-families/extreme-value-families.js';
import { fitdist } from '../../named-distributions/fitdist.js';
import { tailedFamily } from './family-shell.js';
import { piecewiseLinearDist, uniformRawMoment } from './piecewise-linear.js';

/** Options of {@link paretotails}. */
export interface ParetoTailsOptions {
  /**
   * Distribution function of the center: `'ecdf'` (default) interpolates the empirical
   * distribution function linearly, and `'kernel'` is the kernel estimate of `kernelDist`.
   */
  center?: 'ecdf' | 'kernel';
}

/** Distribution with generalized Pareto tails; see {@link paretotails}. */
export interface ParetoTailsDistribution extends Distribution {
  /** Number of segments: 2 with one Pareto tail, 3 with two. */
  readonly nsegments: number;
  /** Probabilities and quantiles of the segment boundaries, lower first. */
  boundary: () => { p: number[]; q: number[] };
  /** Shape and scale `[k, sigma]` of the lower tail, or `null` without one. */
  readonly lowerparams: readonly [number, number] | null;
  /** Shape and scale `[k, sigma]` of the upper tail, or `null` without one. */
  readonly upperparams: readonly [number, number] | null;
  /** 0-based segment of a value. */
  segment: (x: number) => number;
}

/** One Pareto tail: the law of the distance beyond the boundary. */
interface Tail {
  excess: Distribution;
  params: readonly [number, number];
}

/** `E[Y^n]` of the generalized Pareto law with the location 0. */
function paretoRawMoment([k, sigma]: readonly [number, number], n: number): f64 {
  let value = 1;
  for (let j = 1; j <= n; j++) {
    if (j * k >= 1) return Infinity;
    value *= (j * sigma) / (1 - j * k);
  }
  return value;
}

/** Interpolated empirical distribution: the values, with the midpoint of each jump. */
function interpolatedEcdf(sorted: readonly number[]): { x: number[]; F: number[] } {
  const x: number[] = [];
  const F: number[] = [];
  const n = sorted.length;
  for (let i = 0; i < n;) {
    let j = i;
    while (j < n && sorted[j] === sorted[i]) j++;
    x.push(sorted[i]);
    F.push((i + j) / (2 * n));
    i = j;
  }
  return { x, F };
}

/** Linear interpolation of `(xs, ys)` with `xs` increasing; linear extension at both ends. */
function interpolate(xs: readonly number[], ys: readonly number[], v: number): number {
  let i = 0;
  while (i < xs.length - 2 && xs[i + 1] < v) i++;
  return ys[i] + ((ys[i + 1] - ys[i]) * (v - xs[i])) / (xs[i + 1] - xs[i]);
}

/**
 * Fit a distribution with generalized Pareto tails and an empirical center (MATLAB
 * `paretotails`).
 *
 * The boundaries are the quantiles `lower` and `upper` of the center estimate. The excesses beyond
 * each one are fitted by maximum likelihood, and the tail is scaled to its probability, so the
 * distribution function is continuous.
 *
 * @param x - Observations
 * @param lower - Probability of the lower Pareto tail, in `[0, 1)`; 0 for no Pareto tail there
 * @param upper - Lower end of the upper Pareto tail, in `(lower, 1]`; 1 for no Pareto tail there
 * @param options - Estimate of the center
 * @returns A {@link ParetoTailsDistribution}
 *
 * @example
 * ```ts
 * const d = paretotails(data, 0.1, 0.9);
 * d.cdf(d.boundary().q[0]); // 0.1
 * ```
 */
export function paretotails(
  x: ArrayLike<number>,
  lower: number,
  upper: number,
  options: ParetoTailsOptions = {}
): ParetoTailsDistribution {
  const fn = 'paretotails';
  const sorted = finiteSample(fn, x, 'x').sort((a, b) => a - b);
  assertOptions(fn, options, ['center']);
  if (typeof lower !== 'number' || typeof upper !== 'number') {
    throw new TypeError(`${fn}: lower and upper must be numbers`);
  }
  if (!(lower >= 0 && upper > lower && upper <= 1)) {
    throw new RangeError(`${fn}: needs 0 <= lower < upper <= 1`);
  }
  const kind = options.center ?? 'ecdf';
  if (kind !== 'ecdf' && kind !== 'kernel') {
    throw new TypeError(`${fn}: center must be 'ecdf' or 'kernel'`);
  }
  const { x: points, F } = interpolatedEcdf(sorted);
  if (points.length < 2) throw new RangeError(`${fn}: x needs at least two different values`);

  // The quantiles of the center at both boundaries, and the center law between them.
  let qLow: f64;
  let qHigh: f64;
  let center: Distribution;
  /** Contribution of the center to `E[(X - c)^n]`. */
  let centerMoment: (c: f64, n: number) => f64;
  if (kind === 'ecdf') {
    qLow = lower === 0 ? points[0] : interpolate(F, points, lower);
    qHigh = upper === 1 ? points[points.length - 1] : interpolate(F, points, upper);
    const inner = points.map((_, i) => i).filter((i) => points[i] > qLow && points[i] < qHigh);
    const mass = upper - lower;
    const knots = [qLow, ...inner.map((i) => points[i]), qHigh];
    const levels = [0, ...inner.map((i) => Math.min(1, Math.max(0, (F[i] - lower) / mass))), 1];
    center = piecewiseLinearDist(knots, levels);
    centerMoment = (c, n) =>
      knots
        .slice(1)
        .reduce(
          (s, right, i) =>
            s + mass * (levels[i + 1] - levels[i]) * uniformRawMoment(knots[i] - c, right - c, n),
          0
        );
  } else {
    center = kernelDist(sorted);
    qLow = lower === 0 ? -Infinity : center.quantile(lower);
    qHigh = upper === 1 ? Infinity : center.quantile(upper);
    centerMoment = (c, n) =>
      quadGK(
        (v) => Math.pow(v - c, n) * center.pdf(v),
        Math.max(qLow, center.support()[0]),
        Math.min(qHigh, center.support()[1]),
        { absTol: 0, relTol: 1e-12 },
        c
      );
  }

  const fitTail = (excesses: number[], side: string): Tail => {
    if (excesses.length < 2) {
      throw new RangeError(`${fn}: the ${side} tail holds fewer than two observations`);
    }
    const [k, sigma] = fitdist(excesses, 'GeneralizedPareto').parameterValues;
    return { excess: generalizedParetoDist(k, 0, sigma), params: [k, sigma] };
  };
  const low =
    lower > 0
      ? fitTail(
          sorted.filter((v) => v < qLow).map((v) => qLow - v),
          'lower'
        )
      : null;
  const high =
    upper < 1
      ? fitTail(
          sorted.filter((v) => v > qHigh).map((v) => v - qHigh),
          'upper'
        )
      : null;

  const support: [f64, f64] = [
    low ? qLow - low.excess.support()[1] : center.support()[0],
    high ? qHigh + high.excess.support()[1] : center.support()[1],
  ];
  // The ecdf center is already the conditional law between the boundaries; the kernel is not.
  const conditional = kind === 'ecdf';
  const mass = upper - lower;
  const logpdf = (v: f64): f64 => {
    if (low && v < qLow) return Math.log(lower) + low.excess.logpdf(qLow - v);
    if (high && v > qHigh) return Math.log(1 - upper) + high.excess.logpdf(v - qHigh);
    return center.logpdf(v) + (conditional ? Math.log(mass) : 0);
  };
  const logcdf = (v: f64): f64 => {
    if (low && v < qLow) return Math.log(lower) + low.excess.logsf(qLow - v);
    if (high && v > qHigh) return Math.log1p(-(1 - upper) * high.excess.sf(v - qHigh));
    return conditional ? Math.log(lower + mass * center.cdf(v)) : center.logcdf(v);
  };
  const logsf = (v: f64): f64 => {
    if (low && v < qLow) return Math.log1p(-lower * low.excess.sf(qLow - v));
    if (high && v > qHigh) return Math.log(1 - upper) + high.excess.logsf(v - qHigh);
    return conditional ? Math.log(1 - upper + mass * center.sf(v)) : center.logsf(v);
  };
  const quantile = (p: f64): f64 => {
    if (low && p < lower) return qLow - low.excess.isf(p / lower);
    if (high && p > upper) return qHigh + high.excess.isf((1 - p) / (1 - upper));
    return center.quantile(conditional ? (p - lower) / mass : p);
  };
  const isf = (q: f64): f64 => {
    if (high && q < 1 - upper) return qHigh + high.excess.isf(q / (1 - upper));
    return quantile(1 - q);
  };

  // Moments: each piece about a common origin inside the center.
  const origin = Math.max(sorted[0], qLow) / 2 + Math.min(sorted[sorted.length - 1], qHigh) / 2;
  const binomial = [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1]];
  const tailMoment = (tail: Tail, at: f64, sign: 1 | -1, c: f64, n: number): f64 =>
    // E[(at - c + sign Y)^n]
    binomial[n].reduce(
      (s, b, j) => s + b * Math.pow(at - c, n - j) * sign ** j * paretoRawMoment(tail.params, j),
      0
    );
  const about = (c: f64, n: number): f64 => {
    let sum = centerMoment(c, n);
    if (low) sum += lower * tailMoment(low, qLow, -1, c, n);
    if (high) sum += (1 - upper) * tailMoment(high, qHigh, 1, c, n);
    return sum;
  };
  const finiteOrder = Math.min(
    ...[low, high].map((t) => (t && t.params[0] > 0 ? 1 / t.params[0] : Infinity))
  );
  const mean = finiteOrder > 1 ? origin + about(origin, 1) : NaN;
  const variance = finiteOrder > 2 ? about(mean, 2) : finiteOrder > 1 ? Infinity : NaN;

  const law = tailedFamily({
    support,
    logpdf,
    logpdfAtEnd: logpdf,
    logcdf,
    logsf,
    quantile,
    isf,
    mean,
    variance,
    skewness: finiteOrder > 3 ? about(mean, 3) / Math.pow(variance, 1.5) : NaN,
    kurtosis: finiteOrder > 4 ? about(mean, 4) / (variance * variance) - 3 : NaN,
    mode: center.mode,
    draw: (rng) => {
      const u = rng();
      return u === 0 ? quantile(Number.MIN_VALUE) : quantile(u);
    },
  });
  const p = [low ? [lower] : [], high ? [upper] : []].flat();
  const q = [low ? [qLow] : [], high ? [qHigh] : []].flat();
  return Object.assign({}, law, {
    nsegments: 1 + p.length,
    boundary: () => ({ p: p.slice(), q: q.slice() }),
    lowerparams: low?.params ?? null,
    upperparams: high?.params ?? null,
    segment: (v: number) => {
      if (typeof v !== 'number') throw new TypeError(`${fn}: segment needs a number`);
      if (Number.isNaN(v)) return NaN;
      // A boundary belongs to the segment above it.
      return q.filter((b) => v >= b).length;
    },
  });
}
