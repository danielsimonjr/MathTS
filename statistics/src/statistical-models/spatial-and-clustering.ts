/**
 * Spatial point-pattern statistics, robust location, hierarchical clustering,
 * cluster validation, anomaly detection, connected-component measurements,
 * and multi-kernel KDE (#1683).
 *
 * Covers:
 * - `CentralFeature` (Row 27), `SpatialMedian` (Row 61)
 * - `MeanPointDensity` (Row 49), `EmptySpaceF` (Row 38), `BesagL` (Row 75),
 *   `BinnedVariogramList` (Row 78)
 * - `Dendrogram` (Row 35), `ClusterDissimilarityFunction` (Row 87),
 *   `ClusteringMeasurements` (Row 88)
 * - `AnomalyDetection` (Row 70), `ComponentMeasurements` (Row 29)
 * - `kde` (Row 45)
 *
 * @packageDocumentation
 */
import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { normalQuantile } from '../distribution-functions/cdf-quantile.js';
import { normalCDF } from '../api-bindings/densities.js';
import { lgamma as _lgamma } from '../probability-laws/error-beta-gamma.js';
import { quantileOfSorted } from '../quantile-numpy-methods.js';
import { cholesky } from '@danielsimonjr/mathts-matrix';

type NumericSequence = readonly number[] | Float64Array | VectorMatrix;
type Point = readonly number[];
type PointSet = readonly Point[];

/** Built-in distance metric names. */
export type DistanceMetricName = 'euclidean' | 'manhattan' | 'chebyshev' | 'cosine';

/** Options for {@link CentralFeature}. */
export interface CentralFeatureOptions {
  /** Distance metric name (default `'euclidean'`) or custom distance function. */
  metric?: DistanceMetricName | ((a: readonly number[], b: readonly number[]) => number);
}

/** Options for {@link SpatialMedian}. */
export interface SpatialMedianOptions {
  /** Convergence tolerance (default `1e-10`). */
  tol?: number;
  /** Maximum Vardi-Zhang Weiszfeld iterations (default `500`). */
  maxIter?: number;
}

/** Observation region specification for spatial point-pattern statistics. */
export interface SpatialRegionSpec {
  /** Explicit axis-aligned bounding box `[[min_0, max_0], ...]`. */
  bounds?: readonly (readonly [number, number])[];
  /** Explicit measure (length/area/volume) of the observation region. */
  volume?: number;
  /** For 2D point patterns without explicit bounds/volume: `'convex-hull'` (default) or `'bbox'`. */
  method?: 'convex-hull' | 'bbox';
}

/** Options for {@link EmptySpaceF}. */
export interface EmptySpaceFOptions {
  /** Observation window bounds `[[min_0, max_0], ...]` (default bounding box of points). */
  bounds?: readonly (readonly [number, number])[];
  /** Number of test grid points per dimension (default `25` in 2D, `200` in 1D, `10` in 3D). */
  gridSize?: number;
  /** Boundary correction: `'border'` (default) or `'none'`. */
  boundaryCorrection?: 'border' | 'none';
}

/** Callable estimator returned when {@link EmptySpaceF} or {@link BesagL} is called without `r`. */
export interface PointStatisticEstimator {
  /** Evaluate the spatial summary at radius `r` (scalar or array). */
  evaluate: { (r: number): number; (r: readonly number[]): number[] };
}

/** Options for {@link BesagL}. */
export interface BesagLOptions {
  /** Observation window bounds `[[min_0, max_0], ...]`. */
  bounds?: readonly (readonly [number, number])[];
  /** Explicit observation region volume / area. */
  volume?: number;
  /** Boundary correction: `'border'`, `'translation'`, or `'none'` (default `'none'`). */
  boundaryCorrection?: 'none' | 'border' | 'translation';
}

/** Options for {@link BinnedVariogramList}. */
export interface BinnedVariogramOptions {
  /** Number of distance bins (default `10`) or explicit bin edges. */
  bins?: number | readonly number[];
  /** Maximum lag distance to include (default half of maximum pairwise distance). */
  maxDistance?: number;
  /** Variogram estimator: `'matheron'` (default) or `'cressie-hawkins'`. */
  estimator?: 'matheron' | 'cressie-hawkins';
}

/** Result of {@link BinnedVariogramList}. */
export interface BinnedVariogramResult {
  /** Mean pairwise distance in each non-empty bin (or bin midpoint if empty). */
  distances: number[];
  /** Empirical semivariance estimate per bin (`NaN` for empty bins). */
  semivariances: number[];
  /** Number of point pairs in each bin. */
  counts: number[];
  /** Distance bin edges of length `counts.length + 1`. */
  edges: number[];
}

/** Linkage methods for {@link Dendrogram} and {@link ClusterDissimilarityFunction}. */
export type LinkageMethod =
  'single' | 'complete' | 'average' | 'ward' | 'weighted' | 'centroid' | 'median';

/** Options for {@link Dendrogram}. */
export interface DendrogramOptions {
  /** Linkage criterion (default `'single'`). */
  method?: LinkageMethod;
  /** Distance metric for observation matrix input (default `'euclidean'`). */
  metric?: DistanceMetricName;
  /** True when input is already a square symmetric pairwise distance matrix. */
  precomputed?: boolean;
}

/** Binary tree node representing a merge in a {@link Dendrogram}. */
export interface DendrogramNode {
  /** Cluster identifier (`0..n-1` for leaves, `n..2n-2` for merged clusters). */
  id: number;
  /** Merge height / distance (`0` for leaves). */
  height: number;
  /** Total number of leaf observations in this subtree. */
  size: number;
  /** Left child (`undefined` for leaves). */
  left?: DendrogramNode;
  /** Right child (`undefined` for leaves). */
  right?: DendrogramNode;
}

/** Result of {@link Dendrogram}. */
export interface DendrogramResult {
  /** SciPy-compatible `(n - 1) x 4` linkage matrix `[id1, id2, dist, size]`. */
  linkage: [number, number, number, number][];
  /** Root node of the hierarchical cluster tree. */
  root: DendrogramNode;
  /** Leaf indices in left-to-right dendrogram traversal order. */
  leavesOrder: number[];
}

/** Options for {@link ClusteringMeasurements}. */
export interface ClusteringMeasurementsOptions {
  /** Ground-truth labels for external validation metrics (Rand, ARI, NMI). */
  referenceLabels?: readonly (number | string)[];
}

/** Result of {@link ClusteringMeasurements}. */
export interface ClusteringMeasurementsResult {
  /** Mean silhouette coefficient in `[-1, 1]`. */
  silhouette: number;
  /** Per-observation silhouette values. */
  silhouetteSamples: number[];
  /** Calinski-Harabasz variance ratio index (higher is better). */
  calinskiHarabasz: number;
  /** Davies-Bouldin index (lower is better). */
  daviesBouldin: number;
  /** Dunn index (minimum inter-cluster distance / maximum intra-cluster diameter). */
  dunn: number;
  /** Within-cluster sum of squares. */
  wcss: number;
  /** Between-cluster sum of squares. */
  bcss: number;
  /** Rand index (when `referenceLabels` provided). */
  randIndex?: number;
  /** Adjusted Rand index (when `referenceLabels` provided). */
  adjustedRandIndex?: number;
  /** Normalized mutual information (when `referenceLabels` provided). */
  nmi?: number;
}

/** Detection method for {@link AnomalyDetection}. */
export type AnomalyDetectionMethod = 'modified-zscore' | 'zscore' | 'iqr' | 'mahalanobis' | 'knn';

/** Options for {@link AnomalyDetection}. */
export interface AnomalyDetectionOptions {
  /** Detection method (default `'modified-zscore'` for 1D, `'mahalanobis'` for multi-D). */
  method?: AnomalyDetectionMethod;
  /** Score threshold above which an observation is flagged anomalous. */
  threshold?: number;
  /** Number of nearest neighbors for `'knn'` method (default `5`). */
  k?: number;
}

/** Result of {@link AnomalyDetection}. */
export interface AnomalyDetectionResult {
  /** Boolean mask marking detected anomalies. */
  anomalies: boolean[];
  /** 0-based indices of anomalous observations. */
  indices: number[];
  /** Continuous anomaly score for every observation. */
  scores: number[];
  /** Threshold applied to `scores`. */
  threshold: number;
}

/** Supported component properties for {@link ComponentMeasurements}. */
export type ComponentProperty =
  | 'count'
  | 'area'
  | 'centroid'
  | 'boundingBox'
  | 'perimeter'
  | 'meanIntensity'
  | 'minIntensity'
  | 'maxIntensity'
  | 'equivalentDiskRadius'
  | 'circularity'
  | 'orientation'
  | 'elongation';

/** Options for {@link ComponentMeasurements}. */
export interface ComponentMeasurementsOptions {
  /** Connectivity for binary labeling: `4` or `8` (default `8`). */
  connectivity?: 4 | 8;
  /** Optional intensity image matrix (same shape as label/binary matrix). */
  intensity?: readonly (readonly number[])[];
  /** When true, treats positive distinct integers in input as pre-assigned component labels. */
  labeled?: boolean;
}

