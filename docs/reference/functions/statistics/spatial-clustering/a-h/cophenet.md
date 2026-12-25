# cophenet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
cophenet(Z: readonly (readonly number[])[]): number[]
cophenet(Z: readonly (readonly number[])[], Y: DistanceVector): CophenetResult
cophenet(Z: readonly (readonly number[])[], Y?: DistanceVector): number[] | CophenetResult
```

**See Also:** [`clusterdata`](clusterdata.md) · [`cutTree`](cutTree.md) · [`dendrogram`](dendrogram.md) · [`fcluster`](fcluster.md) · [`fclusterdata`](fclusterdata.md) · [`inconsistent`](../i-p/inconsistent.md) · [`isClusterIsomorphic`](../i-p/isClusterIsomorphic.md) · [`leaders`](../i-p/leaders.md)
<!-- END GENERATED -->

Cophenetic distances of a linkage matrix, and their correlation with the input distances.

## Details

- `cophenet(Z, Y?)` matches `scipy.cluster.hierarchy.cophenet(Z, Y=None)`.
- Without `Y` the result is the condensed vector of cophenetic distances: the merge height at which each pair of leaves first joins in the tree of `Z`.
- With `Y` (the original condensed distance vector) the result is `{ c, d }` where `d` is that vector and `c` is the Pearson correlation between `Y` and `d` — a goodness-of-fit measure of how faithfully the tree preserves the pairwise distances.

## Examples

### Basic Examples

```ts
const X = [
  [0, 0],
  [0, 2],
  [1, 5],
];
cophenet(single(X)); // => [2, 3.1622776601683795, 3.1622776601683795]
cophenet(single(X), pdist(X)).c; // => 0.7857471008603676
```

## See Also

[`correspond`](../a-h/correspond.md) checks the observation count against `Y`, and [`single`](../r-y/single.md) builds the linkage input.
