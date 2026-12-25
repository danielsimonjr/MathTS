# complete

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-linkage.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-linkage.ts)

**Surfaces:** functions export

**Usage**

```ts
complete(y: DistanceVector | readonly (readonly number[])[]): number[][]
```

**See Also:** [`average`](average.md) · [`centroidLinkage`](centroidLinkage.md) · [`correspond`](correspond.md) · [`fromMlabLinkage`](fromMlabLinkage.md) · [`isMonotonic`](../i-p/isMonotonic.md) · [`isValidIm`](../i-p/isValidIm.md) · [`isValidLinkage`](../i-p/isValidLinkage.md) · [`linkage`](../i-p/linkage.md)
<!-- END GENERATED -->

Complete-linkage (farthest-point) hierarchy of an observation matrix or condensed distances.

## Details

- `complete(y)` is [`linkage`](../i-p/linkage.md) with the `'complete'` method: the distance between two clusters is the maximum over all cross-cluster pairs (Lance-Williams update).
- `y` is either a condensed distance vector of length `n * (n - 1) / 2`, or an `n x d` observation matrix (Euclidean distances are then used).
- The result is an `(n - 1) x 4` linkage matrix `[leftId, rightId, distance, size]`, with leaves `0..n-1` and cluster ids `n..2n-2`.

## Examples

### Basic Examples

```ts
complete([1, 2, 3]); // => [[0, 1, 1, 2], [2, 3, 3, 3]]
```

## See Also

[`linkage`](../i-p/linkage.md) exposes every criterion with metric options, and [`single`](../r-y/single.md) is the closest-pair counterpart.
