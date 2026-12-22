import {
  vertexStatistic,
  nativeMatrixRows,
  type NativeMatrixInput,
  laplacianMatrix,
} from '@danielsimonjr/mathts-geometry/internal';
/**
 * Clustering (Wave D / remaining). `kmeans` (Lloyd) + `spectralClustering`, the
 * latter reusing the `laplacianMatrix` connector and the corrected `eigs`. k-means
 * uses a deterministic maximin (Gonzalez) seeding so results are reproducible.
 */
import { arithmeticFactories } from '@danielsimonjr/mathts-arithmetic/internal';
import { correctEigs } from '@danielsimonjr/mathts-matrix/internal';
import {
  getLoadedWasmModule,
  kmeansAssignWasm,
  notSquareError,
  wasmPolicyAllows,
} from '@danielsimonjr/mathts-core/internal';

import { correlation, cosine, hamming } from '../spatial-clustering/distance-metrics.js';
import { kmeansPlusPlusSeeds } from '../spatial-clustering/vq-partition.js';
import {
  makeSpatialRng,
  shuffleInPlace,
  validateSpatialMatrix,
  type SpatialSeed,
} from '../spatial-clustering/validation.js';

const _eigs = (m: number[][]) =>
  correctEigs(
    m,
    undefined,
    arithmeticFactories.eigs as (m: unknown, opts?: unknown) => unknown
  ) as {
    values: Array<number | { re: number; im: number }>;
    eigenvectors: Array<{ value: number | { re: number; im: number }; vector: number[] }>;
  };

const dist2 = (a: readonly number[], b: readonly number[]): number =>
  a.reduce((s, v, i) => s + (v - b[i]) * (v - b[i]), 0);

/** Distance metric supported by {@link kmeans}. */
export type KMeansDistance = 'sqeuclidean' | 'cityblock' | 'cosine' | 'correlation' | 'hamming';

/** Initialization strategy or explicit initial centroid matrix for {@link kmeans}. */
export type KMeansInit = 'maximin' | 'k-means++' | 'random' | readonly (readonly number[])[];

/** Options for {@link kmeans}. */
export interface KMeansOptions {
  /** Maximum number of Lloyd iterations per replicate (default `100`). */
  maxIter?: number;
  /** Centroid seeding strategy (`'maximin'` default, `'k-means++'`, `'random'`, or initial `k × d` matrix). */
  init?: KMeansInit;
  /** Optional PRNG seed for deterministic `'k-means++'` / `'random'` initialization. */
  seed?: SpatialSeed;
  /** Number of independent restarts; the lowest-inertia run is returned (default `1`). */
  replicates?: number;
  /** Early-stopping threshold on inertia decrease between iterations (default `0`, stop on stable labels). */
  thresh?: number;
  /** Point-to-centroid distance measure (default `'sqeuclidean'`). */
  distance?: KMeansDistance;
}

/**
 * Result of `kmeans`: the cluster label of each row, the centroids, and the total
 * within-cluster sum of point-to-centroid distances (`inertia`).
 */
export interface KMeansResult {
  labels: number[];
  centroids: number[][];
  inertia: number;
  /** Number of Lloyd iterations actually run. */
  iterations: number;
  /** True if the assignment stabilized before `maxIter` (false = hit the cap). */
  converged: boolean;
}

/** Point-to-centroid dissimilarity for the chosen `kmeans` distance option. */
function kmeansPointDist(
  a: readonly number[],
  b: readonly number[],
  distance: KMeansDistance
): number {
  switch (distance) {
    case 'sqeuclidean':
      return dist2(a, b);
    case 'cityblock': {
      let s = 0;
      for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]);
      return s;
    }
    case 'cosine':
      return cosine(a, b);
    case 'correlation':
      return correlation(a, b, undefined, true);
    case 'hamming':
      return hamming(a, b);
  }
}

/** Computes componentwise median of a non-empty array of numeric rows. */
function componentMedian(members: readonly (readonly number[])[], d: number): number[] {
  const out = new Array<number>(d);
  const m = members.length;
  const mid = m >> 1;
  for (let j = 0; j < d; j++) {
    const col = new Array<number>(m);
    for (let i = 0; i < m; i++) col[i] = members[i][j];
    col.sort((a, b) => a - b);
    out[j] = m % 2 === 1 ? col[mid] : 0.5 * (col[mid - 1] + col[mid]);
  }
  return out;
}

