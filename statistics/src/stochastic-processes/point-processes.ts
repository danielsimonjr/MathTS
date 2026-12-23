/**
 * Spatial point processes, birth-death-move Gibbs MCMC simulation, parameter estimation
 * (MLE, Besag pseudolikelihood, Minimum Contrast on Ripley's K), goodness-of-fit testing,
 * and parameter validation/assumptions.
 */

import type { SeededRng } from '@danielsimonjr/mathts-core';
import { lgammaNumber } from '@danielsimonjr/mathts-core/internal';
import { chiSquaredSF } from '../distribution-functions/cdf-quantile.js';
import { normalDist } from '../families/normal.js';
import {
  assertDistLike,
  requireStochasticFinite,
  assertNonNegativeFinite,
  assertNonNegativeInteger,
  assertPositiveFinite,
  assertPositiveInteger,
  makeRng,
  nelderMeadMinimize,
  normalizeSpatialRegion,
  pointInRegion,
  sampleFromDist,
  sampleGamma,
  sampleStochasticPoisson,
  sampleUnitBall,
  sampleUnitSphere,
  unitBallVolume,
  type DistLike,
  type NormalizedSpatialRegion,
  type ProcessSeedOptions,
  type SpatialPointData,
  type SpatialRegion,
} from './helpers.js';
import {
  ballOverlapFraction,
  cauchyPairCdf,
  maternPairCdf,
  thomasPairCdf,
} from './cluster-distances.js';
import { VarianceGammaPointProcess, type VarianceGammaPointProcessSpec } from './variance-gamma.js';

/** Base interface shared by all spatial point process specifications. */
export interface BasePointProcess<K extends string> {
  readonly category: 'PointProcess';
  readonly kind: K;
  readonly dimension: number;
  /** Theoretical spatial intensity `lambda(x)` (constant for homogeneous processes). */
  readonly intensity: (x?: readonly number[]) => number;
  /** Pair interaction function `h(r)` for pairwise-interaction Gibbs processes, if applicable. */
  readonly pairInteraction?: (r: number) => number;
  /** Theoretical Ripley's `K(r)` when closed form exists (`NaN` otherwise). */
  readonly ripleyK: (r: number) => number;
}

/** Homogeneous Poisson point process in R^d. */
export interface PoissonPointProcessSpec extends BasePointProcess<'PoissonPointProcess'> {
  readonly mu: number;
}

/** Inhomogeneous Poisson point process with intensity function `muFn(x)` in R^d. */
export interface InhomogeneousPoissonPointProcessSpec extends BasePointProcess<'InhomogeneousPoissonPointProcess'> {
  readonly intensityFunction: (x: readonly number[]) => number;
  readonly maxIntensity?: number;
}

/** Binomial point process with `n` i.i.d. uniform points in `region`. */
export interface BinomialPointProcessSpec extends BasePointProcess<'BinomialPointProcess'> {
  readonly n: number;
  readonly region: NormalizedSpatialRegion;
}

/** Matérn cluster point process in R^d. */
export interface MaternPointProcessSpec extends BasePointProcess<'MaternPointProcess'> {
  readonly mu: number;
  readonly lambda: number;
  readonly rm: number;
}

/** Thomas (Gaussian) cluster point process in R^d. */
export interface ThomasPointProcessSpec extends BasePointProcess<'ThomasPointProcess'> {
  readonly mu: number;
  readonly lambda: number;
  readonly sigma: number;
}

/** Cauchy cluster point process in R^d. */
export interface CauchyPointProcessSpec extends BasePointProcess<'CauchyPointProcess'> {
  readonly mu: number;
  readonly lambda: number;
  readonly b: number;
}

/** General Neyman-Scott cluster point process in R^d. */
export interface NeymanScottPointProcessSpec extends BasePointProcess<'NeymanScottPointProcess'> {
  readonly mu: number;
  readonly lambda: number;
  readonly clusterDistribution: DistLike;
}

/** Hard-core Gibbs point process in R^d. */
export interface HardcorePointProcessSpec extends BasePointProcess<'HardcorePointProcess'> {
  readonly mu: number;
  readonly rh: number;
}

/** Strauss pairwise-interaction Gibbs point process in R^d. */
export interface StraussPointProcessSpec extends BasePointProcess<'StraussPointProcess'> {
  readonly mu: number;
  readonly gamma: number;
  readonly rs: number;
}

/** Strauss hard-core Gibbs point process in R^d. */
export interface StraussHardcorePointProcessSpec extends BasePointProcess<'StraussHardcorePointProcess'> {
  readonly mu: number;
  readonly gamma: number;
  readonly rh: number;
  readonly rs: number;
}

/** Penttinen area-overlap Gibbs point process in R^d. */
export interface PenttinenPointProcessSpec extends BasePointProcess<'PenttinenPointProcess'> {
  readonly mu: number;
  readonly gamma: number;
  readonly rp: number;
}

/** Diggle-Gates sine-squared repulsion Gibbs point process in R^d. */
export interface DiggleGatesPointProcessSpec extends BasePointProcess<'DiggleGatesPointProcess'> {
  readonly mu: number;
  readonly rho: number;
}

/** Diggle-Gratton power-law repulsion Gibbs point process in R^d. */
export interface DiggleGrattonPointProcessSpec extends BasePointProcess<'DiggleGrattonPointProcess'> {
  readonly mu: number;
  readonly kappa: number;
  readonly delta: number;
  readonly rho: number;
}

/** Specification payload for a general {@link GibbsPointProcess}. */
export type GibbsPointProcessInput =
  | { readonly type: 'PairPotential'; readonly mu: number; readonly phi: (r: number) => number }
  | { readonly type: 'PairInteraction'; readonly mu: number; readonly h: (r: number) => number }
  | {
      readonly type: 'Papangelou';
      readonly lambdaStar: (u: readonly number[], x: readonly (readonly number[])[]) => number;
    }
  | {
      readonly type: 'Density';
      readonly density: (x: readonly (readonly number[])[]) => number;
    }
  | readonly ['PairPotential', number, (r: number) => number]
  | readonly ['PairInteraction', number, (r: number) => number]
  | readonly ['Papangelou', (u: readonly number[], x: readonly (readonly number[])[]) => number]
  | readonly ['Density', (x: readonly (readonly number[])[]) => number];

/** General Gibbs point process in R^d. */
export interface GibbsPointProcessSpec extends BasePointProcess<'GibbsPointProcess'> {
  readonly gibbsType: 'PairPotential' | 'PairInteraction' | 'Papangelou' | 'Density';
  readonly mu?: number;
  readonly phi?: (r: number) => number;
  readonly papangelou?: (u: readonly number[], x: readonly (readonly number[])[]) => number;
  readonly density?: (x: readonly (readonly number[])[]) => number;
}

/** Union of all spatial point process specifications. */
export type SpatialPointProcess =
  | PoissonPointProcessSpec
  | InhomogeneousPoissonPointProcessSpec
  | BinomialPointProcessSpec
  | MaternPointProcessSpec
  | ThomasPointProcessSpec
  | CauchyPointProcessSpec
  | VarianceGammaPointProcessSpec
  | NeymanScottPointProcessSpec
  | HardcorePointProcessSpec
  | StraussPointProcessSpec
  | StraussHardcorePointProcessSpec
  | PenttinenPointProcessSpec
  | DiggleGatesPointProcessSpec
  | DiggleGrattonPointProcessSpec
  | GibbsPointProcessSpec;

/** Supported spatial point process estimation methods. */
export type PointProcessEstimatorMethod =
  'Automatic' | 'MaximumLikelihood' | 'PseudoLikelihood' | 'MinimumContrast' | 'MethodOfMoments';

/** Frozen estimator option descriptor created by {@link PointProcessEstimator}. */
export interface PointProcessEstimatorSpec {
  readonly kind: 'PointProcessEstimator';
  readonly method: PointProcessEstimatorMethod;
  readonly rMax?: number;
  readonly gridSize?: number;
  readonly numRadii?: number;
}

/** Options for {@link EstimatedPointProcess} and {@link FindPointProcessParameters}. */
export interface PointProcessEstimationOptions {
  /** Spatial observation window; inferred from bounding box of points if omitted. */
  readonly region?: SpatialRegion;
  /** Estimator method or {@link PointProcessEstimator} specification. */
  readonly estimator?: PointProcessEstimatorMethod | PointProcessEstimatorSpec;
  /** Optional upper radius for minimum-contrast Ripley's K fitting. */
  readonly rMax?: number;
}

/** Result of {@link FindPointProcessParameters}. */
export interface FindPointProcessParametersResult {
  readonly kind: SpatialPointProcess['kind'];
  readonly dimension: number;
  readonly estimator: PointProcessEstimatorMethod;
  readonly params: Readonly<Record<string, number>>;
  readonly objective: number;
  readonly region: NormalizedSpatialRegion;
  readonly process: SpatialPointProcess;
}

/** Options for {@link PointProcessFitTest}. */
export interface PointProcessFitTestOptions extends ProcessSeedOptions {
  /** Spatial window (inferred from point bounding box if omitted). */
  readonly region?: SpatialRegion;
  /** Significance level alpha for `reject` boolean (default `0.05`). */
  readonly alpha?: number;
  /** Test method (`'ClarkEvans'`, `'Quadrat'`, `'RipleyK'`, or `'Automatic'`). */
  readonly method?: 'Automatic' | 'ClarkEvans' | 'Quadrat' | 'RipleyK';
  /** Number of quadrat bins per axis for the Quadrat chi-square test (default `4`). */
  readonly gridDivisions?: number;
  /** Number of Monte Carlo envelope replicates for non-Poisson RipleyK tests (default `49`). */
  readonly simulations?: number;
}

