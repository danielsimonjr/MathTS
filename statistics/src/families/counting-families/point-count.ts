import { type Distribution, type f64 } from '../types.js';
import { binomialDist } from '../binomial.js';
import { withDraw } from '../composed-families/law-assembly.js';
import { quadGK } from '../family-core/quadrature.js';
import { assertOptions, empiricalDist } from '../parametric-families/data-families.js';
import { poissonDist } from '../poisson.js';
import { createRng } from '../../probability-laws/seeded.js';
import {
  normalizeSpatialRegion,
  type NormalizedSpatialRegion,
  type SpatialRegion,
} from '../../stochastic-processes/helpers.js';
import {
  simulatePointProcess,
  type SpatialPointProcess,
} from '../../stochastic-processes/point-processes.js';

/** Options of {@link pointCountDist}. */
export interface PointCountOptions {
  /** Number of simulated point patterns for a process without a closed form (default 1,000). */
  samples?: number;
  /** Seed of the simulation (default 0, so results repeat). */
  seed?: number;
}

/** The law of a number of points. */
export interface PointCountDistribution extends Distribution {
  /** `false` when the probabilities are frequencies of simulated patterns. */
  readonly exact: boolean;
  /** Number of simulated patterns (0 for an exact law). */
  readonly sampleCount: number;
}

/** Integral of an intensity over a box or a ball, one coordinate after the other. */
function integrateOver(
  fn: string,
  region: NormalizedSpatialRegion,
  intensity: (x: readonly number[]) => f64
): f64 {
  if (region.dimension > 3) {
    throw new RangeError(`${fn}: an intensity function needs a region of at most 3 dimensions`);
  }
  const center = region.center ?? [];
  const settings = { absTol: 1e-12, relTol: 1e-10, maxSubdivisions: 60 };
  const x = new Array<number>(region.dimension).fill(0);
  const inner = (i: number, left: f64): f64 => {
    if (i === region.dimension) {
      const v = intensity(x);
      if (!(v >= 0)) throw new RangeError(`${fn}: the intensity must not be negative`);
      return v;
    }
    const half = Math.sqrt(Math.max(0, left));
    const [a, b] = region.kind === 'ball' ? [center[i] - half, center[i] + half] : region.bounds[i];
    return quadGK(
      (t) => {
        x[i] = t;
        return inner(i + 1, region.kind === 'ball' ? left - (t - center[i]) ** 2 : left);
      },
      a,
      b,
      settings
    );
  };
  return inner(0, (region.radius ?? 0) ** 2);
}

/** Share of the domain of a binomial process that lies in the region. */
function coveredShare(
  fn: string,
  region: NormalizedSpatialRegion,
  domain: NormalizedSpatialRegion
): f64 {
  if (region.kind === 'box' && domain.kind === 'box') {
    return domain.bounds.reduce((share, [a, b], i) => {
      const [c, d] = region.bounds[i];
      return (share * Math.max(0, Math.min(b, d) - Math.max(a, c))) / (b - a);
    }, 1);
  }
  const contains = (outer: NormalizedSpatialRegion, inner: NormalizedSpatialRegion): boolean => {
    if (outer.kind === 'box') {
      return outer.bounds.every(([a, b], i) => a <= inner.bounds[i][0] && inner.bounds[i][1] <= b);
    }
    const c = outer.center ?? [];
    const r = outer.radius ?? 0;
    const far =
      inner.kind === 'ball'
        ? Math.hypot(...(inner.center ?? []).map((v, i) => v - c[i])) + (inner.radius ?? 0)
        : Math.hypot(...inner.bounds.map(([a, b], i) => Math.max(c[i] - a, b - c[i])));
    return far <= r * (1 + 1e-12);
  };
  if (contains(domain, region)) return region.volume / domain.volume;
  if (contains(region, domain)) return 1;
  throw new RangeError(`${fn}: a ball must lie inside the region of the binomial process`);
}

/**
 * Distribution of the number of points of a point process in a region.
 * Wolfram: `PointCountDistribution[pproc, reg]`.
 *
 * The law is exact for a Poisson process, with a constant intensity or an intensity function, and
 * for a binomial process. For a cluster or a Gibbs process it is the frequency table of `samples`
 * simulated patterns, `exact` is `false`, and the probabilities have a sampling error of about
 * `1 / sqrt(samples)`.
 *
 * @param process - A point process
 * @param region - A box `[[a, b], ...]` or a ball
 * @param options - Number of simulated patterns and seed
 * @returns A {@link PointCountDistribution}
 *
 * @example
 * ```ts
 * pointCountDist(PoissonPointProcess(3, 2), [[0, 1], [0, 2]]).mean; // 6
 * ```
 */
export function pointCountDist(
  process: SpatialPointProcess,
  region: SpatialRegion,
  options: PointCountOptions = {}
): PointCountDistribution {
  const fn = 'pointCountDist';
  assertOptions(fn, options, ['samples', 'seed']);
  if (process === null || typeof process !== 'object' || process.category !== 'PointProcess') {
    throw new TypeError(`${fn}: the first argument must be a point process`);
  }
  const reg = normalizeSpatialRegion(region, fn);
  if (reg.dimension !== process.dimension) {
    throw new RangeError(`${fn}: the region must have ${process.dimension} dimensions`);
  }
  const { samples = 1_000, seed = 0 } = options;
  if (!Number.isInteger(samples) || samples < 1) {
    throw new RangeError(`${fn}: samples must be a positive integer`);
  }
  const exact = (law: Distribution): PointCountDistribution =>
    Object.assign(law, { exact: true, sampleCount: 0 });
  if (process.kind === 'PoissonPointProcess') return exact(poissonDist(process.mu * reg.volume));
  if (process.kind === 'InhomogeneousPoissonPointProcess') {
    return exact(poissonDist(integrateOver(fn, reg, process.intensityFunction)));
  }
  if (process.kind === 'BinomialPointProcess') {
    return exact(binomialDist(process.n, Math.min(1, coveredShare(fn, reg, process.region))));
  }
  const draw = (uniform: () => number): number =>
    simulatePointProcess(process, region, { seed: Math.floor(uniform() * 2 ** 31) }).points.length;
  const rng = createRng(seed);
  const law = empiricalDist(Array.from({ length: samples }, () => draw(rng)));
  return Object.assign(withDraw(law, draw), { exact: false, sampleCount: samples });
}