/** Measurements computed for one connected component by {@link ComponentMeasurements}. */
export interface ComponentMeasurementEntry {
  /** Positive integer component label. */
  label: number;
  /** Number of pixels in the component. */
  count: number;
  /** Area (pixel count). */
  area: number;
  /** Center of mass `[row, col]`. */
  centroid: [number, number];
  /** Axis-aligned bounding box `[minRow, minCol, maxRow, maxCol]`. */
  boundingBox: [number, number, number, number];
  /** Boundary pixel perimeter estimate. */
  perimeter: number;
  /** Radius of disk with equal area `sqrt(area / pi)`. */
  equivalentDiskRadius: number;
  /** Circularity `4 * pi * area / perimeter^2` (clamped to `[0, 1]`). */
  circularity: number;
  /** Principal-axis orientation in radians `[-pi/2, pi/2]`. */
  orientation: number;
  /** Elongation `1 - minorAxis / majorAxis` in `[0, 1]`. */
  elongation: number;
  /** Mean pixel intensity (when intensity/numeric grid present). */
  meanIntensity: number;
  /** Minimum pixel intensity. */
  minIntensity: number;
  /** Maximum pixel intensity. */
  maxIntensity: number;
}

/** Supported kernels for MATLAB-compatible {@link kde}. */
export type KdeKernelName =
  'normal' | 'box' | 'triangle' | 'epanechnikov' | 'biweight' | 'triweight' | 'cosine';

/** Support domain specification for {@link kde}. */
export type KdeSupport = 'unbounded' | 'positive' | 'nonnegative' | readonly [number, number];

/** Options for MATLAB-compatible {@link kde}. */
export interface KdeOptions {
  /** Smoothing kernel (default `'normal'`). */
  kernel?: KdeKernelName;
  /** Bandwidth rule (`'silverman'`, `'scott'`) or positive number (default `'silverman'`). */
  bandwidth?: 'silverman' | 'scott' | number;
  /** Support constraint (default `'unbounded'`). */
  support?: KdeSupport;
  /** Optional non-negative observation weights. */
  weights?: readonly number[] | Float64Array;
  /** Explicit evaluation grid points (default `numPoints` evenly spaced points). */
  evaluationPoints?: readonly number[] | Float64Array;
  /** Number of default evaluation points (default `100`). */
  numPoints?: number;
}

/** Result of MATLAB-compatible {@link kde}. */
export interface KdeResult {
  /** Evaluation grid points. */
  x: number[];
  /** Estimated probability density values at `x`. */
  density: number[];
  /** Smoothing bandwidth `h` used. */
  bandwidth: number;
  /** Evaluate the estimated density at a scalar point or array of points. */
  evaluate: { (pt: number): number; (pt: readonly number[]): number[] };
  /** Evaluate the estimated cumulative distribution function at a scalar point or array. */
  cdf: { (pt: number): number; (pt: readonly number[]): number[] };
}

const CENTRAL_KEYS = new Set(['metric']);
const SPATIAL_MED_KEYS = new Set(['tol', 'maxIter']);
const REGION_KEYS = new Set(['bounds', 'volume', 'method']);
const ESF_KEYS = new Set(['bounds', 'gridSize', 'boundaryCorrection']);
const BESAG_KEYS = new Set(['bounds', 'volume', 'boundaryCorrection']);
const VARIO_KEYS = new Set(['bins', 'maxDistance', 'estimator']);
const DENDRO_KEYS = new Set(['method', 'metric', 'precomputed']);
const CLUST_MEAS_KEYS = new Set(['referenceLabels']);
const ANOM_KEYS = new Set(['method', 'threshold', 'k']);
const COMP_KEYS = new Set(['connectivity', 'intensity', 'labeled']);
const KDE_KEYS = new Set([
  'kernel',
  'bandwidth',
  'support',
  'weights',
  'evaluationPoints',
  'numPoints',
]);

function assertKeys(fn: string, obj: object, allowed: ReadonlySet<string>): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) throw new TypeError(`${fn}: unknown option "${key}"`);
  }
}

function is2DPointSet(x: unknown): x is PointSet {
  return Array.isArray(x) && x.length > 0 && Array.isArray(x[0]);
}

function validatePointSet(fn: string, pts: PointSet): number[][] {
  if (!Array.isArray(pts) || pts.length === 0) {
    throw new RangeError(`${fn}: point set must be non-empty`);
  }
  const d = pts[0].length;
  if (d === 0) throw new RangeError(`${fn}: point dimension must be >= 1`);
  return pts.map((p) => {
    if (!Array.isArray(p) || p.length !== d) {
      throw new TypeError(`${fn}: all points must have the same dimension ${d}`);
    }
    return p.map((v) => {
      if (typeof v !== 'number' || !Number.isFinite(v)) {
        throw new RangeError(`${fn}: coordinates must be finite numbers`);
      }
      return v;
    });
  });
}

function distFn(
  metric: DistanceMetricName
): (a: readonly number[], b: readonly number[]) => number {
  switch (metric) {
    case 'euclidean':
      return (a, b) => {
        let s = 0;
        for (let i = 0; i < a.length; i++) {
          const d = a[i] - b[i];
          s += d * d;
        }
        return Math.sqrt(s);
      };
    case 'manhattan':
      return (a, b) => {
        let s = 0;
        for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]);
        return s;
      };
    case 'chebyshev':
      return (a, b) => {
        let m = 0;
        for (let i = 0; i < a.length; i++) {
          const d = Math.abs(a[i] - b[i]);
          if (d > m) m = d;
        }
        return m;
      };
    case 'cosine':
      return (a, b) => {
        let dot = 0;
        let na = 0;
        let nb = 0;
        for (let i = 0; i < a.length; i++) {
          dot += a[i] * b[i];
          na += a[i] * a[i];
          nb += b[i] * b[i];
        }
        const denom = Math.sqrt(na * nb);
        return denom > 0 ? 1 - dot / denom : 1;
      };
    default: {
      const _exhaustive: never = metric;
      throw new TypeError(`Unknown distance metric '${_exhaustive as string}'`);
    }
  }
}

/**
 * Wolfram Language `CentralFeature`: finds the 1-medoid observation minimizing the sum
 * of distances to all other observations. Supports 1D numeric vectors and N-D point sets.
 *
 * @param data - Numeric vector or N-D point array
 * @param opts - Optional `{ metric }`
 * @returns The most central element from `data`
 */
export function CentralFeature(data: NumericSequence, opts?: CentralFeatureOptions): number;
export function CentralFeature(data: PointSet, opts?: CentralFeatureOptions): number[];
export function CentralFeature(
  data: NumericSequence | PointSet,
  opts?: CentralFeatureOptions
): number | number[] {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('CentralFeature: options must be a plain object');
    }
    assertKeys('CentralFeature', opts, CENTRAL_KEYS);
  }
  const metric = opts?.metric ?? 'euclidean';
  const distance = typeof metric === 'function' ? metric : distFn(metric);

  if (is2DPointSet(data)) {
    const pts = validatePointSet('CentralFeature', data);
    const n = pts.length;
    if (n === 1) return [...pts[0]];
    let bestIdx = 0;
    let bestSum = Number.POSITIVE_INFINITY;
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let j = 0; j < n; j++) {
        if (i !== j) s += distance(pts[i], pts[j]);
      }
      if (s < bestSum) {
        bestSum = s;
        bestIdx = i;
      }
    }
    return [...pts[bestIdx]];
  }

  const vec = numberVector('CentralFeature', data);
  if (vec.length === 0) throw new RangeError('CentralFeature: input must be non-empty');
  const pts = vec.map((v) => [v]);
  let bestIdx = 0;
  let bestSum = Number.POSITIVE_INFINITY;
  for (let i = 0; i < pts.length; i++) {
    let s = 0;
    for (let j = 0; j < pts.length; j++) {
      if (i !== j) s += distance(pts[i], pts[j]);
    }
    if (s < bestSum) {
      bestSum = s;
      bestIdx = i;
    }
  }
  return vec[bestIdx];
}

/**
 * Wolfram Language `SpatialMedian`: geometric (L1) median minimizing
 * `sum_i ||x - p_i||_2` via the Vardi-Zhang (2000) modified Weiszfeld algorithm.
 *
 * @param points - Non-empty array of N-D points (or 1D numeric vector)
 * @param opts - Optional `{ tol, maxIter }`
 * @returns Geometric median point (or scalar for 1D input)
 */
