# leaders

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
leaders(Z: readonly (readonly number[])[], T: readonly number[] | Int32Array): LeadersResult
```

**See Also:** [`clusterdata`](../a-h/clusterdata.md) · [`cophenet`](../a-h/cophenet.md) · [`cutTree`](../a-h/cutTree.md) · [`dendrogram`](../a-h/dendrogram.md) · [`fcluster`](../a-h/fcluster.md) · [`fclusterdata`](../a-h/fclusterdata.md) · [`inconsistent`](inconsistent.md) · [`isClusterIsomorphic`](isClusterIsomorphic.md)
<!-- END GENERATED -->

Root linker nodes of the flat clusters in an assignment vector.

## Details

- `leaders(Z, T)` matches `scipy.cluster.hierarchy.leaders(Z, T)`.
- It walks the tree of `Z` bottom-up, marks each node pure when its whole subtree carries one label from `T`, and reports each flat cluster's topmost pure node.
- The result is `{ L, M }`: `L[k]` is the subtree root node id leading flat cluster `M[k]`. `T` must have length `n` with integer labels, and an assignment that contradicts `Z` throws `RangeError`.

## Examples

### Basic Examples

```ts
const X = [
  [0, 0],
  [0, 2],
  [1, 5],
  [4, 1],
];
const Z = single(X);
leaders(Z, fclusterdata(X, 1)); // => { L: [6], M: [1] }
```

## See Also

[`fcluster`](../a-h/fcluster.md) produces typical assignment vectors, and [`isClusterIsomorphic`](../i-p/isClusterIsomorphic.md) compares two of them.