/** Updates a cluster centroid from its assigned member rows according to `distance`. */
function updateCentroidForMetric(
  members: readonly (readonly number[])[],
  d: number,
  distance: KMeansDistance
): number[] {
  if (distance === 'cityblock' || distance === 'hamming') {
    return componentMedian(members, d);
  }
  const m = members.length;
  const out = new Array<number>(d).fill(0);
  if (distance === 'sqeuclidean') {
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < d; j++) out[j] += members[i][j];
    }
    for (let j = 0; j < d; j++) out[j] /= m;
    return out;
  }
  // 'cosine' and 'correlation': average normalized (and centered for correlation) rows
  for (let i = 0; i < m; i++) {
    const row = members[i];
    let mu = 0;
    if (distance === 'correlation') {
      for (let j = 0; j < d; j++) mu += row[j];
      mu /= d;
    }
    let normSq = 0;
    for (let j = 0; j < d; j++) {
      const v = row[j] - mu;
      normSq += v * v;
    }
    const norm = Math.sqrt(normSq);
    if (norm > 0) {
      for (let j = 0; j < d; j++) out[j] += (row[j] - mu) / norm;
    }
  }
  let outNormSq = 0;
  for (let j = 0; j < d; j++) outNormSq += out[j] * out[j];
  const outNorm = Math.sqrt(outNormSq);
  if (outNorm > 0) {
    for (let j = 0; j < d; j++) out[j] /= outNorm;
  }
  return out;
}

/** Deterministic maximin (Gonzalez) seeding: nearest to mean, then farthest-from-chosen. */
function maximinSeeds(
  data: readonly (readonly number[])[],
  k: number,
  d: number,
  distance: KMeansDistance
): number[][] {
  const n = data.length;
  const mean = new Array<number>(d).fill(0);
  for (const p of data) for (let j = 0; j < d; j++) mean[j] += p[j] / n;
  let first = 0;
  for (let i = 1; i < n; i++) if (dist2(data[i], mean) < dist2(data[first], mean)) first = i;
  const centroids: number[][] = [data[first].slice()];
  while (centroids.length < k) {
    let best = -1;
    let bestD = -1;
    for (let i = 0; i < n; i++) {
      let dmin = Infinity;
      for (let c = 0; c < centroids.length; c++) {
        const dd = kmeansPointDist(data[i], centroids[c], distance);
        if (dd < dmin) dmin = dd;
      }
      if (dmin > bestD) {
        bestD = dmin;
        best = i;
      }
    }
    centroids.push(data[best >= 0 ? best : 0].slice());
  }
  return centroids;
}

/**
 * k-means clustering (Lloyd's algorithm) of row-vectors `data` into `k` clusters.
 * Defaults to deterministic maximin seeding (farthest-point) with squared Euclidean distance,
 * and optionally supports `'k-means++'`, `'random'`, or explicit initial centroids, seeded PRNG,
 * multi-start `replicates`, inertia-drop threshold `thresh`, and alternative `distance` metrics.
 *
 * @param dataInput - Row-vectors (`n × d`) as plain 2-D array or matrix
 * @param k - Number of clusters (`1 <= k <= n`)
 * @param opts - Optional {@link KMeansOptions}
 * @returns A {@link KMeansResult} with `labels`, `centroids`, `inertia`, `iterations`, and `converged`
 */
