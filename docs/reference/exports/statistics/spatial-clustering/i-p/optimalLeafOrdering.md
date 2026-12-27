# optimalLeafOrdering

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-linkage.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-linkage.ts)

**Surfaces:** functions export

**Usage**

```ts
optimalLeafOrdering(Z: readonly (readonly number[])[], y: DistanceVector | readonly (readonly number[])[], metric?: DistanceMetric, opts?: PairwiseDistanceOptions): number[][]
```

**See Also:** [`average`](../a-h/average.md) · [`centroidLinkage`](../a-h/centroidLinkage.md) · [`complete`](../a-h/complete.md) · [`correspond`](../a-h/correspond.md) · [`fromMlabLinkage`](../a-h/fromMlabLinkage.md) · [`isMonotonic`](isMonotonic.md) · [`isValidIm`](isValidIm.md) · [`isValidLinkage`](isValidLinkage.md)
<!-- END GENERATED -->

Reorders linkage children to minimize adjacent-leaf distances (Bar-Joseph et al. 2001).

## Details

- `optimalLeafOrdering(Z, y, metric?, opts?)` matches `scipy.cluster.hierarchy.optimal_leaf_ordering(Z, y, metric='euclidean')`.
- `Z` must be a valid linkage matrix and `y` the condensed distance vector (or an `n x d` observation matrix, measured with `metric` and `opts` as in [`pdist`](../i-p/pdist.md)); the two must describe the same number of observations.
- The dynamic program flips left/right children inside each merge so that the sum of pairwise distances between adjacent leaves in the leaf order is minimal; merge ids and heights are unchanged.
- `linkage(..., { optimalOrdering: true })` applies this step directly.

## Examples

### Basic Examples

```ts
const Z = single([
  [0, 0],
  [0, 5],
  [4, 0],
]);
optimalLeafOrdering(Z, [
  [0, 0],
  [0, 5],
  [4, 0],
]); // => [[0, 2, 4, 2], [1, 3, 5, 3]]
```

## See Also

[`linkage`](../i-p/linkage.md) accepts this step as its `optimalOrdering` option, and [`leavesList`](../i-p/leavesList.md) reads the reordered leaves.
