# maxinconsts

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
maxinconsts(Z: readonly (readonly number[])[], R: readonly (readonly number[])[]): number[]
```

**See Also:** [`clusterdata`](../a-h/clusterdata.md) · [`cophenet`](../a-h/cophenet.md) · [`cutTree`](../a-h/cutTree.md) · [`dendrogram`](../a-h/dendrogram.md) · [`fcluster`](../a-h/fcluster.md) · [`fclusterdata`](../a-h/fclusterdata.md) · [`inconsistent`](inconsistent.md) · [`isClusterIsomorphic`](isClusterIsomorphic.md)
<!-- END GENERATED -->

Subtree maxima of inconsistency coefficients.

## Details

- `maxinconsts(Z, R)` matches `scipy.cluster.hierarchy.maxinconsts(Z, R)`: it is [`maxRstat`](../i-p/maxRstat.md) with the column fixed at `3`, the inconsistency coefficient.
- `Z` must be a valid linkage matrix and `R` a valid inconsistency matrix with the same row count.

## Examples

### Basic Examples

```ts
const X = [
  [0, 0],
  [0, 2],
  [1, 5],
];
const Z = single(X);
maxinconsts(Z, inconsistent(Z, 2)); // => [0, 0.7071067811865472]
```

## See Also

[`maxdists`](../i-p/maxdists.md) sweeps merge heights instead, and [`inconsistent`](../i-p/inconsistent.md) builds `R`.
