# isClusterIsomorphic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
isClusterIsomorphic(T1: readonly (number | string)[] | Int32Array | Float64Array, T2: readonly (number | string)[] | Int32Array | Float64Array): boolean
```

**See Also:** [`clusterdata`](../a-h/clusterdata.md) · [`cophenet`](../a-h/cophenet.md) · [`cutTree`](../a-h/cutTree.md) · [`dendrogram`](../a-h/dendrogram.md) · [`fcluster`](../a-h/fcluster.md) · [`fclusterdata`](../a-h/fclusterdata.md) · [`inconsistent`](inconsistent.md) · [`leaders`](leaders.md)
<!-- END GENERATED -->

Checks two cluster-assignment vectors for the same partition up to label renaming.

## Details

- `isClusterIsomorphic(T1, T2)` matches `scipy.cluster.hierarchy.is_isomorphic(T1, T2)`; the name differs to avoid colliding with the graph `isIsomorphic` predicate.
- Both inputs are 1-D arrays of the same length whose entries may be numbers or strings. The check builds the label bijection in one pass and fails as soon as one side breaks it.

## Examples

### Basic Examples

```ts
isClusterIsomorphic([1, 1, 2], [5, 5, 7]); // => true
isClusterIsomorphic([1, 1, 2], [5, 7, 5]); // => false
```

## See Also

[`leaders`](../i-p/leaders.md) inspects a single assignment against its tree.
