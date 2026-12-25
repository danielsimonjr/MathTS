# kmeans2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/vq-partition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/vq-partition.ts)

**Surfaces:** functions export

**Usage**

```ts
kmeans2(data: readonly (readonly number[])[], kOrCentroids: number | readonly (readonly number[])[], opts?: KMeans2Options): KMeans2Result
```

**See Also:** [`fitgmdist`](../a-h/fitgmdist.md) · [`kmedoids`](kmedoids.md) · [`pyVq`](pyVq.md) · [`vq`](../r-y/vq.md) · [`whiten`](../r-y/whiten.md)
<!-- END GENERATED -->

k-means with SciPy `kmeans2` initialization and empty-cluster policies.

## Details

- `kmeans2(data, kOrCentroids, opts?)` matches `scipy.cluster.vq.kmeans2`.
- The second argument is the cluster count `k`, or an explicit initial `k x d` centroid matrix; with `k`, the `opts.minit` initialization is `'random'` (draws from `N(mean, cov)` of the data), `'points'` (k distinct data points), `'++'` (k-means++) or `'matrix'` (which then requires the matrix form).
- Each of the `opts.iter` rounds (default `10`) reassigns points with Euclidean [`vq`](../r-y/vq.md) and recomputes centroids as cluster means; `opts.thresh` exists for SciPy-signature compatibility only.
- An empty cluster keeps its previous centroid under `missing: 'warn'` (default) and `'ignore'`, and throws `RangeError` under `'raise'`.
- The result is `{ centroids, labels }` with the final `k x d` centroids and 0-based labels.

## Examples

### Basic Examples

```ts
const X = [
  [0, 0],
  [0, 1],
  [5, 5],
  [6, 5],
];
kmeans2(X, 2, { minit: 'points', seed: 1 });
// => { centroids: [[0, 0.5], [5.5, 5]], labels: [0, 0, 1, 1] }
kmeans2(X, [
  [0, 0],
  [5, 5],
]);
// => { centroids: [[0, 0.5], [5.5, 5]], labels: [0, 0, 1, 1] }
```

## See Also

[`vq`](../r-y/vq.md) classifies against fixed centroids, and [`kmedoids`](../i-p/kmedoids.md) pins centers to data points.