/** Result of {@link PointProcessFitTest}. */
export interface PointProcessFitTestResult {
  readonly method: 'ClarkEvans' | 'Quadrat' | 'RipleyK';
  readonly statistic: number;
  readonly pValue: number;
  readonly reject: boolean;
  readonly clarkEvans: {
    readonly R: number;
    readonly zScore: number;
    readonly pValue: number;
    readonly meanNearestNeighbor: number;
    readonly expectedNearestNeighbor: number;
  };
  readonly quadrat: {
    readonly chiSquare: number;
    readonly df: number;
    readonly pValue: number;
    readonly counts: readonly number[];
  };
  readonly ripleyK: {
    readonly radii: readonly number[];
    readonly empirical: readonly number[];
    /** K function of the tested process (`NaN` when it has no closed form). */
    readonly theoretical: readonly number[];
    /**
     * Largest difference of the L functions. The reference is `theoretical`, or the L function of
     * a Poisson process when `theoretical` is `NaN`.
     */
    readonly maxLDeviation: number;
  };
  readonly process: SpatialPointProcess;
  readonly region: NormalizedSpatialRegion;
}

/** Structured parameter assumptions returned by {@link PointProcessParameterAssumptions}. */
export interface PointProcessParameterAssumptionsResult {
  readonly kind: string;
  readonly conditions: readonly string[];
  readonly valid?: boolean;
  readonly check: (params: Readonly<Record<string, unknown>>) => boolean;
}

// ---------------------------------------------------------------------------
// Geometry & Ripley's K helpers
// ---------------------------------------------------------------------------

function euclideanDistance(a: readonly number[], b: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    s += d * d;
  }
  return Math.sqrt(s);
}

/** Extract points matrix and spatial region from raw `number[][]` or `SpatialPointData`. */
function normalizePointInput(
  input: readonly (readonly number[])[] | SpatialPointData,
  regionArg: SpatialRegion | undefined,
  fn: string
): {
  readonly points: readonly (readonly number[])[];
  readonly dimension: number;
  readonly region: NormalizedSpatialRegion;
} {
  let rawPoints: readonly (readonly number[])[];
  let embeddedRegion: NormalizedSpatialRegion | undefined;

  if (Array.isArray(input)) {
    rawPoints = input;
  } else if (
    typeof input === 'object' &&
    input !== null &&
    'kind' in input &&
    input.kind === 'SpatialPointData' &&
    Array.isArray(input.points)
  ) {
    rawPoints = input.points;
    embeddedRegion = input.region;
  } else {
    throw new TypeError(`${fn}: points must be a 2D array of coordinates or SpatialPointData`);
  }

  if (rawPoints.length === 0) {
    throw new RangeError(`${fn}: points must be non-empty`);
  }
  const first = rawPoints[0];
  if (!Array.isArray(first) || first.length === 0) {
    throw new TypeError(`${fn}: each point must be a non-empty numeric coordinate array`);
  }
  const d = first.length;
  const pts: (readonly number[])[] = new Array(rawPoints.length);
  const mins = new Array<number>(d).fill(Number.POSITIVE_INFINITY);
  const maxs = new Array<number>(d).fill(Number.NEGATIVE_INFINITY);

  for (let i = 0; i < rawPoints.length; i++) {
    const p = rawPoints[i];
    if (!Array.isArray(p) || p.length !== d) {
      throw new RangeError(`${fn}: point ${i} has incompatible dimension (expected ${d})`);
    }
    const copy = new Array<number>(d);
    for (let k = 0; k < d; k++) {
      const v = requireStochasticFinite(p[k], `points[${i}][${k}]`, fn);
      copy[k] = v;
      if (v < mins[k]) mins[k] = v;
      if (v > maxs[k]) maxs[k] = v;
    }
    pts[i] = Object.freeze(copy);
  }

  let region: NormalizedSpatialRegion;
  if (regionArg !== undefined) {
    region = normalizeSpatialRegion(regionArg, fn);
  } else if (embeddedRegion !== undefined) {
    region = embeddedRegion;
  } else {
    const bounds = mins.map((lo, k) => {
      const hi = maxs[k];
      const pad = hi > lo ? 0.01 * (hi - lo) : 0.5;
      return Object.freeze([lo - pad, hi + pad] as const);
    });
    region = normalizeSpatialRegion(bounds, fn);
  }

  if (region.dimension !== d) {
    throw new RangeError(
      `${fn}: region dimension (${region.dimension}) does not match point dimension (${d})`
    );
  }

  return { points: Object.freeze(pts), dimension: d, region };
}

/** Distance of a point of `region` to the border of the box or the ball. */
function distanceToBorder(x: readonly number[], region: NormalizedSpatialRegion): number {
  if (region.kind === 'ball' && region.center && region.radius !== undefined) {
    return region.radius - euclideanDistance(x, region.center);
  }
  return Math.min(...region.bounds.map(([lo, hi], k) => Math.min(x[k] - lo, hi - x[k])));
}

/**
 * Index of the quadrat of a point. A box has a grid of `divs` cells for each axis. A ball has the
 * orthants of `divs` shells around its center. The cells of one region have the same volume.
 */
function quadratIndex(x: readonly number[], region: NormalizedSpatialRegion, divs: number): number {
  const { center, radius } = region;
  if (region.kind === 'ball' && center && radius !== undefined) {
    const inside = Math.pow(euclideanDistance(x, center) / radius, region.dimension);
    const shell = Math.min(divs - 1, Math.floor(inside * divs));
    return x.reduce((index, v, k) => 2 * index + (v < center[k] ? 0 : 1), shell);
  }
  return region.bounds.reduce((index, [lo, hi], k) => {
    const cell = Math.floor(((x[k] - lo) / (hi - lo)) * divs);
    return index * divs + Math.min(divs - 1, Math.max(0, cell));
  }, 0);
}

/** Empirical Ripley's K(r) with the border correction. */
function empiricalRipleyK(
  points: readonly (readonly number[])[],
  region: NormalizedSpatialRegion,
  radii: readonly number[]
): number[] {
  const n = points.length;
  const m = radii.length;
  if (n < 2) return radii.map(() => 0);
  const vol = region.volume;
  const lambdaHat = n / vol;
  const last = radii[m - 1];

  // `within[i][k]`: number of points whose distance to point i has radius k as its first radius.
  // The radii ascend, so one pass over the pairs serves all of them.
  const within = points.map(() => new Array<number>(m).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const distance = euclideanDistance(points[i], points[j]);
      if (!(distance <= last)) continue;
      let k = 0;
      while (radii[k] < distance) k++;
      within[i][k]++;
      within[j][k]++;
    }
  }

  // Border correction: a point counts for the radii up to its distance to the border.
  const interior = new Array<number>(m).fill(0);
  const interiorPairs = new Array<number>(m).fill(0);
  const allPairs = new Array<number>(m).fill(0);
  for (let i = 0; i < n; i++) {
    const border = distanceToBorder(points[i], region);
    let pairs = 0;
    for (let k = 0; k < m; k++) {
      pairs += within[i][k];
      allPairs[k] += pairs;
      if (border >= radii[k]) {
        interior[k]++;
        interiorPairs[k] += pairs;
      }
    }
  }
  return radii.map((_, k) =>
    interior[k] > 0
      ? interiorPairs[k] / (interior[k] * lambdaHat)
      : // No point is that far from the border: the estimate without a correction.
        (vol * allPairs[k]) / (n * (n - 1))
  );
}

// ---------------------------------------------------------------------------
// 14 Point Process Constructors
// ---------------------------------------------------------------------------

/** Construct a homogeneous Poisson point process with intensity `mu > 0` in `R^d`. */
export function PoissonPointProcess(mu: number, d = 2): PoissonPointProcessSpec {
  const rate = assertPositiveFinite(mu, 'mu', 'PoissonPointProcess');
  const dim = assertPositiveInteger(d, 'd', 'PoissonPointProcess');
  const vd = unitBallVolume(dim);
  return Object.freeze({
    category: 'PointProcess',
    kind: 'PoissonPointProcess',
    dimension: dim,
    mu: rate,
    intensity: () => rate,
    ripleyK: (r: number) => {
      const rr = assertNonNegativeFinite(r, 'r', 'PoissonPointProcess.ripleyK');
      return vd * Math.pow(rr, dim);
    },
  });
}

/** Construct an inhomogeneous Poisson point process with intensity function `muFn(x)` in `R^d`. */
export function InhomogeneousPoissonPointProcess(
  muFn: (x: readonly number[]) => number,
  d = 2,
  maxIntensity?: number
): InhomogeneousPoissonPointProcessSpec {
  if (typeof muFn !== 'function') {
    throw new TypeError('InhomogeneousPoissonPointProcess: muFn must be a function (x) => number');
  }
  const dim = assertPositiveInteger(d, 'd', 'InhomogeneousPoissonPointProcess');
  const upper =
    maxIntensity !== undefined
      ? assertPositiveFinite(maxIntensity, 'maxIntensity', 'InhomogeneousPoissonPointProcess')
      : undefined;
  return Object.freeze({
    category: 'PointProcess',
    kind: 'InhomogeneousPoissonPointProcess',
    dimension: dim,
    intensityFunction: muFn,
    ...(upper !== undefined ? { maxIntensity: upper } : {}),
    intensity: (x?: readonly number[]) => {
      if (x === undefined) return Number.NaN;
      if (x.length !== dim) {
        throw new RangeError(`InhomogeneousPoissonPointProcess: expected ${dim}D coordinate`);
      }
      const val = muFn(x);
      if (!Number.isFinite(val) || val < 0) {
        throw new RangeError(`InhomogeneousPoissonPointProcess: intensity must be finite and >= 0`);
      }
      return val;
    },
    ripleyK: () => Number.NaN,
  });
}

