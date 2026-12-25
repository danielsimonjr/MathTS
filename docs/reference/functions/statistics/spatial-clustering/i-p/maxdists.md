# maxdists

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
maxdists(Z: readonly (readonly number[])[]): number[]
```

**See Also:** [`clusterdata`](../a-h/clusterdata.md) · [`cophenet`](../a-h/cophenet.md) · [`cutTree`](../a-h/cutTree.md) · [`dendrogram`](../a-h/dendrogram.md) · [`fcluster`](../a-h/fcluster.md) · [`fclusterdata`](../a-h/fclusterdata.md) · [`inconsistent`](inconsistent.md) · [`isClusterIsomorphic`](isClusterIsomorphic.md)
<!-- END GENERATED -->

Subtree maxima of merge heights in a linkage matrix.

## Details

- `maxdists(Z)` matches `scipy.cluster.hierarchy.maxdists(Z)`.
- Entry `i` of the result is the greatest merge height in the subtree of cluster `n + i`, found bottom-up from the valid linkage matrix `Z`.
- [`fcluster`](../a-h/fcluster.md) uses these values as the statistics for the `'distance'` and `'maxclust'` criteria.

## Examples

### Basic Examples

```ts
maxdists(
  single([
    [0, 0],
    [0, 2],
    [1, 5],
  ])
); // => [2, 3.1622776601683795]
```

## See Also

[`maxinconsts`](../i-p/maxinconsts.md) and [`maxRstat`](../i-p/maxRstat.md) run the same sweep over an inconsistency matrix.