export function SpatialMedian(points: NumericSequence, opts?: SpatialMedianOptions): number;
export function SpatialMedian(points: PointSet, opts?: SpatialMedianOptions): number[];
export function SpatialMedian(
  points: NumericSequence | PointSet,
  opts?: SpatialMedianOptions
): number | number[] {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('SpatialMedian: options must be a plain object');
    }
    assertKeys('SpatialMedian', opts, SPATIAL_MED_KEYS);
  }
  const tol = opts?.tol ?? 1e-10;
  const maxIter = opts?.maxIter ?? 500;
  if (!(tol > 0) || !Number.isFinite(tol))
    throw new RangeError('SpatialMedian: tol must be positive');
  if (!Number.isInteger(maxIter) || maxIter < 1) {
    throw new RangeError('SpatialMedian: maxIter must be a positive integer');
  }

  if (!is2DPointSet(points)) {
    const vec = numberVector('SpatialMedian', points);
    if (vec.length === 0) throw new RangeError('SpatialMedian: input must be non-empty');
    const s = [...vec].sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 === 1 ? s[m] : 0.5 * (s[m - 1] + s[m]);
  }

  const pts = validatePointSet('SpatialMedian', points);
  const n = pts.length;
  const d = pts[0].length;
  if (n === 1) return [...pts[0]];

  // Initialize at coordinate-wise mean
  const y = new Array<number>(d).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < d; j++) y[j] += pts[i][j];
  }
  for (let j = 0; j < d; j++) y[j] /= n;

  for (let iter = 0; iter < maxIter; iter++) {
    let wSum = 0;
    let zeroCount = 0;
    const tVec = new Array<number>(d).fill(0);
    const rVec = new Array<number>(d).fill(0);

    for (let i = 0; i < n; i++) {
      let distSq = 0;
      for (let j = 0; j < d; j++) {
        const diff = pts[i][j] - y[j];
        distSq += diff * diff;
      }
      const dist = Math.sqrt(distSq);
      if (dist <= 1e-15) {
        zeroCount++;
      } else {
        const inv = 1 / dist;
        wSum += inv;
        for (let j = 0; j < d; j++) {
          tVec[j] += pts[i][j] * inv;
          rVec[j] += (pts[i][j] - y[j]) * inv;
        }
      }
    }

    if (wSum === 0) break;
    const T = tVec.map((v) => v / wSum);
    let rNorm = 0;
    for (let j = 0; j < d; j++) rNorm += rVec[j] * rVec[j];
    rNorm = Math.sqrt(rNorm);

    const gamma = rNorm > 0 ? Math.min(1, zeroCount / rNorm) : 1;
    let stepSq = 0;
    for (let j = 0; j < d; j++) {
      const next = (1 - gamma) * T[j] + gamma * y[j];
      const delta = next - y[j];
      stepSq += delta * delta;
      y[j] = next;
    }
    if (Math.sqrt(stepSq) <= tol) break;
  }
  return y;
}

/** 2D convex hull area via Andrew's monotone chain + shoelace formula. */
function convexHullArea2D(pts: readonly (readonly number[])[]): number {
  const sorted = [...pts].sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]));
  const cross = (o: readonly number[], a: readonly number[], b: readonly number[]): number =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: (readonly number[])[] = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }
  const upper: (readonly number[])[] = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  const hull = lower.concat(upper);
  if (hull.length < 3) return 0;
  let area2 = 0;
  for (let i = 0; i < hull.length; i++) {
    const p1 = hull[i];
    const p2 = hull[(i + 1) % hull.length];
    area2 += p1[0] * p2[1] - p2[0] * p1[1];
  }
  return 0.5 * Math.abs(area2);
}

function boundingBox(pts: readonly (readonly number[])[]): [number, number][] {
  const d = pts[0].length;
  const bounds: [number, number][] = Array.from({ length: d }, () => [
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ]);
  for (const p of pts) {
    for (let j = 0; j < d; j++) {
      if (p[j] < bounds[j][0]) bounds[j][0] = p[j];
      if (p[j] > bounds[j][1]) bounds[j][1] = p[j];
    }
  }
  return bounds;
}

function boxVolume(bounds: readonly (readonly [number, number])[]): number {
  let vol = 1;
  for (const [lo, hi] of bounds) {
    vol *= Math.max(0, hi - lo);
  }
  return vol;
}

/**
 * Wolfram Language `MeanPointDensity`: average intensity `n / volume(region)` of a spatial
 * point configuration. Uses explicit `volume`, `bounds`, 2D convex hull area (default for 2D),
 * or axis-aligned bounding-box measure.
 *
 * @param points - Array of N-D points (or 1D coordinates)
 * @param region - Optional {@link SpatialRegionSpec}
 * @returns Mean point density `n / measure`
 */
export function MeanPointDensity(
  points: PointSet | NumericSequence,
  region?: SpatialRegionSpec
): number {
  if (region !== undefined) {
    if (region === null || typeof region !== 'object' || Array.isArray(region)) {
      throw new TypeError('MeanPointDensity: region must be a plain object');
    }
    assertKeys('MeanPointDensity', region, REGION_KEYS);
  }
  const pts = is2DPointSet(points)
    ? validatePointSet('MeanPointDensity', points)
    : numberVector('MeanPointDensity', points).map((v) => [v]);
  const n = pts.length;
  if (n === 0) throw new RangeError('MeanPointDensity: points must be non-empty');

  let vol: number;
  if (region?.volume !== undefined) {
    if (
      typeof region.volume !== 'number' ||
      !Number.isFinite(region.volume) ||
      region.volume <= 0
    ) {
      throw new RangeError('MeanPointDensity: region.volume must be positive and finite');
    }
    vol = region.volume;
  } else if (region?.bounds !== undefined) {
    vol = boxVolume(region.bounds);
  } else if (pts[0].length === 2 && region?.method !== 'bbox') {
    const hullArea = convexHullArea2D(pts);
    vol = hullArea > 0 ? hullArea : boxVolume(boundingBox(pts));
  } else {
    vol = boxVolume(boundingBox(pts));
  }
  return vol > 0 ? n / vol : Number.POSITIVE_INFINITY;
}

function distToBoundary(
  pt: readonly number[],
  bounds: readonly (readonly [number, number])[]
): number {
  let minD = Number.POSITIVE_INFINITY;
  for (let j = 0; j < bounds.length; j++) {
    const dLo = pt[j] - bounds[j][0];
    const dHi = bounds[j][1] - pt[j];
    const m = dLo < dHi ? dLo : dHi;
    if (m < minD) minD = m;
  }
  return minD;
}

/**
 * Wolfram Language `EmptySpaceF`: spherical contact distribution function `F(r)` estimating
 * the probability that a random location in the observation window lies within distance `r`
 * of at least one point of `points`.
 *
 * @param points - Spatial point configuration (`N x D` array)
 * @param r - Optional radius or array of radii (if omitted, returns `{ evaluate }`)
 * @param opts - Optional `{ bounds, gridSize, boundaryCorrection }`
 * @returns Estimated `F(r)` value, array of values, or reusable {@link PointStatisticEstimator}
 */
export function EmptySpaceF(points: PointSet, r: number, opts?: EmptySpaceFOptions): number;
export function EmptySpaceF(
  points: PointSet,
  r: readonly number[],
  opts?: EmptySpaceFOptions
): number[];
export function EmptySpaceF(
  points: PointSet,
  r?: undefined,
  opts?: EmptySpaceFOptions
): PointStatisticEstimator;
export function EmptySpaceF(
  points: PointSet,
  r?: number | readonly number[],
  opts?: EmptySpaceFOptions
): number | number[] | PointStatisticEstimator {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('EmptySpaceF: options must be a plain object');
    }
    assertKeys('EmptySpaceF', opts, ESF_KEYS);
  }
  const pts = validatePointSet('EmptySpaceF', points);
  const d = pts[0].length;
  const win = opts?.bounds ?? boundingBox(pts);
  if (win.length !== d) {
    throw new RangeError('EmptySpaceF: bounds dimension must match point dimension');
  }
  const correction = opts?.boundaryCorrection ?? 'border';
  if (correction !== 'border' && correction !== 'none') {
    throw new TypeError("EmptySpaceF: boundaryCorrection must be 'border' or 'none'");
  }
  const defaultGrid = d === 1 ? 200 : d === 2 ? 25 : Math.max(4, Math.round(Math.pow(1000, 1 / d)));
  const gridSize = opts?.gridSize ?? defaultGrid;
  if (!Number.isInteger(gridSize) || gridSize < 2) {
    throw new RangeError('EmptySpaceF: gridSize must be an integer >= 2');
  }

  // Generate deterministic test grid across observation window
  const gridPts: number[][] = [];
  const cur = new Array<number>(d);
  const buildGrid = (dim: number): void => {
    if (dim === d) {
      gridPts.push([...cur]);
      return;
    }
    const [lo, hi] = win[dim];
    const step = (hi - lo) / gridSize;
    for (let i = 0; i < gridSize; i++) {
      cur[dim] = lo + (i + 0.5) * step;
      buildGrid(dim + 1);
    }
  };
  buildGrid(0);

  const euclid = distFn('euclidean');
  const nearestDists = new Float64Array(gridPts.length);
  const borderDists = new Float64Array(gridPts.length);
  for (let i = 0; i < gridPts.length; i++) {
    let minD = Number.POSITIVE_INFINITY;
    for (let j = 0; j < pts.length; j++) {
      const dist = euclid(gridPts[i], pts[j]);
      if (dist < minD) minD = dist;
    }
    nearestDists[i] = minD;
    borderDists[i] = distToBoundary(gridPts[i], win);
  }

  const evalOne = (radius: number): number => {
    if (typeof radius !== 'number' || Number.isNaN(radius)) return NaN;
    if (radius < 0) return 0;
    let num = 0;
    let den = 0;
    for (let i = 0; i < gridPts.length; i++) {
      if (correction === 'border' && borderDists[i] < radius) continue;
      den++;
      if (nearestDists[i] <= radius) num++;
    }
    if (den === 0) {
      // Radius exceeds half-width of window: fall back to uncorrected
      for (let i = 0; i < gridPts.length; i++) {
        if (nearestDists[i] <= radius) num++;
      }
      return num / gridPts.length;
    }
    return num / den;
  };

  function evaluate(rad: number): number;
  function evaluate(rad: readonly number[]): number[];
  function evaluate(rad: number | readonly number[]): number | number[] {
    return typeof rad === 'number' ? evalOne(rad) : rad.map(evalOne);
  }

  if (r === undefined) return { evaluate };
  return typeof r === 'number' ? evalOne(r) : r.map(evalOne);
}

