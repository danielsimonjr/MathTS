# numObsLinkage

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-linkage.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-linkage.ts)

**Surfaces:** functions export

**Usage**

```ts
numObsLinkage(Z: readonly (readonly number[])[]): number
```

**See Also:** [`average`](../a-h/average.md) · [`centroidLinkage`](../a-h/centroidLinkage.md) · [`complete`](../a-h/complete.md) · [`correspond`](../a-h/correspond.md) · [`fromMlabLinkage`](../a-h/fromMlabLinkage.md) · [`isMonotonic`](isMonotonic.md) · [`isValidIm`](isValidIm.md) · [`isValidLinkage`](isValidLinkage.md)
<!-- END GENERATED -->

Number of original observations behind a linkage matrix.

## Details

- `numObsLinkage(Z)` matches `scipy.cluster.hierarchy.num_obs_linkage(Z)`: it validates `Z` as a linkage matrix and returns `Z.length + 1`.

## Examples

### Basic Examples

```ts
numObsLinkage(single([1, 2, 3])); // => 3
```

## See Also

[`numObsY`](../i-p/numObsY.md) reads the same count from a condensed distance vector, and [`correspond`](../a-h/correspond.md) compares the two.
