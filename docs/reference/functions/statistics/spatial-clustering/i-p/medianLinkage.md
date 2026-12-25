# medianLinkage

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-linkage.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-linkage.ts)

**Surfaces:** functions export

**Usage**

```ts
medianLinkage(y: DistanceVector | readonly (readonly number[])[]): number[][]
```

**See Also:** [`average`](../a-h/average.md) · [`centroidLinkage`](../a-h/centroidLinkage.md) · [`complete`](../a-h/complete.md) · [`correspond`](../a-h/correspond.md) · [`fromMlabLinkage`](../a-h/fromMlabLinkage.md) · [`isMonotonic`](isMonotonic.md) · [`isValidIm`](isValidIm.md) · [`isValidLinkage`](isValidLinkage.md)
<!-- END GENERATED -->

Median-linkage (WPGMC) hierarchy of an observation matrix or condensed distances.

## Details

- `medianLinkage(y)` is [`linkage`](../i-p/linkage.md) with the `'median'` method: the fused cluster sits at the midpoint of its two children, and update distances follow the median (Lance-Williams) formula.
- `y` is either a condensed distance vector of length `n * (n - 1) / 2`, or an `n x d` observation matrix (Euclidean distances are then used).
- The result is an `(n - 1) x 4` linkage matrix `[leftId, rightId, distance, size]`; median heights can decrease between merges, so [`isMonotonic`](../i-p/isMonotonic.md) may return `false`.

## Examples

### Basic Examples

```ts
medianLinkage([1, 2, 3]); // => [[0, 1, 1, 2], [2, 3, 2.5, 3]]
```

## See Also

[`centroidLinkage`](../a-h/centroidLinkage.md) is the UPGMC counterpart and [`ward`](../r-y/ward.md) the other squared-distance criterion.