/**
 * Wolfram Language `BesagL`: Besag's variance-stabilized transformation of Ripley's K function,
 * `L(r) = (K(r) / omega_d)^(1 / d)` where `omega_d = pi^(d/2) / Gamma(d/2 + 1)`.
 * Under complete spatial randomness (CSR), `L(r) ≈ r`.
 *
 * @param points - Spatial point configuration (`N x D` array, `N >= 2`)
 * @param r - Optional radius or array of radii (if omitted, returns `{ evaluate }`)
 * @param opts - Optional `{ bounds, volume, boundaryCorrection }`
 * @returns Estimated `L(r)` value, array of values, or reusable {@link PointStatisticEstimator}
 */
export function BesagL(points: PointSet, r: number, opts?: BesagLOptions): number;
export function BesagL(points: PointSet, r: readonly number[], opts?: BesagLOptions): number[];
export function BesagL(
  points: PointSet,
  r?: undefined,
  opts?: BesagLOptions
): PointStatisticEstimator;
export function BesagL(
  points: PointSet,
  r?: number | readonly number[],
  opts?: BesagLOptions
): number | number[] | PointStatisticEstimator {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('BesagL: options must be a plain object');
    }
    assertKeys('BesagL', opts, BESAG_KEYS);
  }
  const pts = validatePointSet('BesagL', points);
  const n = pts.length;
  if (n < 2) throw new RangeError('BesagL: requires at least 2 points');
  const d = pts[0].length;
  const win = opts?.bounds ?? boundingBox(pts);
  const vol = opts?.volume ?? boxVolume(win);
  if (!(vol > 0) || !Number.isFinite(vol)) {
    throw new RangeError('BesagL: observation region volume must be positive and finite');
  }
  const correction = opts?.boundaryCorrection ?? 'none';
  if (correction !== 'none' && correction !== 'border' && correction !== 'translation') {
    throw new TypeError("BesagL: boundaryCorrection must be 'none', 'border', or 'translation'");
  }

  const omegaD = Math.pow(Math.PI, 0.5 * d) / Math.exp(_lgamma(0.5 * d + 1) as number);
  const euclid = distFn('euclidean');
  const borderDists = pts.map((p) => distToBoundary(p, win));
  const winWidths = win.map(([lo, hi]) => Math.max(1e-12, hi - lo));

  const evalOne = (radius: number): number => {
    if (typeof radius !== 'number' || Number.isNaN(radius)) return NaN;
    if (radius <= 0) return 0;
    let sum = 0;
    let activeCount = 0;
    for (let i = 0; i < n; i++) {
      if (correction === 'border' && borderDists[i] < radius) continue;
      activeCount++;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const dist = euclid(pts[i], pts[j]);
        if (dist <= radius) {
          if (correction === 'translation') {
            let overlap = 1;
            for (let k = 0; k < d; k++) {
              overlap *= Math.max(1e-12, winWidths[k] - Math.abs(pts[i][k] - pts[j][k]));
            }
            sum += vol / overlap;
          } else {
            sum += 1;
          }
        }
      }
    }
    if (activeCount === 0) return NaN;
    const K =
      correction === 'border' ? (vol / (activeCount * (n - 1))) * sum : (vol / (n * (n - 1))) * sum;
    return Math.pow(Math.max(0, K / omegaD), 1 / d);
  };

  function evaluate(rad: number): number;
  function evaluate(rad: readonly number[]): number[];
  function evaluate(rad: number | readonly number[]): number | number[] {
    return typeof rad === 'number' ? evalOne(rad) : rad.map(evalOne);
  }

  if (r === undefined) return { evaluate };
  return typeof r === 'number' ? evalOne(r) : r.map(evalOne);
}

/**
 * Wolfram Language `BinnedVariogramList`: empirical binned semivariogram using Matheron's
 * classical estimator (default) or Cressie-Hawkins' robust estimator.
 *
 * @param locations - Spatial coordinates (`N x D` array or 1D array)
 * @param values - Observed field values at each location (length `N`)
 * @param opts - Optional `{ bins, maxDistance, estimator }`
 * @returns `{ distances, semivariances, counts, edges }`
 */
export function BinnedVariogramList(
  locations: PointSet | NumericSequence,
  values: NumericSequence,
  opts?: BinnedVariogramOptions
): BinnedVariogramResult {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('BinnedVariogramList: options must be a plain object');
    }
    assertKeys('BinnedVariogramList', opts, VARIO_KEYS);
  }
  const pts = is2DPointSet(locations)
    ? validatePointSet('BinnedVariogramList', locations)
    : numberVector('BinnedVariogramList', locations).map((v) => [v]);
  const vals = numberVector('BinnedVariogramList', values);
  if (pts.length !== vals.length) {
    throw new RangeError('BinnedVariogramList: locations and values must have the same length');
  }
  if (pts.length < 2) {
    throw new RangeError('BinnedVariogramList: requires at least 2 observations');
  }
  const estimator = opts?.estimator ?? 'matheron';
  if (estimator !== 'matheron' && estimator !== 'cressie-hawkins') {
    throw new TypeError("BinnedVariogramList: estimator must be 'matheron' or 'cressie-hawkins'");
  }

  const euclid = distFn('euclidean');
  const pairDists: number[] = [];
  const pairDiffs: number[] = [];
  let maxPairD = 0;
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const dist = euclid(pts[i], pts[j]);
      pairDists.push(dist);
      pairDiffs.push(Math.abs(vals[i] - vals[j]));
      if (dist > maxPairD) maxPairD = dist;
    }
  }
  const maxD = opts?.maxDistance ?? 0.5 * maxPairD;
  if (!(maxD > 0) || !Number.isFinite(maxD)) {
    throw new RangeError('BinnedVariogramList: maxDistance must be positive and finite');
  }

  let edges: number[];
  const binSpec = opts?.bins ?? 10;
  if (Array.isArray(binSpec)) {
    if (binSpec.length < 2) {
      throw new RangeError('BinnedVariogramList: bin edges must have at least 2 entries');
    }
    edges = Array.from(binSpec);
  } else {
    if (typeof binSpec !== 'number' || !Number.isInteger(binSpec) || binSpec < 1) {
      throw new RangeError('BinnedVariogramList: bins must be a positive integer or edge array');
    }
    edges = Array.from({ length: binSpec + 1 }, (_, i) =>
      i === binSpec ? maxD : (i * maxD) / binSpec
    );
  }

  const nbins = edges.length - 1;
  const sumD = new Float64Array(nbins);
  const sumSq = new Float64Array(nbins);
  const sumRoot = new Float64Array(nbins);
  const counts = new Array<number>(nbins).fill(0);

  for (let k = 0; k < pairDists.length; k++) {
    const dist = pairDists[k];
    if (dist < edges[0] || dist > edges[nbins]) continue;
    let bin = nbins - 1;
    for (let b = 0; b < nbins; b++) {
      if (dist < edges[b + 1] || b === nbins - 1) {
        bin = b;
        break;
      }
    }
    const diff = pairDiffs[k];
    counts[bin]++;
    sumD[bin] += dist;
    sumSq[bin] += diff * diff;
    sumRoot[bin] += Math.sqrt(diff);
  }

  const distances = new Array<number>(nbins);
  const semivariances = new Array<number>(nbins);
  for (let b = 0; b < nbins; b++) {
    const c = counts[b];
    if (c === 0) {
      distances[b] = 0.5 * (edges[b] + edges[b + 1]);
      semivariances[b] = NaN;
    } else {
      distances[b] = sumD[b] / c;
      if (estimator === 'matheron') {
        semivariances[b] = sumSq[b] / (2 * c);
      } else {
        const avgRoot = sumRoot[b] / c;
        semivariances[b] = (0.5 * Math.pow(avgRoot, 4)) / (0.457 + 0.494 / c + 0.045 / (c * c));
      }
    }
  }
  return { distances, semivariances, counts, edges };
}

/**
 * Wolfram Language `Dendrogram`: hierarchical agglomerative clustering matching
 * `scipy.cluster.hierarchy.linkage` across `'single'`, `'complete'`, `'average'`,
 * `'ward'`, `'weighted'`, `'centroid'`, and `'median'` linkage methods.
 *
 * @param data - Observation matrix (`N x D`) or square pairwise distance matrix (with `{ precomputed: true }`)
 * @param opts - Optional `{ method, metric, precomputed }`
 * @returns `{ linkage, root, leavesOrder }`
 */
