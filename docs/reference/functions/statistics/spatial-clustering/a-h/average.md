# average

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-linkage.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-linkage.ts)

**Surfaces:** functions export

**Usage**

```ts
average(y: DistanceVector | readonly (readonly number[])[]): number[][]
```

**See Also:** [`centroidLinkage`](centroidLinkage.md) · [`complete`](complete.md) · [`correspond`](correspond.md) · [`fromMlabLinkage`](fromMlabLinkage.md) · [`isMonotonic`](../i-p/isMonotonic.md) · [`isValidIm`](../i-p/isValidIm.md) · [`isValidLinkage`](../i-p/isValidLinkage.md) · [`linkage`](../i-p/linkage.md)
<!-- END GENERATED -->

Average-linkage (UPGMA) hierarchy of an observation matrix or condensed distances.

## Details

- `average(y)` is [`linkage`](../i-p/linkage.md) with the `'average'` method: the distance between two clusters is the mean over all cross-cluster pairs (Lance-Williams update).
- `y` is either a condensed distance vector of length `n * (n - 1) / 2`, or an `n x d` observation matrix (Euclidean distances are then used).
- The result is an `(n - 1) x 4` linkage matrix: each row `[leftId, rightId, distance, size]`, with leaves `0..n-1` and cluster ids `n..2n-2`.

## Examples

### Basic Examples

```ts
average([1, 2, 3]); // => [[0, 1, 1, 2], [2, 3, 2.5, 3]]
```

## See Also

[`linkage`](../i-p/linkage.md) exposes every criterion with metric options, and [`complete`](../a-h/complete.md), [`single`](../r-y/single.md) and [`ward`](../r-y/ward.md) are the other named criteria.
