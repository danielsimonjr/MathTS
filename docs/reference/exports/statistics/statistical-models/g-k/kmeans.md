# kmeans

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/clustering-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/clustering-extra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
kmeans(dataInput: NativeMatrixInput<readonly number[][]>, k: number, opts?: KMeansOptions): KMeansResult
```

**See Also:** [`spectralClustering`](../s/spectralClustering.md)
<!-- END GENERATED -->

k-means clustering of an observation matrix.

## Details

- `kmeans(data, k, opts?)` partitions the rows of `data` into `k` clusters by iterative assignment-recompute steps and returns `{ labels, centroids, inertia, iterations, converged }`: the per-row cluster label, the final centroids, the total within-cluster sum of point-to-centroid distances, the iteration count, and whether the labels stabilized before `maxIter`.
- `opts` follows `KMeansOptions`: the initialization (`start`, default with a deterministic `seed`), `replicates` (the lowest-inertia restart wins), `maxIter` and the early-stop threshold on the inertia decrease.

## Examples

### Basic Examples

```ts
const r = kmeans(
  [
    [0, 0],
    [0, 1],
    [5, 5],
    [6, 5],
  ],
  2,
  { seed: 1 }
);
[r.labels, r.converged]; // => [[1, 1, 0, 0], true]
```

## See Also

[`kmeans2`](../../spatial-clustering/i-p/kmeans2.md) is the SciPy-shaped variant, and [`spectralClustering`](../s/spectralClustering.md) partitions an adjacency graph.