export function Dendrogram(data: PointSet, opts?: DendrogramOptions): DendrogramResult {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('Dendrogram: options must be a plain object');
    }
    assertKeys('Dendrogram', opts, DENDRO_KEYS);
  }
  const method: LinkageMethod = opts?.method ?? 'single';
  const validMethods = new Set<LinkageMethod>([
    'single',
    'complete',
    'average',
    'ward',
    'weighted',
    'centroid',
    'median',
  ]);
  if (!validMethods.has(method)) {
    throw new TypeError(`Dendrogram: unknown linkage method '${String(method)}'`);
  }
  const metric: DistanceMetricName = opts?.metric ?? 'euclidean';
  const precomputed = opts?.precomputed ?? false;
  const pts = validatePointSet('Dendrogram', data);
  const n = pts.length;
  if (n < 2) throw new RangeError('Dendrogram: requires at least 2 observations');

  // Pairwise distance matrix
  const D: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  if (precomputed) {
    if (pts[0].length !== n) {
      throw new RangeError('Dendrogram: precomputed distance matrix must be square');
    }
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) D[i][j] = pts[i][j];
    }
  } else {
    const df = distFn(metric);
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const dist = df(pts[i], pts[j]);
        D[i][j] = dist;
        D[j][i] = dist;
      }
    }
  }

  interface ActiveCluster {
    id: number;
    size: number;
    node: DendrogramNode;
    dists: Map<number, number>;
  }

  const active = new Map<number, ActiveCluster>();
  for (let i = 0; i < n; i++) {
    const dists = new Map<number, number>();
    for (let j = 0; j < n; j++) {
      if (i !== j) dists.set(j, D[i][j]);
    }
    active.set(i, {
      id: i,
      size: 1,
      node: { id: i, height: 0, size: 1 },
      dists,
    });
  }

  const linkage: [number, number, number, number][] = [];
  let nextId = n;

  while (active.size > 1) {
    const ids = Array.from(active.keys()).sort((a, b) => a - b);
    let bestA = ids[0];
    let bestB = ids[1];
    let bestDist = Number.POSITIVE_INFINITY;
    for (let i = 0; i < ids.length; i++) {
      const ca = active.get(ids[i])!;
      for (let j = i + 1; j < ids.length; j++) {
        const bId = ids[j];
        const dist = ca.dists.get(bId)!;
        if (dist < bestDist) {
          bestDist = dist;
          bestA = ids[i];
          bestB = bId;
        }
      }
    }

    const ca = active.get(bestA)!;
    const cb = active.get(bestB)!;
    const newSize = ca.size + cb.size;
    const newId = nextId++;
    const newNode: DendrogramNode = {
      id: newId,
      height: bestDist,
      size: newSize,
      left: ca.node,
      right: cb.node,
    };
    linkage.push([ca.id, cb.id, bestDist, newSize]);

    active.delete(bestA);
    active.delete(bestB);

    // Lance-Williams update to every remaining active cluster
    const newDists = new Map<number, number>();
    for (const [kId, ck] of active.entries()) {
      const da = ca.dists.get(kId)!;
      const db = cb.dists.get(kId)!;
      ck.dists.delete(bestA);
      ck.dists.delete(bestB);
      let dNew: number;
      switch (method) {
        case 'single':
          dNew = Math.min(da, db);
          break;
        case 'complete':
          dNew = Math.max(da, db);
          break;
        case 'average':
          dNew = (ca.size * da + cb.size * db) / newSize;
          break;
        case 'weighted':
          dNew = 0.5 * (da + db);
          break;
        case 'centroid': {
          const val =
            (ca.size * da * da + cb.size * db * db) / newSize -
            (ca.size * cb.size * bestDist * bestDist) / (newSize * newSize);
          dNew = Math.sqrt(Math.max(0, val));
          break;
        }
        case 'median': {
          const val = 0.5 * da * da + 0.5 * db * db - 0.25 * bestDist * bestDist;
          dNew = Math.sqrt(Math.max(0, val));
          break;
        }
        case 'ward': {
          const denom = newSize + ck.size;
          const val =
            ((ca.size + ck.size) * da * da +
              (cb.size + ck.size) * db * db -
              ck.size * bestDist * bestDist) /
            denom;
          dNew = Math.sqrt(Math.max(0, val));
          break;
        }
      }
      newDists.set(kId, dNew);
      ck.dists.set(newId, dNew);
    }

    active.set(newId, { id: newId, size: newSize, node: newNode, dists: newDists });
  }

  const root = active.values().next().value!.node;
  const leavesOrder: number[] = [];
  const collectLeaves = (node: DendrogramNode): void => {
    if (!node.left && !node.right) {
      leavesOrder.push(node.id);
      return;
    }
    if (node.left) collectLeaves(node.left);
    if (node.right) collectLeaves(node.right);
  };
  collectLeaves(root);

  return { linkage, root, leavesOrder };
}

/**
 * Wolfram Language `ClusterDissimilarityFunction`: returns a dissimilarity evaluator
 * `(clusterA, clusterB) => number` for the named linkage criterion (`'single'`, `'complete'`,
 * `'average'`, `'ward'`, `'centroid'`, `'hausdorff'`).
 *
 * @param method - Dissimilarity criterion (default `'average'`)
 * @param metric - Underlying point distance metric (default `'euclidean'`)
 * @returns Function computing dissimilarity between two point clusters
 */
export function ClusterDissimilarityFunction(
  method: 'single' | 'complete' | 'average' | 'ward' | 'centroid' | 'hausdorff' = 'average',
  metric: DistanceMetricName = 'euclidean'
): (clusterA: PointSet, clusterB: PointSet) => number {
  const df = distFn(metric);
  const valid = new Set(['single', 'complete', 'average', 'ward', 'centroid', 'hausdorff']);
  if (!valid.has(method)) {
    throw new TypeError(`ClusterDissimilarityFunction: unknown method '${String(method)}'`);
  }

  return (clusterA: PointSet, clusterB: PointSet): number => {
    const A = validatePointSet('ClusterDissimilarityFunction', clusterA);
    const B = validatePointSet('ClusterDissimilarityFunction', clusterB);
    if (A[0].length !== B[0].length) {
      throw new RangeError('ClusterDissimilarityFunction: clusters must have the same dimension');
    }
    if (method === 'single') {
      let best = Number.POSITIVE_INFINITY;
      for (const a of A) {
        for (const b of B) {
          const d = df(a, b);
          if (d < best) best = d;
        }
      }
      return best;
    }
    if (method === 'complete') {
      let best = 0;
      for (const a of A) {
        for (const b of B) {
          const d = df(a, b);
          if (d > best) best = d;
        }
      }
      return best;
    }
    if (method === 'average') {
      let sum = 0;
      for (const a of A) {
        for (const b of B) sum += df(a, b);
      }
      return sum / (A.length * B.length);
    }
    if (method === 'hausdorff') {
      let hAB = 0;
      for (const a of A) {
        let minD = Number.POSITIVE_INFINITY;
        for (const b of B) {
          const d = df(a, b);
          if (d < minD) minD = d;
        }
        if (minD > hAB) hAB = minD;
      }
      let hBA = 0;
      for (const b of B) {
        let minD = Number.POSITIVE_INFINITY;
        for (const a of A) {
          const d = df(a, b);
          if (d < minD) minD = d;
        }
        if (minD > hBA) hBA = minD;
      }
      return Math.max(hAB, hBA);
    }
    // centroid or ward
    const dim = A[0].length;
    const cA = new Array<number>(dim).fill(0);
    const cB = new Array<number>(dim).fill(0);
    for (const a of A) for (let j = 0; j < dim; j++) cA[j] += a[j];
    for (const b of B) for (let j = 0; j < dim; j++) cB[j] += b[j];
    for (let j = 0; j < dim; j++) {
      cA[j] /= A.length;
      cB[j] /= B.length;
    }
    const cd = df(cA, cB);
    if (method === 'centroid') return cd;
    return Math.sqrt((2 * A.length * B.length) / (A.length + B.length)) * cd;
  };
}

/**
 * Wolfram Language `ClusteringMeasurements`: internal (silhouette, Calinski-Harabasz,
 * Davies-Bouldin, Dunn, WCSS, BCSS) and optional external (Rand, Adjusted Rand, NMI)
 * cluster quality indices.
 *
 * @param data - Observation matrix (`N x D`)
 * @param labels - Cluster assignment label for each observation (length `N`)
 * @param opts - Optional `{ referenceLabels }` for external validation indices
 * @returns A {@link ClusteringMeasurementsResult}
 */