export function kmeans(
  dataInput: NativeMatrixInput<readonly number[][]>,
  k: number,
  opts: KMeansOptions = {}
): KMeansResult {
  const data: readonly number[][] = nativeMatrixRows(dataInput);
  const {
    maxIter = 100,
    init = 'maximin',
    seed,
    replicates = 1,
    thresh = 0,
    distance = 'sqeuclidean',
  } = opts;
  const n = data.length;
  if (n === 0) throw new Error('kmeans: data is empty');
  if (!Number.isInteger(k) || k < 1) throw new Error('kmeans: k must be a positive integer');
  const d = data[0].length;
  if (k > n) throw new Error('kmeans: k exceeds number of points');
  if (!Number.isInteger(maxIter) || maxIter < 1) {
    throw new RangeError('kmeans: maxIter must be a positive integer');
  }
  if (!Number.isInteger(replicates) || replicates < 1) {
    throw new RangeError('kmeans: replicates must be a positive integer');
  }
  if (typeof thresh !== 'number' || !Number.isFinite(thresh) || thresh < 0) {
    throw new RangeError('kmeans: thresh must be a finite non-negative number');
  }
  const validDistances: readonly KMeansDistance[] = [
    'sqeuclidean',
    'cityblock',
    'cosine',
    'correlation',
    'hamming',
  ];
  if (!validDistances.includes(distance)) {
    throw new RangeError(`kmeans: unknown distance metric '${String(distance)}'`);
  }

  let explicitInit: number[][] | null = null;
  if (Array.isArray(init)) {
    explicitInit = validateSpatialMatrix(init, 'kmeans', 'init');
    if (explicitInit.length !== k || explicitInit[0].length !== d) {
      throw new RangeError(`kmeans: explicit init matrix must have shape ${k}x${d}`);
    }
  } else if (init !== 'maximin' && init !== 'k-means++' && init !== 'random') {
    throw new RangeError(`kmeans: unknown init strategy '${String(init)}'`);
  }

  const rng = makeSpatialRng(seed);
  const numRuns = explicitInit !== null || init === 'maximin' ? 1 : replicates;

  // Flatten points once when the WASM squared-Euclidean k-means assignment path is eligible.
  let xFlat: Float64Array | null = null;
  let cFlat: Float64Array | null = null;
  if (
    distance === 'sqeuclidean' &&
    d > 0 &&
    wasmPolicyAllows('kmeans_assign_ptr', n * k * d) &&
    getLoadedWasmModule() !== null
  ) {
    xFlat = new Float64Array(n * d);
    for (let i = 0; i < n; i++) {
      const row = data[i];
      const off = i * d;
      for (let j = 0; j < d; j++) xFlat[off + j] = row[j];
    }
    cFlat = new Float64Array(k * d);
  }

  const runOnce = (): KMeansResult => {
    let centroids: number[][];
    if (explicitInit !== null) {
      centroids = explicitInit.map((r) => r.slice());
    } else if (init === 'maximin') {
      centroids = maximinSeeds(data, k, d, distance);
    } else if (init === 'k-means++') {
      centroids = kmeansPlusPlusSeeds(data, k, rng, (a, b) => kmeansPointDist(a, b, distance));
    } else {
      const perm = Array.from({ length: n }, (_, i) => i);
      shuffleInPlace(perm, rng);
      centroids = perm.slice(0, k).map((idx) => data[idx].slice());
    }

    const labels = new Array<number>(n).fill(0);
    let iterations = 0;
    let converged = false;
    let prevInertia = Infinity;

    for (let iter = 0; iter < maxIter; iter++) {
      iterations = iter + 1;
      let changed = false;
      let currentInertia = 0;
      let wasmAssigned: { labels: Int32Array; inertia: number } | null = null;
      if (xFlat !== null && cFlat !== null) {
        for (let c = 0; c < k; c++) {
          const crow = centroids[c];
          const off = c * d;
          for (let j = 0; j < d; j++) cFlat[off + j] = crow[j];
        }
        wasmAssigned = kmeansAssignWasm(xFlat, cFlat, n, k, d);
      }
      if (wasmAssigned !== null) {
        const nextLabels = wasmAssigned.labels;
        currentInertia = wasmAssigned.inertia;
        for (let i = 0; i < n; i++) {
          if (labels[i] !== nextLabels[i]) {
            labels[i] = nextLabels[i];
            changed = true;
          }
        }
      } else {
        for (let i = 0; i < n; i++) {
          let best = 0;
          let bestD = Infinity;
          for (let c = 0; c < k; c++) {
            const dd = kmeansPointDist(data[i], centroids[c], distance);
            if (dd < bestD) {
              bestD = dd;
              best = c;
            }
          }
          currentInertia += bestD;
          if (labels[i] !== best) {
            labels[i] = best;
            changed = true;
          }
        }
      }
      for (let c = 0; c < k; c++) {
        const members = data.filter((_, i) => labels[i] === c);
        if (members.length === 0) continue;
        centroids[c] = updateCentroidForMetric(members, d, distance);
      }
      if (!changed || (thresh > 0 && iter > 0 && prevInertia - currentInertia <= thresh)) {
        converged = true;
        break;
      }
      prevInertia = currentInertia;
    }

    const inertia = data.reduce(
      (s, p, i) => s + kmeansPointDist(p, centroids[labels[i]], distance),
      0
    );
    return { labels, centroids, inertia, iterations, converged };
  };

  let bestResult: KMeansResult | null = null;
  for (let rep = 0; rep < numRuns; rep++) {
    const candidate = runOnce();
    if (bestResult === null || candidate.inertia < bestResult.inertia) {
      bestResult = candidate;
    }
  }
  if (bestResult === null) {
    throw new RangeError('kmeans: failed to run clustering');
  }
  return bestResult;
}

/**
 * Spectral clustering of a weighted graph given by its adjacency matrix into `k`
 * clusters. Embeds nodes via the `k` smallest eigenvectors of the symmetric
 * normalized Laplacian (reusing `laplacianMatrix` + `eigs`), then k-means on the
 * embedding. Returns a label per node.
 */
export const spectralClustering = /* @__PURE__ */ vertexStatistic(
  'spectralClustering',
  ['any, number', 'any, number, any'],
  spectralClusteringValue
);

function spectralClusteringValue(
  adjacency: readonly number[][],
  k: number,
  opts: { maxIter?: number } = {}
): number[] {
  // `adjacency` is a square n×n affinity/adjacency matrix (NOT a point cloud). A
  // non-square input otherwise reaches the eigensolver and loops forever, so fail fast.
  const n0 = adjacency.length;
  if (n0 === 0 || adjacency.some((row) => row.length !== n0)) {
    throw notSquareError(
      `spectralClustering: adjacency must be a square n×n matrix (got ${n0}×${adjacency[0]?.length ?? 0})`
    );
  }
  const L = laplacianMatrix(adjacency, { normalized: true });
  const { eigenvectors } = _eigs(L); // ascending by eigenvalue
  const n = adjacency.length;
  // embedding: rows are nodes, columns are the k smallest eigenvectors
  const embed: number[][] = Array.from({ length: n }, (_, i) =>
    eigenvectors.slice(0, k).map((e) => e.vector[i])
  );
  return kmeans(embed, k, opts).labels;
}
