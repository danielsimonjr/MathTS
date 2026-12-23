import { type Distribution, type f64 } from '../types.js';
import { tailedFamily } from './family-shell.js';
import { finiteSample } from '../parametric-families/data-families.js';

/**
 * Raw moment of order `n` of a uniform law on `[a, b]`, without the cancellation of
 * `(b^(n+1) - a^(n+1))/(b - a)`.
 */
export function uniformRawMoment(a: f64, b: f64, n: number): f64 {
  let sum = 0;
  for (let k = 0; k <= n; k++) sum += Math.pow(a, k) * Math.pow(b, n - k);
  return sum / (n + 1);
}

/**
 * Distribution whose distribution function is linear between the points `(x[i], Fx[i])`: a density
 * that is constant on each interval.
 *
 * MATLAB: `makedist('PiecewiseLinear', 'x', x, 'Fx', Fx)`.
 *
 * @param x - Strictly increasing points, at least two
 * @param Fx - Distribution function at `x`: not decreasing, from 0 to 1
 * @returns Distribution object
 *
 * @example
 * piecewiseLinearDist([0, 1, 3], [0, 0.5, 1]).pdf(2) // 0.25
 */
export function piecewiseLinearDist(x: ArrayLike<number>, Fx: ArrayLike<number>): Distribution {
  const fn = 'piecewiseLinearDist';
  const at = finiteSample(fn, x, 'x');
  const F = finiteSample(fn, Fx, 'Fx');
  const last = at.length - 1;
  if (last < 1 || F.length !== at.length) {
    throw new RangeError(`${fn}: x and Fx must have the same length, at least 2`);
  }
  if (at.some((v, i) => i > 0 && !(v > at[i - 1]))) {
    throw new RangeError(`${fn}: x must be strictly increasing`);
  }
  if (F[0] !== 0 || F[last] !== 1 || F.some((v, i) => i > 0 && !(v >= F[i - 1]))) {
    throw new RangeError(`${fn}: Fx must not decrease, and must go from 0 to 1`);
  }
  const mass = at.slice(1).map((_, i) => F[i + 1] - F[i]);
  const width = at.slice(1).map((v, i) => v - at[i]);
  const density = mass.map((m, i) => m / width[i]);

  /** Index of the interval `[at[i], at[i + 1])` that holds `v`. */
  const cell = (v: f64): number => {
    let lo = 0;
    let hi = last;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (at[mid] <= v) lo = mid;
      else hi = mid;
    }
    return lo;
  };
  const cdf = (v: f64): f64 => {
    const i = cell(v);
    return F[i] + density[i] * (v - at[i]);
  };
  const sf = (v: f64): f64 => {
    const i = cell(v);
    return 1 - F[i + 1] + density[i] * (at[i + 1] - v);
  };
  /** Smallest point whose distribution function is at least `p` (`0 < p < 1`). */
  const quantile = (p: f64): f64 => {
    let i = 0;
    while (F[i + 1] < p) i++;
    return Math.min(at[i + 1], at[i] + (p - F[i]) / density[i]);
  };

  const center = (at[0] + at[last]) / 2;
  const moment = (c: f64, n: number): f64 =>
    mass.reduce((s, m, i) => s + m * uniformRawMoment(at[i] - c, at[i + 1] - c, n), 0);
  const mean = center + moment(center, 1);
  const variance = moment(mean, 2);
  const highest = density.indexOf(Math.max(...density));
  return tailedFamily({
    support: [at[0], at[last]],
    logpdf: (v) => Math.log(density[cell(v)]),
    // Right-continuous, and the last interval holds its right end.
    logpdfAtEnd: (v) => Math.log(density[v === at[0] ? 0 : last - 1]),
    logcdf: (v) => Math.log(cdf(v)),
    logsf: (v) => Math.log(sf(v)),
    quantile,
    isf: (q) => quantile(1 - q),
    mean,
    variance,
    skewness: moment(mean, 3) / Math.pow(variance, 1.5),
    kurtosis: moment(mean, 4) / (variance * variance) - 3,
    mode: (at[highest] + at[highest + 1]) / 2,
    entropy: () => -mass.reduce((s, m, i) => (m > 0 ? s + m * Math.log(density[i]) : s), 0),
    rawMoment: (n) => moment(0, n),
    draw: (rng) => {
      const u = rng();
      return u === 0 ? at[0] : quantile(u);
    },
  });
}
