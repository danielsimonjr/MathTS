# isMonotonic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-linkage.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-linkage.ts)

**Surfaces:** functions export

**Usage**

```ts
isMonotonic(Z: readonly (readonly number[])[]): boolean
```

**See Also:** [`average`](../a-h/average.md) · [`centroidLinkage`](../a-h/centroidLinkage.md) · [`complete`](../a-h/complete.md) · [`correspond`](../a-h/correspond.md) · [`fromMlabLinkage`](../a-h/fromMlabLinkage.md) · [`isValidIm`](isValidIm.md) · [`isValidLinkage`](isValidLinkage.md) · [`linkage`](linkage.md)
<!-- END GENERATED -->

Checks that a linkage matrix's merge heights never decrease.

## Details

- `isMonotonic(Z)` matches `scipy.cluster.hierarchy.is_monotonic(Z)`: it validates `Z` as a linkage matrix and returns `true` exactly when every merge height `Z[i][2]` is `<=` the next one.
- Single, complete, average, weighted and ward produce monotonic matrices; centroid and median can produce decreasing heights.
- An invalid linkage matrix throws (validation runs in throw mode).

## Examples

### Basic Examples

```ts
isMonotonic(single([1, 2, 3])); // => true
isMonotonic([
  [0, 1, 5, 2],
  [2, 3, 1, 2],
]); // => false
```

## See Also

[`isValidLinkage`](../i-p/isValidLinkage.md) validates shape and indices.