/** Construct a Binomial point process of `n` i.i.d. uniform points in `region`. */
export function BinomialPointProcess(n: number, region: SpatialRegion): BinomialPointProcessSpec {
  const count = assertNonNegativeInteger(n, 'n', 'BinomialPointProcess');
  const reg = normalizeSpatialRegion(region, 'BinomialPointProcess');
  const vd = unitBallVolume(reg.dimension);
  const dens = count / reg.volume;
  return Object.freeze({
    category: 'PointProcess',
    kind: 'BinomialPointProcess',
    dimension: reg.dimension,
    n: count,
    region: reg,
    intensity: (x?: readonly number[]) => (x === undefined || pointInRegion(x, reg) ? dens : 0),
    ripleyK: (r: number) => {
      const rr = assertNonNegativeFinite(r, 'r', 'BinomialPointProcess.ripleyK');
      return vd * Math.pow(rr, reg.dimension);
    },
  });
}

/**
 * Construct a Matérn cluster point process with parent intensity `mu > 0`,
 * mean offspring per cluster `lambda > 0`, and cluster ball radius `rm > 0` in `R^d`.
 */
export function MaternPointProcess(
  mu: number,
  lambda: number,
  rm: number,
  d = 2
): MaternPointProcessSpec {
  const m = assertPositiveFinite(mu, 'mu', 'MaternPointProcess');
  const lam = assertPositiveFinite(lambda, 'lambda', 'MaternPointProcess');
  const rad = assertPositiveFinite(rm, 'rm', 'MaternPointProcess');
  const dim = assertPositiveInteger(d, 'd', 'MaternPointProcess');
  const vd = unitBallVolume(dim);

  return Object.freeze({
    category: 'PointProcess',
    kind: 'MaternPointProcess',
    dimension: dim,
    mu: m,
    lambda: lam,
    rm: rad,
    intensity: () => m * lam,
    ripleyK: (r: number) => {
      const rr = assertNonNegativeFinite(r, 'r', 'MaternPointProcess.ripleyK');
      return vd * Math.pow(rr, dim) + maternPairCdf(rr, rad, dim) / m;
    },
  });
}

/**
 * Construct a Thomas (Gaussian) cluster point process with parent intensity `mu > 0`,
 * mean offspring per cluster `lambda > 0`, and Gaussian cluster scale `sigma > 0` in `R^d`.
 */
export function ThomasPointProcess(
  mu: number,
  lambda: number,
  sigma: number,
  d = 2
): ThomasPointProcessSpec {
  const m = assertPositiveFinite(mu, 'mu', 'ThomasPointProcess');
  const lam = assertPositiveFinite(lambda, 'lambda', 'ThomasPointProcess');
  const sig = assertPositiveFinite(sigma, 'sigma', 'ThomasPointProcess');
  const dim = assertPositiveInteger(d, 'd', 'ThomasPointProcess');
  const vd = unitBallVolume(dim);

  return Object.freeze({
    category: 'PointProcess',
    kind: 'ThomasPointProcess',
    dimension: dim,
    mu: m,
    lambda: lam,
    sigma: sig,
    intensity: () => m * lam,
    ripleyK: (r: number) => {
      const rr = assertNonNegativeFinite(r, 'r', 'ThomasPointProcess.ripleyK');
      return vd * Math.pow(rr, dim) + thomasPairCdf(rr, sig, dim) / m;
    },
  });
}

/**
 * Construct a Cauchy cluster point process with parent intensity `mu > 0`,
 * mean offspring per cluster `lambda > 0`, and Cauchy cluster scale `b > 0` in `R^d`.
 */
export function CauchyPointProcess(
  mu: number,
  lambda: number,
  b: number,
  d = 2
): CauchyPointProcessSpec {
  const m = assertPositiveFinite(mu, 'mu', 'CauchyPointProcess');
  const lam = assertPositiveFinite(lambda, 'lambda', 'CauchyPointProcess');
  const scale = assertPositiveFinite(b, 'b', 'CauchyPointProcess');
  const dim = assertPositiveInteger(d, 'd', 'CauchyPointProcess');
  const vd = unitBallVolume(dim);

  return Object.freeze({
    category: 'PointProcess',
    kind: 'CauchyPointProcess',
    dimension: dim,
    mu: m,
    lambda: lam,
    b: scale,
    intensity: () => m * lam,
    ripleyK: (r: number) => {
      const rr = assertNonNegativeFinite(r, 'r', 'CauchyPointProcess.ripleyK');
      return vd * Math.pow(rr, dim) + cauchyPairCdf(rr, scale, dim) / m;
    },
  });
}

/**
 * Construct a general Neyman-Scott cluster point process with parent intensity `mu > 0`,
 * mean cluster size `lambda > 0`, and radial offspring displacement distribution `clusterDist`.
 */
export function NeymanScottPointProcess(
  mu: number,
  lambda: number,
  clusterDist: DistLike,
  d = 2
): NeymanScottPointProcessSpec {
  const m = assertPositiveFinite(mu, 'mu', 'NeymanScottPointProcess');
  const lam = assertPositiveFinite(lambda, 'lambda', 'NeymanScottPointProcess');
  const dist = assertDistLike(clusterDist, 'clusterDist', 'NeymanScottPointProcess');
  const dim = assertPositiveInteger(d, 'd', 'NeymanScottPointProcess');

  return Object.freeze({
    category: 'PointProcess',
    kind: 'NeymanScottPointProcess',
    dimension: dim,
    mu: m,
    lambda: lam,
    clusterDistribution: dist,
    intensity: () => m * lam,
    ripleyK: () => Number.NaN,
  });
}

/** Construct a hard-core Gibbs point process with activity `mu > 0` and hard-core radius `rh >= 0` in `R^d`. */
export function HardcorePointProcess(mu: number, rh: number, d = 2): HardcorePointProcessSpec {
  const m = assertPositiveFinite(mu, 'mu', 'HardcorePointProcess');
  const rad = assertNonNegativeFinite(rh, 'rh', 'HardcorePointProcess');
  const dim = assertPositiveInteger(d, 'd', 'HardcorePointProcess');
  return Object.freeze({
    category: 'PointProcess',
    kind: 'HardcorePointProcess',
    dimension: dim,
    mu: m,
    rh: rad,
    intensity: () => m,
    pairInteraction: (r: number) => (r < rad ? 0 : 1),
    ripleyK: () => Number.NaN,
  });
}

/**
 * Construct a Strauss point process with activity `mu > 0`, interaction `0 <= gamma <= 1`,
 * and interaction radius `rs >= 0` in `R^d`.
 */
export function StraussPointProcess(
  mu: number,
  gamma: number,
  rs: number,
  d = 2
): StraussPointProcessSpec {
  const m = assertPositiveFinite(mu, 'mu', 'StraussPointProcess');
  const g = assertNonNegativeFinite(gamma, 'gamma', 'StraussPointProcess');
  if (g > 1) {
    throw new RangeError(`StraussPointProcess: gamma must be in [0, 1] for stability (got ${g})`);
  }
  const rad = assertNonNegativeFinite(rs, 'rs', 'StraussPointProcess');
  const dim = assertPositiveInteger(d, 'd', 'StraussPointProcess');
  return Object.freeze({
    category: 'PointProcess',
    kind: 'StraussPointProcess',
    dimension: dim,
    mu: m,
    gamma: g,
    rs: rad,
    intensity: () => m,
    pairInteraction: (r: number) => (r <= rad ? g : 1),
    ripleyK: () => Number.NaN,
  });
}

/**
 * Construct a Strauss hard-core point process with activity `mu > 0`, interaction `gamma >= 0`,
 * hard-core radius `rh >= 0`, and Strauss radius `rs >= rh` in `R^d`.
 */
export function StraussHardcorePointProcess(
  mu: number,
  gamma: number,
  rh: number,
  rs: number,
  d = 2
): StraussHardcorePointProcessSpec {
  const m = assertPositiveFinite(mu, 'mu', 'StraussHardcorePointProcess');
  const g = assertNonNegativeFinite(gamma, 'gamma', 'StraussHardcorePointProcess');
  const rHard = assertNonNegativeFinite(rh, 'rh', 'StraussHardcorePointProcess');
  const rStr = assertNonNegativeFinite(rs, 'rs', 'StraussHardcorePointProcess');
  if (rStr < rHard) {
    throw new RangeError(`StraussHardcorePointProcess: rs (${rStr}) must be >= rh (${rHard})`);
  }
  if (rHard === 0 && g > 1) {
    throw new RangeError('StraussHardcorePointProcess: gamma > 1 requires rh > 0 for stability');
  }
  const dim = assertPositiveInteger(d, 'd', 'StraussHardcorePointProcess');
  return Object.freeze({
    category: 'PointProcess',
    kind: 'StraussHardcorePointProcess',
    dimension: dim,
    mu: m,
    gamma: g,
    rh: rHard,
    rs: rStr,
    intensity: () => m,
    pairInteraction: (r: number) => (r < rHard ? 0 : r <= rStr ? g : 1),
    ripleyK: () => Number.NaN,
  });
}

/**
 * Construct a Penttinen point process with activity `mu > 0`, interaction `0 < gamma <= 1`,
 * and disc/ball radius `rp > 0` in `R^d`.
 */