export function ClusteringMeasurements(
  data: PointSet,
  labels: readonly (number | string)[],
  opts?: ClusteringMeasurementsOptions
): ClusteringMeasurementsResult {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('ClusteringMeasurements: options must be a plain object');
    }
    assertKeys('ClusteringMeasurements', opts, CLUST_MEAS_KEYS);
  }
  const pts = validatePointSet('ClusteringMeasurements', data);
  const n = pts.length;
  const d = pts[0].length;
  if (!Array.isArray(labels) || labels.length !== n) {
    throw new RangeError('ClusteringMeasurements: labels must have the same length as data');
  }

  const clusterMap = new Map<number | string, number[]>();
  for (let i = 0; i < n; i++) {
    let arr = clusterMap.get(labels[i]);
    if (!arr) {
      arr = [];
      clusterMap.set(labels[i], arr);
    }
    arr.push(i);
  }
  const clusters = Array.from(clusterMap.values());
  const k = clusters.length;
  const euclid = distFn('euclidean');

  // Centroids and overall mean
  const overallMean = new Array<number>(d).fill(0);
  for (const p of pts) for (let j = 0; j < d; j++) overallMean[j] += p[j];
  for (let j = 0; j < d; j++) overallMean[j] /= n;

  const centroids: number[][] = clusters.map((idxs) => {
    const c = new Array<number>(d).fill(0);
    for (const i of idxs) for (let j = 0; j < d; j++) c[j] += pts[i][j];
    for (let j = 0; j < d; j++) c[j] /= idxs.length;
    return c;
  });

  // WCSS & BCSS
  let wcss = 0;
  let bcss = 0;
  for (let c = 0; c < k; c++) {
    const idxs = clusters[c];
    const cen = centroids[c];
    for (const i of idxs) {
      for (let j = 0; j < d; j++) {
        const diff = pts[i][j] - cen[j];
        wcss += diff * diff;
      }
    }
    let dMean2 = 0;
    for (let j = 0; j < d; j++) {
      const diff = cen[j] - overallMean[j];
      dMean2 += diff * diff;
    }
    bcss += idxs.length * dMean2;
  }

  const calinskiHarabasz = k > 1 && k < n && wcss > 0 ? bcss / (k - 1) / (wcss / (n - k)) : NaN;

  // Silhouette
  const silhouetteSamples = new Array<number>(n).fill(0);
  if (k > 1) {
    for (let c = 0; c < k; c++) {
      const idxs = clusters[c];
      if (idxs.length <= 1) continue;
      for (const i of idxs) {
        let aSum = 0;
        for (const j of idxs) {
          if (i !== j) aSum += euclid(pts[i], pts[j]);
        }
        const a = aSum / (idxs.length - 1);
        let b = Number.POSITIVE_INFINITY;
        for (let oc = 0; oc < k; oc++) {
          if (oc === c) continue;
          const oIdxs = clusters[oc];
          let oSum = 0;
          for (const j of oIdxs) oSum += euclid(pts[i], pts[j]);
          const avg = oSum / oIdxs.length;
          if (avg < b) b = avg;
        }
        const denom = Math.max(a, b);
        silhouetteSamples[i] = denom > 0 ? (b - a) / denom : 0;
      }
    }
  }
  const silhouette = silhouetteSamples.reduce((s, v) => s + v, 0) / n;

  // Davies-Bouldin
  let daviesBouldin = NaN;
  if (k > 1) {
    const scatters = clusters.map((idxs, c) => {
      let s = 0;
      for (const i of idxs) s += euclid(pts[i], centroids[c]);
      return s / idxs.length;
    });
    let dbSum = 0;
    for (let i = 0; i < k; i++) {
      let maxRatio = 0;
      for (let j = 0; j < k; j++) {
        if (i === j) continue;
        const m = euclid(centroids[i], centroids[j]);
        const r = m > 0 ? (scatters[i] + scatters[j]) / m : Number.POSITIVE_INFINITY;
        if (r > maxRatio) maxRatio = r;
      }
      dbSum += maxRatio;
    }
    daviesBouldin = dbSum / k;
  }

  // Dunn index
  let dunn = NaN;
  if (k > 1) {
    let maxDiam = 0;
    for (const idxs of clusters) {
      for (let a = 0; a < idxs.length; a++) {
        for (let b = a + 1; b < idxs.length; b++) {
          const dist = euclid(pts[idxs[a]], pts[idxs[b]]);
          if (dist > maxDiam) maxDiam = dist;
        }
      }
    }
    let minInter = Number.POSITIVE_INFINITY;
    for (let c1 = 0; c1 < k; c1++) {
      for (let c2 = c1 + 1; c2 < k; c2++) {
        for (const i of clusters[c1]) {
          for (const j of clusters[c2]) {
            const dist = euclid(pts[i], pts[j]);
            if (dist < minInter) minInter = dist;
          }
        }
      }
    }
    dunn = maxDiam > 0 ? minInter / maxDiam : Number.POSITIVE_INFINITY;
  }

  const out: ClusteringMeasurementsResult = {
    silhouette,
    silhouetteSamples,
    calinskiHarabasz,
    daviesBouldin,
    dunn,
    wcss,
    bcss,
  };

  if (opts?.referenceLabels !== undefined) {
    const ref = opts.referenceLabels;
    if (!Array.isArray(ref) || ref.length !== n) {
      throw new RangeError('ClusteringMeasurements: referenceLabels must have length N');
    }
    // Contingency table between labels and referenceLabels
    const uA = Array.from(new Set(labels));
    const uB = Array.from(new Set(ref));
    const mapA = new Map(uA.map((v, i) => [v, i]));
    const mapB = new Map(uB.map((v, i) => [v, i]));
    const tbl: number[][] = Array.from({ length: uA.length }, () =>
      new Array<number>(uB.length).fill(0)
    );
    const rowS = new Array<number>(uA.length).fill(0);
    const colS = new Array<number>(uB.length).fill(0);
    for (let i = 0; i < n; i++) {
      const a = mapA.get(labels[i])!;
      const b = mapB.get(ref[i])!;
      tbl[a][b]++;
      rowS[a]++;
      colS[b]++;
    }
    const c2 = (m: number): number => (m * (m - 1)) / 2;
    let sumNij = 0;
    for (let i = 0; i < uA.length; i++) {
      for (let j = 0; j < uB.length; j++) sumNij += c2(tbl[i][j]);
    }
    let sumAi = 0;
    for (const a of rowS) sumAi += c2(a);
    let sumBj = 0;
    for (const b of colS) sumBj += c2(b);
    const totalPairs = c2(n);
    const agree = totalPairs - sumAi - sumBj + 2 * sumNij;
    out.randIndex = totalPairs > 0 ? agree / totalPairs : 1;
    const expected = totalPairs > 0 ? (sumAi * sumBj) / totalPairs : 0;
    const maxIdx = 0.5 * (sumAi + sumBj);
    out.adjustedRandIndex = maxIdx === expected ? 1 : (sumNij - expected) / (maxIdx - expected);

    // Normalized mutual information (arithmetic mean normalization)
    let mi = 0;
    let hA = 0;
    let hB = 0;
    for (const a of rowS) if (a > 0) hA -= (a / n) * Math.log(a / n);
    for (const b of colS) if (b > 0) hB -= (b / n) * Math.log(b / n);
    for (let i = 0; i < uA.length; i++) {
      for (let j = 0; j < uB.length; j++) {
        const c = tbl[i][j];
        if (c > 0) mi += (c / n) * Math.log((n * c) / (rowS[i] * colS[j]));
      }
    }
    out.nmi = hA + hB > 0 ? (2 * mi) / (hA + hB) : 1;
  }

  return out;
}

/**
 * Wolfram Language `AnomalyDetection`: detects anomalous observations in 1D numeric vectors
 * or N-D point matrices using `'modified-zscore'`, `'zscore'`, `'iqr'`, `'mahalanobis'`, or `'knn'`.
 *
 * @param data - 1D vector or N-D observation matrix
 * @param opts - Optional `{ method, threshold, k }`
 * @returns `{ anomalies, indices, scores, threshold }`
 */
