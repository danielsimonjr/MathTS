# spectralClustering

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/clustering-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/clustering-extra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
spectralClustering(input: number[][], k: number, opts?: { maxIter?: number; } | undefined): number[]
spectralClustering(input: VectorMatrix, k: number, opts?: { maxIter?: number; } | undefined): OutputMatrix
```

**See Also:** [`kmeans`](../g-k/kmeans.md)
<!-- END GENERATED -->

Spectral clustering of an adjacency matrix.

## Details

- `spectralClustering(input, k, opts?)` takes a square `n x n` adjacency matrix (or a vector-matrix wrapper) and returns the `n` cluster labels of the `k`-way spectral partition: eigenvectors of the graph Laplacian, row-normalized, then k-means on the embedding (`opts.maxIter` bounds that k-means).
- A non-square or non-matrix input throws `RangeError` with the offending shape.

## Examples

### Basic Examples

```ts
spectralClustering(
  [
    [0, 1, 1, 0],
    [1, 0, 0, 1],
    [1, 0, 0, 1],
    [0, 1, 1, 0],
  ],
  2
).flat(); // => [0, 1, 0, 0]
```

## See Also

[`kmeans`](../g-k/kmeans.md) clusters coordinates directly.