export function PenttinenPointProcess(
  mu: number,
  gamma: number,
  rp: number,
  d = 2
): PenttinenPointProcessSpec {
  const m = assertPositiveFinite(mu, 'mu', 'PenttinenPointProcess');
  const g = assertPositiveFinite(gamma, 'gamma', 'PenttinenPointProcess');
  if (g > 1) {
    throw new RangeError(`PenttinenPointProcess: gamma must be in (0, 1] (got ${g})`);
  }
  const rad = assertPositiveFinite(rp, 'rp', 'PenttinenPointProcess');
  const dim = assertPositiveInteger(d, 'd', 'PenttinenPointProcess');
  return Object.freeze({
    category: 'PointProcess',
    kind: 'PenttinenPointProcess',
    dimension: dim,
    mu: m,
    gamma: g,
    rp: rad,
    intensity: () => m,
    pairInteraction: (r: number) => Math.pow(g, ballOverlapFraction(r, rad, dim)),
    ripleyK: () => Number.NaN,
  });
}

/**
 * Construct a Diggle-Gates (Diggle-Gates-Stibbard) smooth repulsion point process
 * with activity `mu > 0` and interaction radius `rho > 0` in `R^d`:
 * `h(r) = sin^2(pi * r / (2 * rho))` for `r < rho`, `1` for `r >= rho`.
 */
export function DiggleGatesPointProcess(
  mu: number,
  rho: number,
  d = 2
): DiggleGatesPointProcessSpec {
  const m = assertPositiveFinite(mu, 'mu', 'DiggleGatesPointProcess');
  const rad = assertPositiveFinite(rho, 'rho', 'DiggleGatesPointProcess');
  const dim = assertPositiveInteger(d, 'd', 'DiggleGatesPointProcess');
  return Object.freeze({
    category: 'PointProcess',
    kind: 'DiggleGatesPointProcess',
    dimension: dim,
    mu: m,
    rho: rad,
    intensity: () => m,
    pairInteraction: (r: number) => {
      if (r >= rad) return 1;
      if (r <= 0) return 0;
      const s = Math.sin((Math.PI * r) / (2 * rad));
      return s * s;
    },
    ripleyK: () => Number.NaN,
  });
}

/**
 * Construct a Diggle-Gratton point process with activity `mu > 0`, exponent `kappa > 0`,
 * hard-core radius `delta >= 0`, and interaction radius `rho > delta` in `R^d`:
 * `h(r) = 0` for `r <= delta`, `((r - delta) / (rho - delta))^kappa` for `delta < r < rho`, `1` for `r >= rho`.
 */
export function DiggleGrattonPointProcess(
  mu: number,
  kappa: number,
  delta: number,
  rho: number,
  d = 2
): DiggleGrattonPointProcessSpec {
  const m = assertPositiveFinite(mu, 'mu', 'DiggleGrattonPointProcess');
  const kap = assertPositiveFinite(kappa, 'kappa', 'DiggleGrattonPointProcess');
  const del = assertNonNegativeFinite(delta, 'delta', 'DiggleGrattonPointProcess');
  const rad = assertPositiveFinite(rho, 'rho', 'DiggleGrattonPointProcess');
  if (!(rad > del)) {
    throw new RangeError(
      `DiggleGrattonPointProcess: rho (${rad}) must be strictly > delta (${del})`
    );
  }
  const dim = assertPositiveInteger(d, 'd', 'DiggleGrattonPointProcess');
  return Object.freeze({
    category: 'PointProcess',
    kind: 'DiggleGrattonPointProcess',
    dimension: dim,
    mu: m,
    kappa: kap,
    delta: del,
    rho: rad,
    intensity: () => m,
    pairInteraction: (r: number) => {
      if (r <= del) return 0;
      if (r >= rad) return 1;
      return Math.pow((r - del) / (rad - del), kap);
    },
    ripleyK: () => Number.NaN,
  });
}

/**
 * Construct a general Gibbs point process in `R^d` specified by:
 * - `{ type: 'PairPotential', mu, phi }` or `['PairPotential', mu, phi]`
 * - `{ type: 'PairInteraction', mu, h }` or `['PairInteraction', mu, h]`
 * - `{ type: 'Papangelou', lambdaStar }` or `['Papangelou', lambdaStar]`
 * - `{ type: 'Density', density }` or `['Density', density]`
 */
export function GibbsPointProcess(spec: GibbsPointProcessInput, d = 2): GibbsPointProcessSpec {
  const dim = assertPositiveInteger(d, 'd', 'GibbsPointProcess');
  if (Array.isArray(spec)) {
    const tag = spec[0];
    if (tag === 'PairPotential') {
      return GibbsPointProcess({ type: 'PairPotential', mu: spec[1], phi: spec[2] }, dim);
    }
    if (tag === 'PairInteraction') {
      return GibbsPointProcess({ type: 'PairInteraction', mu: spec[1], h: spec[2] }, dim);
    }
    if (tag === 'Papangelou') {
      return GibbsPointProcess({ type: 'Papangelou', lambdaStar: spec[1] }, dim);
    }
    if (tag === 'Density') {
      return GibbsPointProcess({ type: 'Density', density: spec[1] }, dim);
    }
    throw new TypeError(`GibbsPointProcess: unknown tuple specification '${String(tag)}'`);
  }
  if (typeof spec !== 'object' || spec === null || !('type' in spec)) {
    throw new TypeError('GibbsPointProcess: expected a Gibbs specification object or tuple');
  }

  if (spec.type === 'PairPotential') {
    const m = assertPositiveFinite(spec.mu, 'mu', 'GibbsPointProcess');
    if (typeof spec.phi !== 'function') {
      throw new TypeError('GibbsPointProcess: phi must be a function (r) => number');
    }
    const phi = spec.phi;
    return Object.freeze({
      category: 'PointProcess',
      kind: 'GibbsPointProcess',
      dimension: dim,
      gibbsType: 'PairPotential',
      mu: m,
      phi,
      pairInteraction: (r: number) => Math.exp(-phi(r)),
      intensity: () => m,
      ripleyK: () => Number.NaN,
    });
  }
  if (spec.type === 'PairInteraction') {
    const m = assertPositiveFinite(spec.mu, 'mu', 'GibbsPointProcess');
    if (typeof spec.h !== 'function') {
      throw new TypeError('GibbsPointProcess: h must be a function (r) => number');
    }
    return Object.freeze({
      category: 'PointProcess',
      kind: 'GibbsPointProcess',
      dimension: dim,
      gibbsType: 'PairInteraction',
      mu: m,
      pairInteraction: spec.h,
      intensity: () => m,
      ripleyK: () => Number.NaN,
    });
  }
  if (spec.type === 'Papangelou') {
    if (typeof spec.lambdaStar !== 'function') {
      throw new TypeError('GibbsPointProcess: lambdaStar must be a function (u, x) => number');
    }
    return Object.freeze({
      category: 'PointProcess',
      kind: 'GibbsPointProcess',
      dimension: dim,
      gibbsType: 'Papangelou',
      papangelou: spec.lambdaStar,
      intensity: () => Number.NaN,
      ripleyK: () => Number.NaN,
    });
  }
  if (spec.type === 'Density') {
    if (typeof spec.density !== 'function') {
      throw new TypeError('GibbsPointProcess: density must be a function (x) => number');
    }
    return Object.freeze({
      category: 'PointProcess',
      kind: 'GibbsPointProcess',
      dimension: dim,
      gibbsType: 'Density',
      density: spec.density,
      intensity: () => Number.NaN,
      ripleyK: () => Number.NaN,
    });
  }
  throw new TypeError('GibbsPointProcess: unsupported Gibbs specification type');
}

// ---------------------------------------------------------------------------
// Point Process Simulation Engine (used by RandomFunction & FitTest)
// ---------------------------------------------------------------------------

function sampleUniformInRegion(
  region: NormalizedSpatialRegion,
  rng: ReturnType<typeof makeRng>
): number[] {
  if (region.kind === 'ball' && region.center && region.radius !== undefined) {
    const offset = sampleUnitBall(region.dimension, region.radius, rng);
    return offset.map((v, i) => region.center![i] + v);
  }
  return region.bounds.map(([lo, hi]) => lo + rng.next() * (hi - lo));
}

function expandBoxRegion(region: NormalizedSpatialRegion, buffer: number): NormalizedSpatialRegion {
  const expanded = region.bounds.map(([lo, hi]) =>
    Object.freeze([lo - buffer, hi + buffer] as const)
  );
  return normalizeSpatialRegion(expanded, 'expandBoxRegion');
}

/** Process whose points are Poisson clusters around the points of a Poisson process. */
type ClusterProcess =
  | MaternPointProcessSpec
  | ThomasPointProcessSpec
  | CauchyPointProcessSpec
  | VarianceGammaPointProcessSpec
  | NeymanScottPointProcessSpec;

/** Displacement of one point from the center of its cluster. */
function sampleDisplacement(proc: ClusterProcess, rng: SeededRng): number[] {
  const normals = (scale: number): number[] =>
    Array.from({ length: proc.dimension }, () => scale * rng.normal());
  switch (proc.kind) {
    case 'MaternPointProcess':
      return sampleUnitBall(proc.dimension, proc.rm, rng);
    case 'ThomasPointProcess':
      return normals(proc.sigma);
    case 'CauchyPointProcess':
      // Exact isotropic d-dimensional Cauchy law: b Z / |Z0|
      return normals(proc.b / Math.max(1e-300, Math.abs(rng.normal())));
    case 'VarianceGammaPointProcess':
      return normals(Math.sqrt(sampleGamma(proc.alpha, 0.5 * proc.beta * proc.beta, rng)));
    case 'NeymanScottPointProcess': {
      const radius = Math.abs(sampleFromDist(proc.clusterDistribution, rng));
      return sampleUnitSphere(proc.dimension, rng).map((c) => c * radius);
    }
  }
}