export function AnomalyDetection(
  data: NumericSequence | PointSet,
  opts?: AnomalyDetectionOptions
): AnomalyDetectionResult {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('AnomalyDetection: options must be a plain object');
    }
    assertKeys('AnomalyDetection', opts, ANOM_KEYS);
  }
  const isMulti = is2DPointSet(data);
  const method: AnomalyDetectionMethod =
    opts?.method ?? (isMulti ? 'mahalanobis' : 'modified-zscore');
  const valid = new Set<AnomalyDetectionMethod>([
    'modified-zscore',
    'zscore',
    'iqr',
    'mahalanobis',
    'knn',
  ]);
  if (!valid.has(method)) {
    throw new TypeError(`AnomalyDetection: unknown method '${String(method)}'`);
  }

  let scores: number[];
  let threshold: number;

  if (!isMulti && (method === 'modified-zscore' || method === 'zscore' || method === 'iqr')) {
    const xs = numberVector('AnomalyDetection', data);
    const n = xs.length;
    if (n === 0) throw new RangeError('AnomalyDetection: input must be non-empty');
    if (method === 'zscore') {
      const m = xs.reduce((s, v) => s + v, 0) / n;
      const sd = Math.sqrt(xs.reduce((s, v) => s + (v - m) ** 2, 0) / Math.max(1, n - 1));
      scores = xs.map((v) => (sd > 0 ? Math.abs(v - m) / sd : 0));
      threshold = opts?.threshold ?? 3;
    } else if (method === 'modified-zscore') {
      const sorted = [...xs].sort((a, b) => a - b);
      const med = quantileOfSorted(sorted, 0.5, 'linear');
      const devs = xs.map((v) => Math.abs(v - med)).sort((a, b) => a - b);
      const madVal = quantileOfSorted(devs, 0.5, 'linear');
      const madNorm = normalQuantile(0.75);
      scores = xs.map((v) => (madVal > 0 ? (madNorm * Math.abs(v - med)) / madVal : 0));
      threshold = opts?.threshold ?? 3.5;
    } else {
      const sorted = [...xs].sort((a, b) => a - b);
      const q1 = quantileOfSorted(sorted, 0.25, 'linear');
      const q3 = quantileOfSorted(sorted, 0.75, 'linear');
      const iqrVal = q3 - q1;
      scores = xs.map((v) => {
        if (iqrVal <= 0) return 0;
        if (v < q1) return (q1 - v) / iqrVal;
        if (v > q3) return (v - q3) / iqrVal;
        return 0;
      });
      threshold = opts?.threshold ?? 1.5;
    }
  } else {
    const pts = isMulti
      ? validatePointSet('AnomalyDetection', data)
      : numberVector('AnomalyDetection', data).map((v) => [v]);
    const n = pts.length;
    const d = pts[0].length;
    if (method === 'knn') {
      const k = Math.min(n - 1, Math.max(1, opts?.k ?? 5));
      const euclid = distFn('euclidean');
      scores = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        const dists: number[] = [];
        for (let j = 0; j < n; j++) if (i !== j) dists.push(euclid(pts[i], pts[j]));
        dists.sort((a, b) => a - b);
        let s = 0;
        for (let m = 0; m < k; m++) s += dists[m];
        scores[i] = s / k;
      }
      const sortedScores = [...scores].sort((a, b) => a - b);
      const q3 = quantileOfSorted(sortedScores, 0.75, 'linear');
      const iqrS = q3 - quantileOfSorted(sortedScores, 0.25, 'linear');
      threshold = opts?.threshold ?? q3 + 1.5 * iqrS;
    } else {
      // Mahalanobis (or per-coordinate max z-score fallback if singular)
      const mean = new Array<number>(d).fill(0);
      for (const p of pts) for (let j = 0; j < d; j++) mean[j] += p[j];
      for (let j = 0; j < d; j++) mean[j] /= n;
      const cov: number[][] = Array.from({ length: d }, () => new Array<number>(d).fill(0));
      const denom = Math.max(1, n - 1);
      for (const p of pts) {
        for (let a = 0; a < d; a++) {
          for (let b = a; b < d; b++) cov[a][b] += (p[a] - mean[a]) * (p[b] - mean[b]);
        }
      }
      for (let a = 0; a < d; a++) {
        for (let b = a; b < d; b++) {
          cov[a][b] /= denom;
          cov[b][a] = cov[a][b];
        }
        cov[a][a] += 1e-12;
      }
      try {
        const { L } = cholesky(cov);
        const lArr = L.toArray();
        scores = pts.map((p) => {
          const diff = p.map((v, j) => v - mean[j]);
          // Solve L * z = diff
          const z = new Array<number>(d).fill(0);
          for (let i = 0; i < d; i++) {
            let s = diff[i];
            for (let j = 0; j < i; j++) s -= lArr[i][j] * z[j];
            z[i] = s / lArr[i][i];
          }
          let norm2 = 0;
          for (let i = 0; i < d; i++) norm2 += z[i] * z[i];
          return Math.sqrt(norm2);
        });
      } catch {
        scores = pts.map((p) => {
          let maxZ = 0;
          for (let j = 0; j < d; j++) {
            const sd = Math.sqrt(Math.max(1e-12, cov[j][j]));
            const z = Math.abs(p[j] - mean[j]) / sd;
            if (z > maxZ) maxZ = z;
          }
          return maxZ;
        });
      }
      threshold = opts?.threshold ?? Math.sqrt(d + 2 * Math.sqrt(2 * d) + 3);
    }
  }

  const anomalies = scores.map((s) => s > threshold);
  const indices: number[] = [];
  for (let i = 0; i < anomalies.length; i++) if (anomalies[i]) indices.push(i);
  return { anomalies, indices, scores, threshold };
}

/**
 * Wolfram Language `ComponentMeasurements`: connected-component labeling and morphological /
 * intensity measurements on a 2D binary or labeled matrix.
 *
 * @param grid - 2D numeric matrix (0 = background, > 0 = foreground or component labels)
 * @param opts - Optional `{ connectivity: 4 | 8, intensity, labeled }`
 * @returns Array of {@link ComponentMeasurementEntry} sorted by ascending label
 */
export function ComponentMeasurements(
  grid: readonly (readonly number[])[],
  opts?: ComponentMeasurementsOptions
): ComponentMeasurementEntry[] {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('ComponentMeasurements: options must be a plain object');
    }
    assertKeys('ComponentMeasurements', opts, COMP_KEYS);
  }
  const mat = validatePointSet('ComponentMeasurements', grid);
  const rows = mat.length;
  const cols = mat[0].length;
  const conn = opts?.connectivity ?? 8;
  if (conn !== 4 && conn !== 8) {
    throw new RangeError('ComponentMeasurements: connectivity must be 4 or 8');
  }
  const intensity = opts?.intensity
    ? validatePointSet('ComponentMeasurements', opts.intensity)
    : mat;
  if (intensity.length !== rows || intensity[0].length !== cols) {
    throw new RangeError('ComponentMeasurements: intensity matrix must match grid shape');
  }

  // Assign labels
  const labels: number[][] = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
  if (opts?.labeled) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        labels[r][c] = mat[r][c] > 0 ? Math.round(mat[r][c]) : 0;
      }
    }
  } else {
    const dirs4: readonly [number, number][] = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    const dirs8: readonly [number, number][] = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ];
    const dirs = conn === 4 ? dirs4 : dirs8;
    let nextLabel = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (mat[r][c] > 0 && labels[r][c] === 0) {
          nextLabel++;
          const queue: [number, number][] = [[r, c]];
          labels[r][c] = nextLabel;
          let head = 0;
          while (head < queue.length) {
            const [cr, cc] = queue[head++];
            for (const [dr, dc] of dirs) {
              const nr = cr + dr;
              const nc = cc + dc;
              if (
                nr >= 0 &&
                nr < rows &&
                nc >= 0 &&
                nc < cols &&
                mat[nr][nc] > 0 &&
                labels[nr][nc] === 0
              ) {
                labels[nr][nc] = nextLabel;
                queue.push([nr, nc]);
              }
            }
          }
        }
      }
    }
  }

  const pixelsByLabel = new Map<number, [number, number][]>();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const lbl = labels[r][c];
      if (lbl <= 0) continue;
      let list = pixelsByLabel.get(lbl);
      if (!list) {
        list = [];
        pixelsByLabel.set(lbl, list);
      }
      list.push([r, c]);
    }
  }

  const sortedLabels = Array.from(pixelsByLabel.keys()).sort((a, b) => a - b);
  return sortedLabels.map((label) => {
    const pixels = pixelsByLabel.get(label)!;
    const count = pixels.length;
    let sumR = 0;
    let sumC = 0;
    let minR = rows;
    let maxR = -1;
    let minC = cols;
    let maxC = -1;
    let sumI = 0;
    let minI = Number.POSITIVE_INFINITY;
    let maxI = Number.NEGATIVE_INFINITY;
    let perimeterEdges = 0;

    for (const [r, c] of pixels) {
      sumR += r;
      sumC += c;
      if (r < minR) minR = r;
      if (r > maxR) maxR = r;
      if (c < minC) minC = c;
      if (c > maxC) maxC = c;
      const iv = intensity[r][c];
      sumI += iv;
      if (iv < minI) minI = iv;
      if (iv > maxI) maxI = iv;
      // Count exposed 4-connected edges for perimeter
      if (r === 0 || labels[r - 1][c] !== label) perimeterEdges++;
      if (r === rows - 1 || labels[r + 1][c] !== label) perimeterEdges++;
      if (c === 0 || labels[r][c - 1] !== label) perimeterEdges++;
      if (c === cols - 1 || labels[r][c + 1] !== label) perimeterEdges++;
    }
    const meanR = sumR / count;
    const meanC = sumC / count;
    let muRR = 0;
    let muCC = 0;
    let muRC = 0;
    for (const [r, c] of pixels) {
      const dr = r - meanR;
      const dc = c - meanC;
      muRR += dr * dr;
      muCC += dc * dc;
      muRC += dr * dc;
    }
    muRR = muRR / count + 1 / 12;
    muCC = muCC / count + 1 / 12;
    muRC /= count;
    const common = Math.sqrt((muRR - muCC) ** 2 + 4 * muRC * muRC);
    const lam1 = 0.5 * (muRR + muCC + common);
    const lam2 = Math.max(0, 0.5 * (muRR + muCC - common));
    const orientation = 0.5 * Math.atan2(2 * muRC, muCC - muRR);
    const elongation = lam1 > 0 ? 1 - Math.sqrt(lam2 / lam1) : 0;
    const perimeter = perimeterEdges;
    const circularity =
      perimeter > 0 ? Math.min(1, (4 * Math.PI * count) / (perimeter * perimeter)) : 0;

    return {
      label,
      count,
      area: count,
      centroid: [meanR, meanC],
      boundingBox: [minR, minC, maxR, maxC],
      perimeter,
      equivalentDiskRadius: Math.sqrt(count / Math.PI),
      circularity,
      orientation,
      elongation,
      meanIntensity: sumI / count,
      minIntensity: minI,
      maxIntensity: maxI,
    };
  });
}

