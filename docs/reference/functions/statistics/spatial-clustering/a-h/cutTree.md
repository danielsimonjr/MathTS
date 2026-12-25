# cutTree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
cutTree(Z: readonly (readonly number[])[], opts?: CutTreeOptions): number[][]
```

**See Also:** [`clusterdata`](clusterdata.md) · [`cophenet`](cophenet.md) · [`dendrogram`](dendrogram.md) · [`fcluster`](fcluster.md) · [`fclusterdata`](fclusterdata.md) · [`inconsistent`](../i-p/inconsistent.md) · [`isClusterIsomorphic`](../i-p/isClusterIsomorphic.md) · [`leaders`](../i-p/leaders.md)
<!-- END GENERATED -->

Cuts a linkage tree at given cluster counts or heights, as 0-based membership columns.

## Details

- `cutTree(Z, opts?)` matches `scipy.cluster.hierarchy.cut_tree(Z, n_clusters=None, height=None)`.
- The options `{ nClusters }` (a number or a list) or `{ height }` (a number or a list) select the cut points; the two are mutually exclusive, and omitting both returns a column for every cut from `n` clusters down to `1`.
- Internal nodes are visited in merge-distance order, and labels renumber downward so columns stay consistent from the finest to the coarsest cut.
- The result is an `n x k` matrix whose column `j` holds the 0-based cluster label of each observation at the `j`-th cut.

## Examples

### Basic Examples

```ts
const X = [
  [0, 0],
  [0, 2],
  [3, 5],
  [5, 4],
];
cutTree(ward(X), { nClusters: 2 }); // => [[0], [0], [1], [1]]
cutTree(ward(X), { height: 10 }); // => [[0], [0], [0], [0]]
```

## See Also

[`fcluster`](../a-h/fcluster.md) labels clusters 1-based instead, and [`linkage`](../i-p/linkage.md) builds the input.