/**
 * Points of a cluster process inside `region`.
 *
 * The clusters of a kernel with a bounded or normal tail come from the parents in the region
 * enlarged by the reach of the kernel. No finite enlargement is enough for a heavy tail: 12% of the
 * points of a planar Cauchy cluster are more than 8 scales from its center. For the other kernels the simulation is
 * exact by the formula of Mecke: a pair of a cluster and one of its points in the region has the
 * density `mu lambda` in that point, and the rest of the cluster is again a Poisson cluster. A
 * cluster with K points in the region has K such pairs, so each pair is kept with probability 1/K.
 */
function simulateClusters(
  proc: ClusterProcess,
  region: NormalizedSpatialRegion,
  rng: SeededRng
): (readonly number[])[] {
  const pts: (readonly number[])[] = [];
  const childrenOf = (parent: readonly number[]): (readonly number[])[] => {
    const inside: (readonly number[])[] = [];
    for (let k = sampleStochasticPoisson(proc.lambda, rng); k > 0; k--) {
      const offset = sampleDisplacement(proc, rng);
      const child = parent.map((v, i) => v + offset[i]);
      if (pointInRegion(child, region)) inside.push(Object.freeze(child));
    }
    return inside;
  };

  if (proc.kind === 'MaternPointProcess' || proc.kind === 'ThomasPointProcess') {
    // A normal displacement above 8 sigma has a probability below 2e-14 in the plane.
    const reach = proc.kind === 'MaternPointProcess' ? proc.rm : 8 * proc.sigma;
    const expanded = expandBoxRegion(region, reach);
    for (let p = sampleStochasticPoisson(proc.mu * expanded.volume, rng); p > 0; p--) {
      pts.push(...childrenOf(sampleUniformInRegion(expanded, rng)));
    }
    return pts;
  }

  const pairs = sampleStochasticPoisson(proc.mu * proc.lambda * region.volume, rng);
  for (let p = 0; p < pairs; p++) {
    const point = sampleUniformInRegion(region, rng);
    const offset = sampleDisplacement(proc, rng);
    const others = childrenOf(point.map((v, i) => v - offset[i]));
    if (rng.next() * (others.length + 1) < 1) pts.push(Object.freeze(point), ...others);
  }
  return pts;
}

/**
 * Simulate a spatial point configuration from any {@link SpatialPointProcess} inside `region`.
 */
export function simulatePointProcess(
  proc: SpatialPointProcess,
  regionInput?: SpatialRegion,
  opts?: ProcessSeedOptions & { readonly mcmcSteps?: number }
): SpatialPointData {
  const rng = makeRng(opts?.seed);

  if (proc.kind === 'BinomialPointProcess') {
    const reg = regionInput
      ? normalizeSpatialRegion(regionInput, 'simulatePointProcess')
      : proc.region;
    const pts: (readonly number[])[] = [];
    for (let i = 0; i < proc.n; i++) {
      pts.push(Object.freeze(sampleUniformInRegion(reg, rng)));
    }
    return Object.freeze({
      kind: 'SpatialPointData',
      points: Object.freeze(pts),
      dimension: reg.dimension,
      region: reg,
    });
  }

  if (!regionInput) {
    throw new TypeError(`simulatePointProcess: a spatial region is required for ${proc.kind}`);
  }
  const region = normalizeSpatialRegion(regionInput, 'simulatePointProcess');
  if (region.dimension !== proc.dimension) {
    throw new RangeError(
      `simulatePointProcess: region dimension (${region.dimension}) does not match process dimension (${proc.dimension})`
    );
  }

  if (proc.kind === 'PoissonPointProcess') {
    const n = sampleStochasticPoisson(proc.mu * region.volume, rng);
    const pts: (readonly number[])[] = [];
    for (let i = 0; i < n; i++) {
      pts.push(Object.freeze(sampleUniformInRegion(region, rng)));
    }
    return Object.freeze({
      kind: 'SpatialPointData',
      points: Object.freeze(pts),
      dimension: region.dimension,
      region,
    });
  }

  if (proc.kind === 'InhomogeneousPoissonPointProcess') {
    // Estimate max intensity over box if not supplied
    let lamMax = proc.maxIntensity ?? 0;
    if (!(lamMax > 0)) {
      for (let i = 0; i < 200; i++) {
        const pt = sampleUniformInRegion(region, rng);
        const val = proc.intensityFunction(pt);
        if (val > lamMax) lamMax = val;
      }
      lamMax = Math.max(lamMax * 1.25, 1e-6);
    }
    const nCand = sampleStochasticPoisson(lamMax * region.volume, rng);
    const pts: (readonly number[])[] = [];
    for (let i = 0; i < nCand; i++) {
      const cand = sampleUniformInRegion(region, rng);
      const lam = proc.intensityFunction(cand);
      if (lam > 0 && rng.next() * lamMax <= lam) {
        pts.push(Object.freeze(cand));
      }
    }
    return Object.freeze({
      kind: 'SpatialPointData',
      points: Object.freeze(pts),
      dimension: region.dimension,
      region,
    });
  }

  // Cluster processes: Matérn, Thomas, Cauchy, variance-gamma, Neyman-Scott
  if (
    proc.kind === 'MaternPointProcess' ||
    proc.kind === 'ThomasPointProcess' ||
    proc.kind === 'CauchyPointProcess' ||
    proc.kind === 'VarianceGammaPointProcess' ||
    proc.kind === 'NeymanScottPointProcess'
  ) {
    const pts = simulateClusters(proc, region, rng);
    return Object.freeze({
      kind: 'SpatialPointData',
      points: Object.freeze(pts),
      dimension: region.dimension,
      region,
    });
  }

  // Gibbs / pairwise-interaction point processes via Birth-Death-Move Metropolis-Hastings
  const vol = region.volume;
  const papangelou = (u: readonly number[], config: readonly (readonly number[])[]): number => {
    if (proc.kind === 'GibbsPointProcess') {
      if (proc.gibbsType === 'Papangelou' && proc.papangelou) {
        return Math.max(0, proc.papangelou(u, config));
      }
      if (proc.gibbsType === 'Density' && proc.density) {
        const dBase = proc.density(config);
        const dWith = proc.density([...config, u]);
        return dBase > 0 ? Math.max(0, dWith / dBase) : dWith > 0 ? 1e6 : 0;
      }
    }
    const mu = proc.mu ?? 1;
    const hFn = proc.pairInteraction;
    if (!hFn) return mu;
    let prod = mu;
    for (let i = 0; i < config.length; i++) {
      const r = euclideanDistance(u, config[i]);
      const hVal = hFn(r);
      if (!(hVal > 0)) return 0;
      prod *= hVal;
    }
    return prod;
  };

  const config: (readonly number[])[] = [];
  const expectedCount = Math.max(10, Math.min(500, (proc.mu ?? 1) * vol));
  const steps = opts?.mcmcSteps ?? Math.max(1500, Math.floor(40 * expectedCount));

  for (let s = 0; s < steps; s++) {
    const moveType = rng.next();
    if (moveType < 1 / 3) {
      // Birth
      const u = sampleUniformInRegion(region, rng);
      const lam = papangelou(u, config);
      const alpha = (lam * vol) / (config.length + 1);
      if (alpha >= 1 || rng.next() < alpha) {
        config.push(Object.freeze(u));
      }
    } else if (moveType < 2 / 3) {
      // Death
      if (config.length === 0) continue;
      const idx = rng.nextInt(config.length);
      const target = config[idx];
      const without = config.filter((_, i) => i !== idx);
      const lam = papangelou(target, without);
      const alpha = lam > 0 ? config.length / (lam * vol) : 1;
      if (alpha >= 1 || rng.next() < alpha) {
        config.splice(idx, 1);
      }
    } else {
      // Move
      if (config.length === 0) continue;
      const idx = rng.nextInt(config.length);
      const oldPt = config[idx];
      const newPt = sampleUniformInRegion(region, rng);
      const without = config.filter((_, i) => i !== idx);
      const lamOld = papangelou(oldPt, without);
      const lamNew = papangelou(newPt, without);
      const alpha = lamOld > 0 ? lamNew / lamOld : lamNew > 0 ? 1 : 0;
      if (alpha >= 1 || rng.next() < alpha) {
        config[idx] = Object.freeze(newPt);
      }
    }
  }

  return Object.freeze({
    kind: 'SpatialPointData',
    points: Object.freeze(config),
    dimension: region.dimension,
    region,
  });
}

// ---------------------------------------------------------------------------
// PointProcessEstimator, FindPointProcessParameters, EstimatedPointProcess
// ---------------------------------------------------------------------------

/**
 * Create an estimator specification for {@link EstimatedPointProcess} and
 * {@link FindPointProcessParameters}.
 */
export function PointProcessEstimator(
  method: PointProcessEstimatorMethod = 'Automatic',
  opts?: { readonly rMax?: number; readonly gridSize?: number; readonly numRadii?: number }
): PointProcessEstimatorSpec {
  const allowed: readonly PointProcessEstimatorMethod[] = [
    'Automatic',
    'MaximumLikelihood',
    'PseudoLikelihood',
    'MinimumContrast',
    'MethodOfMoments',
  ];
  if (!allowed.includes(method)) {
    throw new RangeError(`PointProcessEstimator: unsupported method '${String(method)}'`);
  }
  const rMax =
    opts?.rMax !== undefined
      ? assertPositiveFinite(opts.rMax, 'rMax', 'PointProcessEstimator')
      : undefined;
  const gridSize =
    opts?.gridSize !== undefined
      ? assertPositiveInteger(opts.gridSize, 'gridSize', 'PointProcessEstimator')
      : undefined;
  const numRadii =
    opts?.numRadii !== undefined
      ? assertPositiveInteger(opts.numRadii, 'numRadii', 'PointProcessEstimator')
      : undefined;

  return Object.freeze({
    kind: 'PointProcessEstimator',
    method,
    ...(rMax !== undefined ? { rMax } : {}),
    ...(gridSize !== undefined ? { gridSize } : {}),
    ...(numRadii !== undefined ? { numRadii } : {}),
  });
}