function kernelPdf(kernel: KdeKernelName, u: number): number {
  const au = Math.abs(u);
  switch (kernel) {
    case 'normal':
      return Math.exp(-0.5 * u * u) / Math.sqrt(2 * Math.PI);
    case 'box':
      return au <= 1 ? 0.5 : 0;
    case 'triangle':
      return au <= 1 ? 1 - au : 0;
    case 'epanechnikov':
      return au <= 1 ? 0.75 * (1 - u * u) : 0;
    case 'biweight':
      return au <= 1 ? (15 / 16) * (1 - u * u) ** 2 : 0;
    case 'triweight':
      return au <= 1 ? (35 / 32) * (1 - u * u) ** 3 : 0;
    case 'cosine':
      return au <= 1 ? (Math.PI / 4) * Math.cos(0.5 * Math.PI * u) : 0;
  }
}

function kernelCdf(kernel: KdeKernelName, u: number): number {
  if (kernel === 'normal') return normalCDF(u) as number;
  if (u <= -1) return 0;
  if (u >= 1) return 1;
  switch (kernel) {
    case 'box':
      return 0.5 * (u + 1);
    case 'triangle':
      return u <= 0 ? 0.5 * (u + 1) ** 2 : 1 - 0.5 * (1 - u) ** 2;
    case 'epanechnikov':
      return 0.5 + 0.75 * u - 0.25 * u * u * u;
    case 'biweight':
      return 0.5 + (15 / 16) * (u - (2 / 3) * u ** 3 + 0.2 * u ** 5);
    case 'triweight':
      return 0.5 + (35 / 32) * (u - u ** 3 + 0.6 * u ** 5 - (1 / 7) * u ** 7);
    case 'cosine':
      return 0.5 * (1 + Math.sin(0.5 * Math.PI * u));
  }
}

/**
 * MATLAB-compatible 1-D kernel density estimation `kde(data, opts?)` supporting
 * `'normal'`, `'box'`, `'triangle'`, `'epanechnikov'`, `'biweight'`, `'triweight'`,
 * and `'cosine'` kernels, Silverman/Scott/custom bandwidth, bounded/positive support
 * (reflection boundary correction), and observation weights.
 *
 * @param data - Non-empty finite sample vector
 * @param opts - Optional `{ kernel, bandwidth, support, weights, evaluationPoints, numPoints }`
 * @returns `{ x, density, bandwidth, evaluate, cdf }`
 */
export function kde(data: NumericSequence, opts?: KdeOptions): KdeResult {
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('kde: options must be a plain object');
    }
    assertKeys('kde', opts, KDE_KEYS);
  }
  const raw = numberVector('kde', data);
  const xs: number[] = [];
  const rawW = opts?.weights ? Array.from(opts.weights) : null;
  if (rawW && rawW.length !== raw.length) {
    throw new RangeError('kde: weights must have the same length as data');
  }
  const ws: number[] = [];
  for (let i = 0; i < raw.length; i++) {
    if (Number.isNaN(raw[i])) continue;
    if (!Number.isFinite(raw[i])) throw new RangeError('kde: data must contain finite values');
    const wi = rawW ? rawW[i] : 1;
    if (wi < 0 || !Number.isFinite(wi))
      throw new RangeError('kde: weights must be non-negative finite');
    xs.push(raw[i]);
    ws.push(wi);
  }
  const n = xs.length;
  if (n === 0) throw new RangeError('kde: data must contain at least one finite observation');
  let sumW = 0;
  for (const wi of ws) sumW += wi;
  if (!(sumW > 0)) throw new RangeError('kde: weights must sum to a positive value');
  const normW = ws.map((wi) => wi / sumW);

  const kernel: KdeKernelName = opts?.kernel ?? 'normal';
  const validKernels = new Set<KdeKernelName>([
    'normal',
    'box',
    'triangle',
    'epanechnikov',
    'biweight',
    'triweight',
    'cosine',
  ]);
  if (!validKernels.has(kernel)) {
    throw new TypeError(`kde: unknown kernel '${String(kernel)}'`);
  }

  // Parse support
  let loBound = Number.NEGATIVE_INFINITY;
  let hiBound = Number.POSITIVE_INFINITY;
  const support = opts?.support ?? 'unbounded';
  if (support === 'positive' || support === 'nonnegative') {
    loBound = 0;
  } else if (Array.isArray(support)) {
    if (
      support.length !== 2 ||
      typeof support[0] !== 'number' ||
      typeof support[1] !== 'number' ||
      support[0] >= support[1]
    ) {
      throw new RangeError('kde: bounded support must be [lo, hi] with lo < hi');
    }
    loBound = support[0];
    hiBound = support[1];
  } else if (support !== 'unbounded') {
    throw new TypeError("kde: support must be 'unbounded', 'positive', 'nonnegative', or [lo, hi]");
  }
  for (const v of xs) {
    if (v < loBound || v > hiBound) {
      throw new RangeError('kde: data contains observations outside the specified support');
    }
  }

  // Bandwidth calculation
  const sorted = [...xs].sort((a, b) => a - b);
  let mean = 0;
  for (let i = 0; i < n; i++) mean += normW[i] * xs[i];
  let varW = 0;
  for (let i = 0; i < n; i++) varW += normW[i] * (xs[i] - mean) ** 2;
  const sd = Math.sqrt(varW * (n > 1 ? n / (n - 1) : 1));
  const iqrVal =
    quantileOfSorted(sorted, 0.75, 'linear') - quantileOfSorted(sorted, 0.25, 'linear');
  const sigma = iqrVal > 0 ? Math.min(sd, iqrVal / 1.3489795003921634) : sd;
  const nEff = rawW ? 1 / normW.reduce((s, w) => s + w * w, 0) : n;

  let bandwidth: number;
  const bwSpec = opts?.bandwidth ?? 'silverman';
  if (typeof bwSpec === 'number') {
    if (!Number.isFinite(bwSpec) || bwSpec <= 0) {
      throw new RangeError('kde: bandwidth must be a positive finite number');
    }
    bandwidth = bwSpec;
  } else if (bwSpec === 'scott') {
    bandwidth = Math.max(1e-9, 1.059223841048812 * (sd || 1) * Math.pow(nEff, -0.2));
  } else if (bwSpec === 'silverman') {
    bandwidth = Math.max(1e-9, 0.9 * (sigma || sd || 1) * Math.pow(nEff, -0.2));
  } else {
    throw new TypeError("kde: bandwidth must be 'silverman', 'scott', or a positive number");
  }

  const evalPdfPoint = (t: number): number => {
    if (Number.isNaN(t)) return NaN;
    if (t < loBound || t > hiBound) return 0;
    let sum = 0;
    for (let i = 0; i < n; i++) {
      let contribution = kernelPdf(kernel, (t - xs[i]) / bandwidth);
      // Reflection boundary correction for bounded / half-bounded supports
      if (Number.isFinite(loBound)) {
        contribution += kernelPdf(kernel, (t - (2 * loBound - xs[i])) / bandwidth);
      }
      if (Number.isFinite(hiBound)) {
        contribution += kernelPdf(kernel, (t - (2 * hiBound - xs[i])) / bandwidth);
      }
      sum += normW[i] * contribution;
    }
    return sum / bandwidth;
  };

  const evalCdfPoint = (t: number): number => {
    if (Number.isNaN(t)) return NaN;
    if (t <= loBound) return 0;
    if (t >= hiBound) return 1;
    let sum = 0;
    for (let i = 0; i < n; i++) {
      let c = kernelCdf(kernel, (t - xs[i]) / bandwidth);
      if (Number.isFinite(loBound)) {
        c +=
          kernelCdf(kernel, (t - (2 * loBound - xs[i])) / bandwidth) -
          kernelCdf(kernel, (loBound - xs[i]) / bandwidth) -
          kernelCdf(kernel, (loBound - (2 * loBound - xs[i])) / bandwidth);
      }
      if (Number.isFinite(hiBound)) {
        c +=
          kernelCdf(kernel, (t - (2 * hiBound - xs[i])) / bandwidth) -
          (Number.isFinite(loBound)
            ? kernelCdf(kernel, (loBound - (2 * hiBound - xs[i])) / bandwidth)
            : 0);
      }
      sum += normW[i] * c;
    }
    return Math.max(0, Math.min(1, sum));
  };

  function evaluate(pt: number): number;
  function evaluate(pt: readonly number[]): number[];
  function evaluate(pt: number | readonly number[]): number | number[] {
    return typeof pt === 'number' ? evalPdfPoint(pt) : pt.map(evalPdfPoint);
  }

  function cdf(pt: number): number;
  function cdf(pt: readonly number[]): number[];
  function cdf(pt: number | readonly number[]): number | number[] {
    return typeof pt === 'number' ? evalCdfPoint(pt) : pt.map(evalCdfPoint);
  }

  let grid: number[];
  if (opts?.evaluationPoints !== undefined) {
    grid = Array.from(opts.evaluationPoints);
  } else {
    const numPoints = opts?.numPoints ?? 100;
    if (!Number.isInteger(numPoints) || numPoints < 2) {
      throw new RangeError('kde: numPoints must be an integer >= 2');
    }
    const pad = 3 * bandwidth;
    const lo = Math.max(loBound, sorted[0] - pad);
    const hi = Math.min(hiBound, sorted[n - 1] + pad);
    const step = (hi - lo) / (numPoints - 1);
    grid = Array.from({ length: numPoints }, (_, i) => (i === numPoints - 1 ? hi : lo + i * step));
  }

  const density = grid.map(evalPdfPoint);
  return { x: grid, density, bandwidth, evaluate, cdf };
}
