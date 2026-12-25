# leavesList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
leavesList(Z: readonly (readonly number[])[]): number[]
```

**See Also:** [`clusterdata`](../a-h/clusterdata.md) · [`cophenet`](../a-h/cophenet.md) · [`cutTree`](../a-h/cutTree.md) · [`dendrogram`](../a-h/dendrogram.md) · [`fcluster`](../a-h/fcluster.md) · [`fclusterdata`](../a-h/fclusterdata.md) · [`inconsistent`](inconsistent.md) · [`isClusterIsomorphic`](isClusterIsomorphic.md)
<!-- END GENERATED -->

Leaf observation ids in left-to-right dendrogram order.

## Details

- `leavesList(Z)` matches `scipy.cluster.hierarchy.leaves_list(Z)`: it builds the tree with [`toTree`](../r-y/toTree.md) and returns the root's pre-order leaf ids.

## Examples

### Basic Examples

```ts
leavesList(
  single([
    [0, 0],
    [0, 2],
    [1, 5],
  ])
); // => [2, 0, 1]
```

## See Also

[`optimalLeafOrdering`](../i-p/optimalLeafOrdering.md) reorders the tree before this call, and [`dendrogram`](../a-h/dendrogram.md) reports leaves with geometry.
