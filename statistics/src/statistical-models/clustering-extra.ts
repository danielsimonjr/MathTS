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

/**
 * Result of `kmeans`: the cluster label of each row, the centroids, and the total
 * within-cluster sum of squares (`inertia`).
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

/**
 * k-means clustering (Lloyd's algorithm) of row-vectors `data` into `k` clusters.
 * Deterministic maximin seeding (farthest-point), so repeated runs agree. Returns
 * cluster `labels`, `centroids`, and the total within-cluster sum of squares (`inertia`).
 */
export function kmeans(
  dataInput: NativeMatrixInput<readonly number[][]>,
  k: number,
  opts: { maxIter?: number } = {}
): KMeansResult {
  const data: readonly number[][] = nativeMatrixRows(dataInput);
  const { maxIter = 100 } = opts;
  const n = data.length;
  if (n === 0) throw new Error('kmeans: data is empty');
  if (!Number.isInteger(k) || k < 1) throw new Error('kmeans: k must be a positive integer');
  const d = data[0].length;
  if (k > n) throw new Error('kmeans: k exceeds number of points');
  // maximin seeding: first centroid = point nearest the mean, then farthest-from-chosen
  const mean = new Array<number>(d).fill(0);
  for (const p of data) for (let j = 0; j < d; j++) mean[j] += p[j] / n;
  let first = 0;
  for (let i = 1; i < n; i++) if (dist2(data[i], mean) < dist2(data[first], mean)) first = i;
  const centroids: number[][] = [data[first].slice()];
  while (centroids.length < k) {
    let best = -1;
    let bestD = -1;
    for (let i = 0; i < n; i++) {
      const dmin = Math.min(...centroids.map((c) => dist2(data[i], c)));
      if (dmin > bestD) {
        bestD = dmin;
        best = i;
      }
    }
    centroids.push(data[best].slice());
  }
  const labels = new Array<number>(n).fill(0);
  let iterations = 0;
  let converged = false;
  // Flatten points once when the WASM k-means assignment path is eligible.
  let xFlat: Float64Array | null = null;
  let cFlat: Float64Array | null = null;
  if (d > 0 && wasmPolicyAllows('kmeans_assign_ptr', n * k * d) && getLoadedWasmModule() !== null) {
    xFlat = new Float64Array(n * d);
    for (let i = 0; i < n; i++) {
      const row = data[i];
      const off = i * d;
      for (let j = 0; j < d; j++) xFlat[off + j] = row[j];
    }
    cFlat = new Float64Array(k * d);
  }
  for (let iter = 0; iter < maxIter; iter++) {
    iterations = iter + 1;
    let changed = false;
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
          const dd = dist2(data[i], centroids[c]);
          if (dd < bestD) {
            bestD = dd;
            best = c;
          }
        }
        if (labels[i] !== best) {
          labels[i] = best;
          changed = true;
        }
      }
    }
    for (let c = 0; c < k; c++) {
      const members = data.filter((_, i) => labels[i] === c);
      if (members.length === 0) continue;
      for (let j = 0; j < d; j++)
        centroids[c][j] = members.reduce((s, p) => s + p[j], 0) / members.length;
    }
    if (!changed) {
      converged = true;
      break;
    }
  }
  const inertia = data.reduce((s, p, i) => s + dist2(p, centroids[labels[i]]), 0);
  return { labels, centroids, inertia, iterations, converged };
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
