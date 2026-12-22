export { rankNearest };
import { rankNearest } from '@danielsimonjr/mathts-geometry/internal';
import { vertexStatistic } from '../graph/vertex-results.js';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { isSparseMatrix as isNativeSparse } from '@danielsimonjr/mathts-matrix';
import { factoryIsSparseMatrix as isBoxedSparse } from '@danielsimonjr/mathts-core/factory-substrate';
import {
  denseOfSize,
  sparseOfSize,
  collectionSize,
  vectorMatrixEntries,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import { matrixVector, vectorResult, type OutputMatrix } from '../shared/vector-transform.js';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../matrix-functions/acceleration/native-matrix-rows.js';
import {
  WASM_PAIRWISE_MIN_DIM,
  getLoadedWasmModule,
  pairwiseSqDistSelfWasm,
  pairwiseSqDistWasm,
  wasmPolicyAllows,
} from '@danielsimonjr/mathts-core/internal';
/**
 * Density-based clustering (DBSCAN) + k-nearest-neighbour classifier/regressor
 * (Phase 3 Task 4 — ML primitives).
 *
 * All three functions share brute-force Euclidean-distance neighbour search.
 * The library's exported `kdTree` (`typed/geometry.ts`) has no radius-query
 * method, so DBSCAN's ε-neighborhoods are computed O(n²) brute-force here —
 * correct, just not the asymptotically fastest option. A kd-tree range-search
 * (and a kd-tree-backed k-NN search) is future work if this becomes a hot path.
 */

function euclidean(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

function flattenRows(rows: number[][], d: number): Float64Array {
  const flat = new Float64Array(rows.length * d);
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const off = i * d;
    for (let j = 0; j < d; j++) flat[off + j] = row[j];
  }
  return flat;
}

/** Indices of all points within `eps` of `points[i]` (brute-force, includes `i` itself). */
function regionQuery(
  points: number[][],
  i: number,
  eps: number,
  sqDists: Float64Array | null,
  epsSq: number
): number[] {
  const neighbors: number[] = [];
  if (sqDists !== null) {
    const n = points.length;
    const base = i * n;
    for (let j = 0; j < n; j++) {
      if (sqDists[base + j] <= epsSq) neighbors.push(j);
    }
    return neighbors;
  }
  for (let j = 0; j < points.length; j++) {
    if (euclidean(points[i], points[j]) <= eps) neighbors.push(j);
  }
  return neighbors;
}

/**
 * DBSCAN density-based clustering. A point is a **core point** if its
 * ε-neighborhood (including itself) has at least `minPts` members; clusters
 * are grown by expanding outward from core points through their neighbors
 * (density-reachability). Points reached only from a core point's
 * neighborhood but that are not themselves core are labeled as border points
 * of that cluster; points never reached are **noise** (`-1`).
 *
 * @param pointsInput - Row-vectors (n × d)
 * @param eps - Neighborhood radius (Euclidean)
 * @param minPts - Minimum neighborhood size (including the point itself) for a core point
 * @returns 0-based cluster label per point; `-1` marks noise
 *
 * @example
 * dbscan([[0, 0], [0.1, 0.1], [10, 10], [50, 50]], 1.0, 2)
 * // => [0, 0, -1, -1]  (one 2-point cluster, two noise points)
 */
export const dbscan = /* @__PURE__ */ vertexStatistic(
  'dbscan',
  ['any, number, number'],
  dbscanValue
);

function dbscanValue(points: number[][], eps: number, minPts: number): number[] {
  const n = points.length;
  const labels = new Array<number>(n).fill(-2); // -2 = unvisited, -1 = noise, >= 0 = cluster id
  let clusterId = -1;
  const d = n > 0 ? points[0].length : 0;
  let sqDists: Float64Array | null = null;
  if (
    n > 0 &&
    d >= WASM_PAIRWISE_MIN_DIM &&
    eps >= 0 &&
    wasmPolicyAllows('pairwise_sq_dist_ptr', n * n * d) &&
    getLoadedWasmModule() !== null
  ) {
    sqDists = pairwiseSqDistSelfWasm(flattenRows(points, d), n, d);
  }
  const epsSq = eps * eps;

  for (let i = 0; i < n; i++) {
    if (labels[i] !== -2) continue; // already visited

    const neighbors = regionQuery(points, i, eps, sqDists, epsSq);
    if (neighbors.length < minPts) {
      labels[i] = -1; // provisional noise; may be claimed as a border point later
      continue;
    }

    clusterId++;
    labels[i] = clusterId;

    const seeds = neighbors.filter((j) => j !== i);
    for (let s = 0; s < seeds.length; s++) {
      const j = seeds[s];
      if (labels[j] === -1) {
        labels[j] = clusterId; // was noise -> now a border point of this cluster
      }
      if (labels[j] !== -2) continue; // already assigned to some cluster
      labels[j] = clusterId;

      const jNeighbors = regionQuery(points, j, eps, sqDists, epsSq);
      if (jNeighbors.length >= minPts) {
        for (const k of jNeighbors) {
          if (labels[k] === -2 || labels[k] === -1) seeds.push(k);
        }
      }
    }
  }

  return labels;
}

/** Indices of the `k` nearest rows in `train` to `q`, sorted nearest-first. */
function kNearestIndices(train: number[][], q: number[], k: number): number[] {
  return rankNearest(train, q, k, euclidean);
}

/** Batch k-nearest indices for every row in `query` using SIMD WASM when eligible. */
function batchKNearestIndices(train: number[][], query: number[][], k: number): number[][] {
  const n = train.length;
  const m = query.length;
  const d = n > 0 ? train[0].length : 0;
  if (
    n > 0 &&
    m > 0 &&
    d >= WASM_PAIRWISE_MIN_DIM &&
    wasmPolicyAllows('pairwise_sq_dist_ptr', m * n * d) &&
    getLoadedWasmModule() !== null
  ) {
    const sqDists = pairwiseSqDistWasm(flattenRows(query, d), flattenRows(train, d), m, n, d);
    if (sqDists !== null) {
      const count = Math.min(k, n);
      const out = new Array<number[]>(m);
      for (let qi = 0; qi < m; qi++) {
        const base = qi * n;
        const idx = Array.from({ length: n }, (_, j) => j);
        idx.sort((a, b) => sqDists[base + a] - sqDists[base + b] || a - b);
        out[qi] = idx.slice(0, count);
      }
      return out;
    }
  }
  return query.map((q) => kNearestIndices(train, q, k));
}

function nearestPredictor<T extends string | number>(
  name: string,
  predict: (train: number[][], labels: T[], query: number[][], k: number) => T[]
) {
  const run = (
    train: NativeMatrixInput<number[][]>,
    labels: T[] | VectorMatrix,
    query: NativeMatrixInput<number[][]>,
    k: number
  ) => {
    const flatLabels = matrixVector(labels) ? (vectorMatrixEntries(name, labels) as T[]) : labels;
    const result = predict(nativeMatrixRows(train), flatLabels, nativeMatrixRows(query), k);
    const container = [labels, query, train].find(matrixVector);
    if (!container) return result;
    if (result.every((label): label is T & number => typeof label === 'number'))
      return vectorResult(container, result);
    // Matrix-package classes store doubles; categorical predictions use the corresponding boxed storage.
    const shape = collectionSize(container);
    if (shape.length === 1) return denseOfSize(result, [result.length]);
    const row = shape[0] === 1;
    const data = row ? [result] : result.map((label) => [label]);
    const dims = row ? [1, result.length] : [result.length, 1];
    return isNativeSparse(container) || isBoxedSparse(container)
      ? sparseOfSize(data, dims)
      : denseOfSize(data, dims);
  };
  return mathTyped(name, { 'any, any, any, number': run }) as typeof predict &
    ((
      train: NativeMatrixInput<number[][]>,
      labels: VectorMatrix,
      query: NativeMatrixInput<number[][]>,
      k: number
    ) => OutputMatrix) &
    ((
      train: VectorMatrix,
      labels: T[],
      query: NativeMatrixInput<number[][]>,
      k: number
    ) => OutputMatrix) &
    ((
      train: NativeMatrixInput<number[][]>,
      labels: T[],
      query: VectorMatrix,
      k: number
    ) => OutputMatrix) &
    typeof run;
}

/**
 * k-nearest-neighbour classifier: majority vote of the `k` closest training
 * points (Euclidean distance). Ties are broken by the label of the single
 * nearest point among the tied labels.
 *
 * @param trainInput - Training row-vectors (n × d)
 * @param labels - Training labels (length n)
 * @param queryInput - Query row-vectors (m × d)
 * @param k - Number of neighbors
 * @returns Predicted label per query row
 */
export const knnClassify = /* @__PURE__ */ nearestPredictor('knnClassify', knnClassifyValue);

function knnClassifyValue(
  train: number[][],
  labels: (number | string)[],
  query: number[][],
  k: number
): (number | string)[] {
  const neighborLists = batchKNearestIndices(train, query, k);
  return neighborLists.map((idx) => {
    const counts = new Map<number | string, number>();
    for (const i of idx) {
      const lbl = labels[i];
      counts.set(lbl, (counts.get(lbl) ?? 0) + 1);
    }
    let bestLabel = labels[idx[0]];
    let bestCount = -1;
    for (const [lbl, count] of counts) {
      if (count > bestCount) {
        bestCount = count;
        bestLabel = lbl;
      }
    }
    // Break ties by nearest-point label: if the nearest point's label is among
    // those tied for the top vote count, prefer it.
    const nearestLabel = labels[idx[0]];
    if (counts.get(nearestLabel) === bestCount) {
      bestLabel = nearestLabel;
    }
    return bestLabel;
  });
}

/**
 * k-nearest-neighbour regressor: mean of the `k` closest training targets
 * (Euclidean distance).
 *
 * @param trainInput - Training row-vectors (n × d)
 * @param targets - Training targets (length n)
 * @param queryInput - Query row-vectors (m × d)
 * @param k - Number of neighbors
 * @returns Predicted (mean) target per query row
 */
export const knnRegress = /* @__PURE__ */ nearestPredictor('knnRegress', knnRegressValue);

function knnRegressValue(
  train: number[][],
  targets: number[],
  query: number[][],
  k: number
): number[] {
  const neighborLists = batchKNearestIndices(train, query, k);
  return neighborLists.map((idx) => {
    const sum = idx.reduce((acc, i) => acc + targets[i], 0);
    return sum / idx.length;
  });
}
