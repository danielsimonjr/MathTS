# vq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/vq-partition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/vq-partition.ts)

**Surfaces:** functions export

**Usage**

```ts
vq(obs: readonly number[] | readonly (readonly number[])[], codeBook: readonly number[] | readonly (readonly number[])[], checkFinite?: boolean): VqResult
```

**See Also:** [`fitgmdist`](../a-h/fitgmdist.md) · [`kmeans2`](../i-p/kmeans2.md) · [`kmedoids`](../i-p/kmedoids.md) · [`pyVq`](../i-p/pyVq.md) · [`whiten`](whiten.md)
<!-- END GENERATED -->

Assigns each observation to its nearest Euclidean centroid in a codebook.

## Details

- `vq(obs, codeBook, checkFinite?)` matches `scipy.cluster.vq.vq(obs, code_book, check_finite=True)`.
- `obs` may be an `n x d` matrix or a 1-D vector (read as one scalar per row) and `codeBook` a `k x d` matrix or a 1-D vector; the two must share rank and column count.
- The result is `{ code, dist }`: `code[i]` is the 0-based nearest-centroid index for observation `i` and `dist[i]` the Euclidean distance to it. Ties resolve to the smallest codebook index because the scan keeps the first strict minimum.
- `checkFinite` (default `true`) rejects `NaN` and `Infinity` entries.

## Examples

### Basic Examples

```ts
vq([[0.5], [4.5]], [[0], [5]]); // => { code: [0, 1], dist: [0.5, 0.5] }
vq(
  [
    [0.1, 0.1],
    [4, 5],
  ],
  [
    [0, 0],
    [5, 5],
  ]
);
// => { code: [0, 1], dist: [0.14142135623730953, 1] }
```

## See Also

[`kmeans2`](../i-p/kmeans2.md) iterates this assignment toward the best centroids.