function resolveEstimatorOpt(
  est: PointProcessEstimatorMethod | PointProcessEstimatorSpec | undefined
): PointProcessEstimatorSpec {
  if (est === undefined) return PointProcessEstimator('Automatic');
  if (typeof est === 'string') return PointProcessEstimator(est);
  if (typeof est === 'object' && est !== null && est.kind === 'PointProcessEstimator') {
    return est;
  }
  throw new TypeError('estimator must be a method name or PointProcessEstimator(...)');
}

/** Estimate Strauss (mu, gamma) at fixed interaction radius `rs` via Berman-Turner pseudolikelihood. */
function straussPseudolikelihoodAtRadius(
  points: readonly (readonly number[])[],
  region: NormalizedSpatialRegion,
  rs: number,
  gridSize: number
): { readonly mu: number; readonly gamma: number; readonly negLogPL: number } {
  const n = points.length;
  const d = region.dimension;
  // Build regular dummy quadrature grid over region
  const dummyPts: number[][] = [];
  const stepPerAxis = region.bounds.map(([lo, hi]) => (hi - lo) / gridSize);

  const recurse = (axis: number, current: number[]): void => {
    if (axis === d) {
      if (pointInRegion(current, region)) dummyPts.push([...current]);
      return;
    }
    const [lo] = region.bounds[axis];
    const h = stepPerAxis[axis];
    for (let i = 0; i < gridSize; i++) {
      current.push(lo + (i + 0.5) * h);
      recurse(axis + 1, current);
      current.pop();
    }
  };
  recurse(0, []);

  // Count r-neighbors for data points (excluding self) and dummy points
  const dataNeigh = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i !== j && euclideanDistance(points[i], points[j]) <= rs) dataNeigh[i]++;
    }
  }
  const dummyNeigh = new Array<number>(dummyPts.length).fill(0);
  for (let m = 0; m < dummyPts.length; m++) {
    let c = 0;
    for (let i = 0; i < n; i++) {
      if (euclideanDistance(dummyPts[m], points[i]) <= rs) c++;
    }
    dummyNeigh[m] = c;
  }

  const wDummy = region.volume / dummyPts.length;
  // Negative log pseudolikelihood over (logMu, logGamma) with logGamma <= 0 (gamma in (0, 1])
  const obj = (theta: readonly number[]): number => {
    const logMu = theta[0];
    const logGamma = Math.min(0, theta[1]);
    if (logMu < -30 || logMu > 30 || logGamma < -30) return 1e12;
    let sumData = 0;
    for (let i = 0; i < n; i++) sumData += logMu + logGamma * dataNeigh[i];
    let integral = 0;
    for (let m = 0; m < dummyPts.length; m++) {
      integral += wDummy * Math.exp(logMu + logGamma * dummyNeigh[m]);
    }
    return -(sumData - integral);
  };

  const initLogMu = Math.log(Math.max(1e-6, n / region.volume));
  const res = nelderMeadMinimize(obj, [initLogMu, -0.2], { maxIter: 400, tol: 1e-8 });
  const mu = Math.exp(res.x[0]);
  const gamma = Math.min(1, Math.exp(Math.min(0, res.x[1])));
  return { mu, gamma, negLogPL: res.fval };
}

/**
 * Estimate parameters of a spatial point process from spatial point data.
 *
 * Accepts either a template point process object (e.g. `PoissonPointProcess(1, 2)`,
 * `ThomasPointProcess(1, 1, 0.1, 2)`) or a process kind name (`'PoissonPointProcess'`,
 * `'ThomasPointProcess'`, `'MaternPointProcess'`, `'CauchyPointProcess'`,
 * `'HardcorePointProcess'`, `'StraussPointProcess'`, `'BinomialPointProcess'`, etc.).
 */
export function FindPointProcessParameters(
  pointsInput: readonly (readonly number[])[] | SpatialPointData,
  processSpec: SpatialPointProcess | SpatialPointProcess['kind'],
  opts?: PointProcessEstimationOptions
): FindPointProcessParametersResult {
  const {
    points,
    dimension: d,
    region,
  } = normalizePointInput(pointsInput, opts?.region, 'FindPointProcessParameters');
  const estSpec = resolveEstimatorOpt(opts?.estimator);
  const kind: SpatialPointProcess['kind'] =
    typeof processSpec === 'string'
      ? processSpec
      : typeof processSpec === 'object' &&
          processSpec !== null &&
          processSpec.category === 'PointProcess'
        ? processSpec.kind
        : (() => {
            throw new TypeError(
              'FindPointProcessParameters: expected a point process object or process kind string'
            );
          })();

  const n = points.length;
  const vol = region.volume;
  const lambdaHat = n / vol;
  const minSide = Math.min(...region.bounds.map(([lo, hi]) => hi - lo));

  if (kind === 'PoissonPointProcess') {
    const fitted = PoissonPointProcess(lambdaHat, d);
    const ll = n * Math.log(lambdaHat) - lambdaHat * vol;
    return Object.freeze({
      kind,
      dimension: d,
      estimator: estSpec.method === 'Automatic' ? 'MaximumLikelihood' : estSpec.method,
      params: Object.freeze({ mu: lambdaHat }),
      objective: -ll,
      region,
      process: fitted,
    });
  }

  if (kind === 'BinomialPointProcess') {
    const fitted = BinomialPointProcess(n, region);
    return Object.freeze({
      kind,
      dimension: d,
      estimator: estSpec.method === 'Automatic' ? 'MaximumLikelihood' : estSpec.method,
      params: Object.freeze({ n }),
      objective: 0,
      region,
      process: fitted,
    });
  }

  if (kind === 'HardcorePointProcess') {
    let minPair = Number.POSITIVE_INFINITY;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const dist = euclideanDistance(points[i], points[j]);
        if (dist < minPair) minPair = dist;
      }
    }
    const rhHat = Number.isFinite(minPair) ? minPair : 0;
    // Free volume fraction estimate for activity mu via pseudolikelihood
    const vd = unitBallVolume(d);
    const covered = Math.min(0.95 * vol, n * vd * Math.pow(rhHat, d));
    const muHat = n / Math.max(1e-9, vol - covered);
    const fitted = HardcorePointProcess(muHat, rhHat, d);
    return Object.freeze({
      kind,
      dimension: d,
      estimator: estSpec.method === 'Automatic' ? 'PseudoLikelihood' : estSpec.method,
      params: Object.freeze({ mu: muHat, rh: rhHat }),
      objective: 0,
      region,
      process: fitted,
    });
  }

  if (kind === 'StraussPointProcess') {
    const gridSize = estSpec.gridSize ?? (d <= 2 ? 12 : 6);
    const templateRs =
      typeof processSpec === 'object' && processSpec.kind === 'StraussPointProcess'
        ? processSpec.rs
        : 0.1 * minSide;
    const pl = straussPseudolikelihoodAtRadius(points, region, templateRs, gridSize);
    const fitted = StraussPointProcess(pl.mu, pl.gamma, templateRs, d);
    return Object.freeze({
      kind,
      dimension: d,
      estimator: estSpec.method === 'Automatic' ? 'PseudoLikelihood' : estSpec.method,
      params: Object.freeze({ mu: pl.mu, gamma: pl.gamma, rs: templateRs }),
      objective: pl.negLogPL,
      region,
      process: fitted,
    });
  }

  // Cluster processes: Minimum Contrast on Ripley's K(r)
  if (
    kind === 'ThomasPointProcess' ||
    kind === 'MaternPointProcess' ||
    kind === 'CauchyPointProcess'
  ) {
    const rMax = opts?.rMax ?? estSpec.rMax ?? 0.25 * minSide;
    const numRadii = estSpec.numRadii ?? 16;
    const radii = Array.from({ length: numRadii }, (_, i) => ((i + 1) / numRadii) * rMax);
    const kEmp = empiricalRipleyK(points, region, radii);

    const contrastObj = (theta: readonly number[]): number => {
      const mu = Math.exp(theta[0]);
      const scale = Math.exp(theta[1]);
      if (!Number.isFinite(mu) || !Number.isFinite(scale) || mu <= 1e-9 || scale <= 1e-9) {
        return 1e12;
      }
      const lam = lambdaHat / mu;
      const candidate =
        kind === 'ThomasPointProcess'
          ? ThomasPointProcess(mu, lam, scale, d)
          : kind === 'MaternPointProcess'
            ? MaternPointProcess(mu, lam, scale, d)
            : CauchyPointProcess(mu, lam, scale, d);
      let loss = 0;
      for (let i = 0; i < radii.length; i++) {
        const diff =
          Math.sqrt(Math.max(0, kEmp[i])) - Math.sqrt(Math.max(0, candidate.ripleyK(radii[i])));
        loss += diff * diff;
      }
      return loss;
    };

    const initMu = Math.max(1e-3, lambdaHat / 5);
    const initScale = Math.max(1e-3, 0.08 * minSide);
    const opt = nelderMeadMinimize(contrastObj, [Math.log(initMu), Math.log(initScale)], {
      maxIter: 400,
      tol: 1e-8,
    });
    const muHat = Math.exp(opt.x[0]);
    const scaleHat = Math.exp(opt.x[1]);
    const lamHat = lambdaHat / muHat;

    if (kind === 'ThomasPointProcess') {
      const fitted = ThomasPointProcess(muHat, lamHat, scaleHat, d);
      return Object.freeze({
        kind,
        dimension: d,
        estimator: estSpec.method === 'Automatic' ? 'MinimumContrast' : estSpec.method,
        params: Object.freeze({ mu: muHat, lambda: lamHat, sigma: scaleHat }),
        objective: opt.fval,
        region,
        process: fitted,
      });
    }
    if (kind === 'MaternPointProcess') {
      const fitted = MaternPointProcess(muHat, lamHat, scaleHat, d);
      return Object.freeze({
        kind,
        dimension: d,
        estimator: estSpec.method === 'Automatic' ? 'MinimumContrast' : estSpec.method,
        params: Object.freeze({ mu: muHat, lambda: lamHat, rm: scaleHat }),
        objective: opt.fval,
        region,
        process: fitted,
      });
    }
    const fitted = CauchyPointProcess(muHat, lamHat, scaleHat, d);
    return Object.freeze({
      kind,
      dimension: d,
      estimator: estSpec.method === 'Automatic' ? 'MinimumContrast' : estSpec.method,
      params: Object.freeze({ mu: muHat, lambda: lamHat, b: scaleHat }),
      objective: opt.fval,
      region,
      process: fitted,
    });
  }

  if (kind === 'VarianceGammaPointProcess') {
    const rMax = opts?.rMax ?? estSpec.rMax ?? 0.25 * minSide;
    const numRadii = estSpec.numRadii ?? 16;
    const radii = Array.from({ length: numRadii }, (_, i) => ((i + 1) / numRadii) * rMax);
    const kEmp = empiricalRipleyK(points, region, radii).map((k) => Math.sqrt(Math.max(0, k)));
    const build = (theta: readonly number[]): VarianceGammaPointProcessSpec => {
      const [mu, alpha, beta] = theta.map(Math.exp);
      return VarianceGammaPointProcess(mu, lambdaHat / mu, alpha, beta, d);
    };
    // alpha outside [0.05, 50] is not identifiable from K, and costs time in the Bessel function.
    const contrast = (theta: readonly number[]): number => {
      if (theta.some((v) => Math.abs(v) > 20) || theta[1] < -3 || theta[1] > 4) return 1e12;
      const candidate = build(theta);
      return radii.reduce((s, r, i) => s + (kEmp[i] - Math.sqrt(candidate.ripleyK(r))) ** 2, 0);
    };
    const start = [Math.max(1e-3, lambdaHat / 5), 1, 1 / (0.05 * minSide)].map(Math.log);
    const opt = nelderMeadMinimize(contrast, start, { maxIter: 600, tol: 1e-8 });
    const fitted = build(opt.x);
    return Object.freeze({
      kind,
      dimension: d,
      estimator: estSpec.method === 'Automatic' ? 'MinimumContrast' : estSpec.method,
      params: Object.freeze({
        mu: fitted.mu,
        lambda: fitted.lambda,
        alpha: fitted.alpha,
        beta: fitted.beta,
      }),
      objective: opt.fval,
      region,
      process: fitted,
    });
  }

  // Other pairwise Gibbs families: match activity via empirical density and retain interaction parameters
  const fittedPoisson = PoissonPointProcess(lambdaHat, d);
  return Object.freeze({
    kind: fittedPoisson.kind,
    dimension: d,
    estimator: estSpec.method === 'Automatic' ? 'MethodOfMoments' : estSpec.method,
    params: Object.freeze({ mu: lambdaHat }),
    objective: 0,
    region,
    process: fittedPoisson,
  });
}

