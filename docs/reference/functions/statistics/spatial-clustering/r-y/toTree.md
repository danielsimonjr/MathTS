# toTree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-linkage.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-linkage.ts)

**Surfaces:** functions export

**Usage**

```ts
toTree(Z: readonly (readonly number[])[], rd?: false): ClusterNode
toTree(Z: readonly (readonly number[])[], rd: true): [ClusterNode, ClusterNode[]]
toTree(Z: readonly (readonly number[])[], rd?: boolean): ClusterNode | [ClusterNode, ClusterNode[]]
```

**See Also:** [`average`](../a-h/average.md) · [`centroidLinkage`](../a-h/centroidLinkage.md) · [`complete`](../a-h/complete.md) · [`correspond`](../a-h/correspond.md) · [`fromMlabLinkage`](../a-h/fromMlabLinkage.md) · [`isMonotonic`](../i-p/isMonotonic.md) · [`isValidIm`](../i-p/isValidIm.md) · [`isValidLinkage`](../i-p/isValidLinkage.md)
<!-- END GENERATED -->

Traverses a linkage matrix as a binary cluster tree.

## Details

- `toTree(Z, rd?)` matches `scipy.cluster.hierarchy.to_tree(Z, rd=False)`.
- `Z` must be a valid linkage matrix. The default returns the root `ClusterNode`, whose `preOrder()` lists leaves left to right, `getCount()` the leaf count, and `isLeaf()` the leaf test.
- With `rd = true` the result is `[root, nodeList]` where `nodeList[id]` is the node with that id (`2n - 1` entries for `n` leaves); the root is `nodeList[2n - 2]`.
- A row's count column must equal the node's left-and-right leaf count; a mismatch throws `RangeError`.

## Examples

### Basic Examples

```ts
const tree = toTree(single([1, 2, 3]));
tree.preOrder(); // => [2, 0, 1]
tree.getCount(); // => 3
toTree(single([1, 2, 3]), true)[1].length; // => 5
```

## See Also

[`leavesList`](../i-p/leavesList.md) and [`dendrogram`](../a-h/dendrogram.md) read flatter views of the same tree.
