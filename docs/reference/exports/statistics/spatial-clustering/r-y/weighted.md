# weighted

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-linkage.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-linkage.ts)

**Surfaces:** functions export

**Usage**

```ts
weighted(y: DistanceVector | readonly (readonly number[])[]): number[][]
```

**See Also:** [`average`](../a-h/average.md) · [`centroidLinkage`](../a-h/centroidLinkage.md) · [`complete`](../a-h/complete.md) · [`correspond`](../a-h/correspond.md) · [`fromMlabLinkage`](../a-h/fromMlabLinkage.md) · [`isMonotonic`](../i-p/isMonotonic.md) · [`isValidIm`](../i-p/isValidIm.md) · [`isValidLinkage`](../i-p/isValidLinkage.md)
<!-- END GENERATED -->

Weighted-linkage (WPGMA) hierarchy of an observation matrix or condensed distances.

## Details

- `weighted(y)` is [`linkage`](../i-p/linkage.md) with the `'weighted'` method: the distance between two clusters is the mean of their members' distances, with every merged cluster counted once (Lance-Williams update).
- `y` is either a condensed distance vector of length `n * (n - 1) / 2`, or an `n x d` observation matrix (Euclidean distances are then used).
- The result is an `(n - 1) x 4` linkage matrix `[leftId, rightId, distance, size]`.

## Examples

### Basic Examples

```ts
weighted([1, 2, 3]); // => [[0, 1, 1, 2], [2, 3, 2.5, 3]]
```

## See Also

[`average`](../a-h/average.md) is the size-weighted counterpart and [`linkage`](../i-p/linkage.md) exposes every criterion.
