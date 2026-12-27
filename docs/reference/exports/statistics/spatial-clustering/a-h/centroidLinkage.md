# centroidLinkage

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-linkage.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-linkage.ts)

**Surfaces:** functions export

**Usage**

```ts
centroidLinkage(y: DistanceVector | readonly (readonly number[])[]): number[][]
```

**See Also:** [`average`](average.md) · [`complete`](complete.md) · [`correspond`](correspond.md) · [`fromMlabLinkage`](fromMlabLinkage.md) · [`isMonotonic`](../i-p/isMonotonic.md) · [`isValidIm`](../i-p/isValidIm.md) · [`isValidLinkage`](../i-p/isValidLinkage.md) · [`linkage`](../i-p/linkage.md)
<!-- END GENERATED -->

Centroid-linkage hierarchy of an observation matrix or condensed distances.

## Details

- `centroidLinkage(y)` is [`linkage`](../i-p/linkage.md) with the `'centroid'` method: the distance between two clusters is the Euclidean distance between their centroids (Lance-Williams update).
- `y` is either a condensed distance vector of length `n * (n - 1) / 2`, or an `n x d` observation matrix (Euclidean distances are then used; centroid, median and ward need the Euclidean metric on observation matrices).
- The result is an `(n - 1) x 4` linkage matrix `[leftId, rightId, distance, size]`; centroid heights can decrease between merges, so [`isMonotonic`](../i-p/isMonotonic.md) may return `false`.

## Examples

### Basic Examples

```ts
centroidLinkage([1, 2, 3]); // => [[0, 1, 1, 2], [2, 3, 2.5, 3]]
```

## See Also

[`linkage`](../i-p/linkage.md) exposes every criterion with metric options, and [`medianLinkage`](../i-p/medianLinkage.md) and [`ward`](../r-y/ward.md) are the other squared-distance criteria.