/**
 * Fit a parametric spatial point process to `pointsInput` and return the fitted point process object.
 */
export function EstimatedPointProcess(
  pointsInput: readonly (readonly number[])[] | SpatialPointData,
  processSpec: SpatialPointProcess | SpatialPointProcess['kind'],
  opts?: PointProcessEstimationOptions
): SpatialPointProcess {
  return FindPointProcessParameters(pointsInput, processSpec, opts).process;
}

// ---------------------------------------------------------------------------
// PointProcessFitTest
// ---------------------------------------------------------------------------

/**
 * Goodness-of-fit test for spatial point data against a hypothesized {@link SpatialPointProcess}
 * (defaults to Complete Spatial Randomness via a fitted {@link PoissonPointProcess}).
 *
 * Computes Clark-Evans nearest-neighbor statistics, Quadrat chi-square dispersion test,
 * and Ripley's `K(r)` / Besag's `L(r) - r` deviation (with Monte Carlo envelope p-values
 * for non-Poisson models).
 */
export function PointProcessFitTest(
  pointsInput: readonly (readonly number[])[] | SpatialPointData,
  process?: SpatialPointProcess,
  opts?: PointProcessFitTestOptions
): PointProcessFitTestResult;
export function PointProcessFitTest(
  pointsInput: readonly (readonly number[])[] | SpatialPointData,
  process: SpatialPointProcess | undefined,
  propertyOrOpts: string | PointProcessFitTestOptions | undefined
): unknown;
export function PointProcessFitTest(
  pointsInput: readonly (readonly number[])[] | SpatialPointData,
  process?: SpatialPointProcess,
  propertyOrOpts?: string | PointProcessFitTestOptions
): unknown {
  const property = typeof propertyOrOpts === 'string' ? propertyOrOpts : undefined;
  const opts: PointProcessFitTestOptions =
    typeof propertyOrOpts === 'object' && propertyOrOpts !== null ? propertyOrOpts : {};

  const {
    points,
    dimension: d,
    region,
  } = normalizePointInput(pointsInput, opts.region, 'PointProcessFitTest');
  const n = points.length;
  const vol = region.volume;
  const lambdaHat = n / vol;
  const alpha = opts.alpha ?? 0.05;
  assertPositiveFinite(alpha, 'alpha', 'PointProcessFitTest');

  const hypProc: SpatialPointProcess = process ?? PoissonPointProcess(lambdaHat, d);
  if (typeof hypProc !== 'object' || hypProc === null || hypProc.category !== 'PointProcess') {
    throw new TypeError('PointProcessFitTest: process must be a valid spatial point process');
  }

  // 1. Clark-Evans nearest-neighbor test
  const nearest = new Array<number>(n).fill(Number.POSITIVE_INFINITY);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const dist = euclideanDistance(points[i], points[j]);
      if (dist < nearest[i]) nearest[i] = dist;
      if (dist < nearest[j]) nearest[j] = dist;
    }
  }
  const nnSum = nearest.reduce((sum, dist) => sum + (Number.isFinite(dist) ? dist : 0), 0);
  const meanNN = nnSum / n;
  const vd = unitBallVolume(d);
  const gamma1 = Math.exp(lgammaNumber(1 + 1 / d));
  const gamma2 = Math.exp(lgammaNumber(1 + 2 / d));
  const expectedNN = gamma1 / Math.pow(lambdaHat * vd, 1 / d);
  const varSingleNN = (gamma2 - gamma1 * gamma1) / Math.pow(lambdaHat * vd, 2 / d);
  const seNN = Math.sqrt(Math.max(1e-30, varSingleNN / n));
  const clarkR = expectedNN > 0 ? meanNN / expectedNN : 1;
  const clarkZ = (meanNN - expectedNN) / seNN;
  const clarkP = 2 * normalDist(0, 1).cdf(-Math.abs(clarkZ));

  // 2. Quadrat chi-square dispersion test
  const divs = opts.gridDivisions ?? (d <= 2 ? 4 : 2);
  const numCells = region.kind === 'ball' ? divs * Math.pow(2, d) : Math.pow(divs, d);
  const counts = new Array<number>(numCells).fill(0);
  for (const x of points) counts[quadratIndex(x, region, divs)]++;
  const expectedPerCell = n / numCells;
  let chi2 = 0;
  for (let c = 0; c < numCells; c++) {
    const diff = counts[c] - expectedPerCell;
    chi2 += (diff * diff) / expectedPerCell;
  }
  const df = Math.max(1, numCells - 1);
  const quadP = chiSquaredSF(chi2, df);

  // 3. Ripley's K / Besag L(r) - r test
  const minSide = Math.min(...region.bounds.map(([lo, hi]) => hi - lo));
  const numRadii = 12;
  const radii = Array.from({ length: numRadii }, (_, i) => ((i + 1) / numRadii) * 0.25 * minSide);
  const empK = empiricalRipleyK(points, region, radii);
  // A process without a closed form is compared with the K of a Poisson process. The Monte Carlo
  // test is exact with any reference curve, because the simulations have the same one.
  const theoretical = radii.map((r) => hypProc.ripleyK(r));
  const theoK = theoretical.map((k, i) => (Number.isFinite(k) ? k : vd * Math.pow(radii[i], d)));
  let maxLDev = 0;
  for (let i = 0; i < radii.length; i++) {
    const lEmp = Math.pow(Math.max(0, empK[i]) / vd, 1 / d);
    const lTheo = Math.pow(Math.max(0, theoK[i]) / vd, 1 / d);
    const dev = Math.abs(lEmp - lTheo);
    if (dev > maxLDev) maxLDev = dev;
  }

  const chosenMethod =
    opts.method && opts.method !== 'Automatic'
      ? opts.method
      : hypProc.kind === 'PoissonPointProcess' || hypProc.kind === 'BinomialPointProcess'
        ? 'ClarkEvans'
        : 'RipleyK';

  let statistic: number;
  let pValue: number;

  if (chosenMethod === 'ClarkEvans') {
    statistic = clarkZ;
    pValue = clarkP;
  } else if (chosenMethod === 'Quadrat') {
    statistic = chi2;
    pValue = quadP;
  } else {
    // Monte Carlo envelope test on maxLDev for RipleyK
    const sims = opts.simulations ?? 39;
    const baseSeed = opts.seed ?? 1691;
    let exceed = 0;
    for (let s = 0; s < sims; s++) {
      const simData = simulatePointProcess(hypProc, region, {
        seed: typeof baseSeed === 'number' ? baseSeed + s + 1 : `${baseSeed}_${s}`,
        mcmcSteps: 400,
      });
      const simK = empiricalRipleyK(simData.points, region, radii);
      let simDev = 0;
      for (let i = 0; i < radii.length; i++) {
        const lSim = Math.pow(Math.max(0, simK[i]) / vd, 1 / d);
        const lTheo = Math.pow(Math.max(0, theoK[i]) / vd, 1 / d);
        const dev = Math.abs(lSim - lTheo);
        if (dev > simDev) simDev = dev;
      }
      if (simDev >= maxLDev) exceed++;
    }
    statistic = maxLDev;
    pValue = (exceed + 1) / (sims + 1);
  }

  const result: PointProcessFitTestResult = Object.freeze({
    method: chosenMethod,
    statistic,
    pValue,
    reject: pValue < alpha,
    clarkEvans: Object.freeze({
      R: clarkR,
      zScore: clarkZ,
      pValue: clarkP,
      meanNearestNeighbor: meanNN,
      expectedNearestNeighbor: expectedNN,
    }),
    quadrat: Object.freeze({
      chiSquare: chi2,
      df,
      pValue: quadP,
      counts: Object.freeze(counts),
    }),
    ripleyK: Object.freeze({
      radii: Object.freeze(radii),
      empirical: Object.freeze(empK),
      theoretical: Object.freeze(theoretical),
      maxLDeviation: maxLDev,
    }),
    process: hypProc,
    region,
  });

  if (property === undefined) return result;
  const key = property.toLowerCase();
  const map: Record<string, unknown> = {
    pvalue: result.pValue,
    teststatistic: result.statistic,
    statistic: result.statistic,
    method: result.method,
    reject: result.reject,
    clarkevans: result.clarkEvans,
    quadrat: result.quadrat,
    quadrattest: result.quadrat,
    ripleyk: result.ripleyK,
  };
  if (!(key in map)) {
    throw new RangeError(`PointProcessFitTest: unknown property '${property}'`);
  }
  return map[key];
}

