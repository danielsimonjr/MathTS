# correspond

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-linkage.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-linkage.ts)

**Surfaces:** functions export

**Usage**

```ts
correspond(Z: readonly (readonly number[])[], Y: DistanceVector): boolean
```

**See Also:** [`average`](average.md) · [`centroidLinkage`](centroidLinkage.md) · [`complete`](complete.md) · [`fromMlabLinkage`](fromMlabLinkage.md) · [`isMonotonic`](../i-p/isMonotonic.md) · [`isValidIm`](../i-p/isValidIm.md) · [`isValidLinkage`](../i-p/isValidLinkage.md) · [`linkage`](../i-p/linkage.md)
<!-- END GENERATED -->

Checks that a linkage matrix and a condensed distance vector describe the same observations.

## Details

- `correspond(Z, Y)` matches `scipy.cluster.hierarchy.correspond(Z, Y)`: it validates both inputs and returns `true` exactly when `numObsLinkage(Z)` equals `numObsY(Y)`.
- An invalid linkage matrix or an invalid condensed vector throws (input validation is run in throw mode).

## Examples

### Basic Examples

```ts
correspond(single([1, 2, 3]), [1, 2, 3]); // => true
```

## See Also

[`numObsLinkage`](../i-p/numObsLinkage.md) and [`numObsY`](../i-p/numObsY.md) are the two counts it compares, and [`isValidLinkage`](../i-p/isValidLinkage.md) validates the linkage side.
