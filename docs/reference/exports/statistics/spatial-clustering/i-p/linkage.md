# linkage

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-linkage.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-linkage.ts)

**Surfaces:** functions export

**Usage**

```ts
linkage(y: DistanceVector | readonly (readonly number[])[], method?: LinkageMethod, metric?: DistanceMetric, opts?: LinkageOptions): number[][]
```

**See Also:** [`average`](../a-h/average.md) · [`centroidLinkage`](../a-h/centroidLinkage.md) · [`complete`](../a-h/complete.md) · [`correspond`](../a-h/correspond.md) · [`fromMlabLinkage`](../a-h/fromMlabLinkage.md) · [`isMonotonic`](isMonotonic.md) · [`isValidIm`](isValidIm.md) · [`isValidLinkage`](isValidLinkage.md)
<!-- END GENERATED -->

Agglomerative hierarchy of an observation matrix or condensed distances, with all seven criteria.

## Details

- `linkage(y, method?, metric?, opts?)` matches `scipy.cluster.hierarchy.linkage(y, method='single', metric='euclidean', **kwargs)` and MATLAB `linkage`.
- `method` is one of `'single'`, `'complete'`, `'average'`, `'weighted'`, `'centroid'`, `'median'`, `'ward'` (default `'single'`); each criterion updates distances with its Lance-Williams formula over the condensed working matrix.
- `y` is either a condensed distance vector of length `n * (n - 1) / 2`, or an `n x d` observation matrix whose pairwise distances are taken first with `metric` (default `'euclidean'`). Centroid, median and ward require the Euclidean metric on observation matrices.
- `opts` extends the pairwise distance options with `optimalOrdering`; when `true`, the output runs through [`optimalLeafOrdering`](../i-p/optimalLeafOrdering.md) before being returned.
- The `O(n^2)` implementation scans a nearest-neighbor cache, so ties resolve deterministically by the smaller cluster ids.
- The result is an `(n - 1) x 4` linkage matrix `[leftId, rightId, distance, size]`, with leaves `0..n-1` and merged-cluster ids `n..2n-2`.

## Examples

### Basic Examples

```ts
linkage([1, 2, 3], 'single'); // => [[0, 1, 1, 2], [2, 3, 2, 3]]
linkage(
  [
    [0, 0],
    [3, 4],
    [5, 12],
  ],
  'average'
); // => [[0, 1, 5, 2], [2, 3, 10.623105625617661, 3]]
```

## See Also

The named criteria [`single`](../r-y/single.md), [`complete`](../a-h/complete.md), [`average`](../a-h/average.md), [`weighted`](../r-y/weighted.md), [`centroidLinkage`](../a-h/centroidLinkage.md), [`medianLinkage`](../i-p/medianLinkage.md) and [`ward`](../r-y/ward.md) wrap this function, and [`cutTree`](../a-h/cutTree.md) reads flat clusters out of the result.
