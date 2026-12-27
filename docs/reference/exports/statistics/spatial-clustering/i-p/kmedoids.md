# kmedoids

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/vq-partition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/vq-partition.ts)

**Surfaces:** functions export

**Usage**

```ts
kmedoids(X: readonly (readonly number[])[], k: number, opts?: KMedoidsOptions): KMedoidsResult
```

**See Also:** [`fitgmdist`](../a-h/fitgmdist.md) · [`kmeans2`](kmeans2.md) · [`pyVq`](pyVq.md) · [`vq`](../r-y/vq.md) · [`whiten`](../r-y/whiten.md)
<!-- END GENERATED -->

Partitions observations around actual data points (medoids) with PAM.

## Details

- `kmedoids(X, k, opts?)` matches MATLAB `kmedoids`.
- `opts` carries `distance` (default `'sqeuclidean'`), `algorithm` (`'pam'` default, `'small'` fast alternating, or `'large'` CLARA-style subsampling), `replicates` (default `1`; the lowest-cost solution wins), `maxIter` (default `100`), `start` (`'plus'` default, `'sample'`, `'cluster'`, or explicit 0-based indices) and `seed`.
- The result is a `KMedoidsResult`: `labels` (0-based), `medoids` (coordinates), `medoidIndices` (0-based rows of `X`), `sumd` (within-cluster distance sums), `totalCost`, `distances` (`n x k`), `iterations` and `converged`.

## Examples

### Basic Examples

```ts
const r = kmedoids(
  [
    [0, 0],
    [0, 1],
    [5, 5],
    [6, 5],
  ],
  2,
  { seed: 1 }
);
r.labels; // => [0, 0, 1, 1]
r.medoidIndices; // => [1, 2]
```

## See Also

[`kmeans2`](kmeans2.md) uses computed centroids instead of data points.