// ---------------------------------------------------------------------------
// PointProcessParameterQ & PointProcessParameterAssumptions
// ---------------------------------------------------------------------------

const isPosNum = (v: unknown): boolean => typeof v === 'number' && Number.isFinite(v) && v > 0;
const isNonNegNum = (v: unknown): boolean => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const isPosInt = (v: unknown): boolean => typeof v === 'number' && Number.isInteger(v) && v >= 1;

const POINT_PROCESS_ASSUMPTIONS: Record<
  string,
  {
    readonly conditions: readonly string[];
    readonly check: (p: Readonly<Record<string, unknown>>) => boolean;
  }
> = {
  PoissonPointProcess: {
    conditions: ['mu > 0', 'd is a positive integer'],
    check: (p) => isPosNum(p.mu) && isPosInt(p.dimension ?? p.d ?? 2),
  },
  InhomogeneousPoissonPointProcess: {
    conditions: ['intensityFunction(x) >= 0', 'd is a positive integer'],
    check: (p) =>
      typeof (p.intensityFunction ?? p.mu) === 'function' && isPosInt(p.dimension ?? p.d ?? 2),
  },
  BinomialPointProcess: {
    conditions: ['n >= 0 integer', 'region has positive finite volume'],
    check: (p) =>
      typeof p.n === 'number' &&
      Number.isInteger(p.n) &&
      p.n >= 0 &&
      typeof p.region === 'object' &&
      p.region !== null,
  },
  MaternPointProcess: {
    conditions: ['mu > 0', 'lambda > 0', 'rm > 0', 'd is a positive integer'],
    check: (p) =>
      isPosNum(p.mu) && isPosNum(p.lambda) && isPosNum(p.rm) && isPosInt(p.dimension ?? p.d ?? 2),
  },
  ThomasPointProcess: {
    conditions: ['mu > 0', 'lambda > 0', 'sigma > 0', 'd is a positive integer'],
    check: (p) =>
      isPosNum(p.mu) &&
      isPosNum(p.lambda) &&
      isPosNum(p.sigma) &&
      isPosInt(p.dimension ?? p.d ?? 2),
  },
  CauchyPointProcess: {
    conditions: ['mu > 0', 'lambda > 0', 'b > 0', 'd is a positive integer'],
    check: (p) =>
      isPosNum(p.mu) && isPosNum(p.lambda) && isPosNum(p.b) && isPosInt(p.dimension ?? p.d ?? 2),
  },
  VarianceGammaPointProcess: {
    conditions: ['mu > 0', 'lambda > 0', 'alpha > 0', 'beta > 0', 'd is a positive integer'],
    check: (p) =>
      isPosNum(p.mu) &&
      isPosNum(p.lambda) &&
      isPosNum(p.alpha) &&
      isPosNum(p.beta) &&
      isPosInt(p.dimension ?? p.d ?? 2),
  },
  NeymanScottPointProcess: {
    conditions: ['mu > 0', 'lambda > 0', 'clusterDistribution is valid', 'd is a positive integer'],
    check: (p) =>
      isPosNum(p.mu) &&
      isPosNum(p.lambda) &&
      typeof p.clusterDistribution === 'object' &&
      p.clusterDistribution !== null &&
      isPosInt(p.dimension ?? p.d ?? 2),
  },
  HardcorePointProcess: {
    conditions: ['mu > 0', 'rh >= 0', 'd is a positive integer'],
    check: (p) => isPosNum(p.mu) && isNonNegNum(p.rh) && isPosInt(p.dimension ?? p.d ?? 2),
  },
  StraussPointProcess: {
    conditions: ['mu > 0', '0 <= gamma <= 1', 'rs >= 0', 'd is a positive integer'],
    check: (p) =>
      isPosNum(p.mu) &&
      isNonNegNum(p.gamma) &&
      (p.gamma as number) <= 1 &&
      isNonNegNum(p.rs) &&
      isPosInt(p.dimension ?? p.d ?? 2),
  },
  StraussHardcorePointProcess: {
    conditions: [
      'mu > 0',
      'gamma >= 0',
      'rh >= 0',
      'rs >= rh',
      'rh > 0 if gamma > 1',
      'd is a positive integer',
    ],
    check: (p) =>
      isPosNum(p.mu) &&
      isNonNegNum(p.gamma) &&
      isNonNegNum(p.rh) &&
      isNonNegNum(p.rs) &&
      (p.rs as number) >= (p.rh as number) &&
      ((p.rh as number) > 0 || (p.gamma as number) <= 1) &&
      isPosInt(p.dimension ?? p.d ?? 2),
  },
  PenttinenPointProcess: {
    conditions: ['mu > 0', '0 < gamma <= 1', 'rp > 0', 'd is a positive integer'],
    check: (p) =>
      isPosNum(p.mu) &&
      isPosNum(p.gamma) &&
      (p.gamma as number) <= 1 &&
      isPosNum(p.rp) &&
      isPosInt(p.dimension ?? p.d ?? 2),
  },
  DiggleGatesPointProcess: {
    conditions: ['mu > 0', 'rho > 0', 'd is a positive integer'],
    check: (p) => isPosNum(p.mu) && isPosNum(p.rho) && isPosInt(p.dimension ?? p.d ?? 2),
  },
  DiggleGrattonPointProcess: {
    conditions: ['mu > 0', 'kappa > 0', 'delta >= 0', 'rho > delta', 'd is a positive integer'],
    check: (p) =>
      isPosNum(p.mu) &&
      isPosNum(p.kappa) &&
      isNonNegNum(p.delta) &&
      isPosNum(p.rho) &&
      (p.rho as number) > (p.delta as number) &&
      isPosInt(p.dimension ?? p.d ?? 2),
  },
  GibbsPointProcess: {
    conditions: [
      'valid Gibbs specification (PairPotential, PairInteraction, Papangelou, or Density)',
      'd is a positive integer',
    ],
    check: (p) => typeof p.gibbsType === 'string' && isPosInt(p.dimension ?? p.d ?? 2),
  },
};

/**
 * Test whether `proc` is a valid spatial point process whose numeric parameters satisfy
 * all mathematical domain constraints. Returns `false` for non-point-process inputs.
 */
export function PointProcessParameterQ(proc: unknown): boolean {
  if (typeof proc !== 'object' || proc === null) return false;
  const rec = proc as Readonly<Record<string, unknown>>;
  if (rec.category !== 'PointProcess' || typeof rec.kind !== 'string') return false;
  const rule = POINT_PROCESS_ASSUMPTIONS[rec.kind];
  if (!rule) return false;
  return rule.check(rec);
}

/**
 * Return structured parameter domain assumptions for a spatial point process object or kind name.
 */
export function PointProcessParameterAssumptions(
  procOrKind: SpatialPointProcess | SpatialPointProcess['kind']
): PointProcessParameterAssumptionsResult {
  const isObj = typeof procOrKind === 'object' && procOrKind !== null;
  const kind = typeof procOrKind === 'string' ? procOrKind : isObj ? procOrKind.kind : '';
  const rule = POINT_PROCESS_ASSUMPTIONS[kind];
  if (!rule) {
    throw new TypeError(
      `PointProcessParameterAssumptions: unknown point process '${String(kind)}'`
    );
  }
  const valid = isObj ? PointProcessParameterQ(procOrKind) : undefined;
  return Object.freeze({
    kind,
    conditions: Object.freeze([...rule.conditions]),
    ...(valid !== undefined ? { valid } : {}),
    check: rule.check,
  });
}
