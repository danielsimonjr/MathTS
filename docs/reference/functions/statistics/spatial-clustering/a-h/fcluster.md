# fcluster

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
fcluster(Z: readonly (readonly number[])[], t: number, criterionOrOpts?: FClusterCriterion | FClusterOptions): number[]
```

**See Also:** [`clusterdata`](clusterdata.md) · [`cophenet`](cophenet.md) · [`cutTree`](cutTree.md) · [`dendrogram`](dendrogram.md) · [`fclusterdata`](fclusterdata.md) · [`inconsistent`](../i-p/inconsistent.md) · [`isClusterIsomorphic`](../i-p/isClusterIsomorphic.md) · [`leaders`](../i-p/leaders.md)
<!-- END GENERATED -->

Flat 1-based cluster labels from a linkage matrix under a formation criterion.

## Details

- `fcluster(Z, t, criterionOrOpts?)` matches `scipy.cluster.hierarchy.fcluster(Z, t, criterion=... )`.
- `criterionOrOpts` is a criterion string or an options object; the criteria are `'inconsistent'` (default; cuts where the subtree max inconsistency (from [`inconsistent`](../i-p/inconsistent.md), depth `opts.depth`, default `2`) is at or below `t`), `'distance'` (cuts on [`maxdists`](../i-p/maxdists.md) heights), `'maxclust'` (at most `t` clusters over distance heights), `'monocrit'` and `'maxclust_monocrit'` (both require `opts.monocrit`, a custom statistic vector of length `n - 1`), and a precomputed `opts.R` can replace the internal inconsistency matrix.
- `t` is the threshold for `'inconsistent'`, `'distance'` and `'monocrit'`, and the maximum number of clusters for the two `maxclust` criteria.
- The result is a length-`n` array of 1-based labels.

## Examples

### Basic Examples

```ts
const X = [
  [0, 0],
  [0, 2],
  [3, 5],
  [5, 4],
];
fcluster(ward(X), 2, 'maxclust'); // => [1, 1, 2, 2]
fcluster(ward(X), 10, 'distance'); // => [1, 1, 1, 1]
```

## See Also

[`fclusterdata`](../a-h/fclusterdata.md) chains [`pdist`](../i-p/pdist.md), [`linkage`](../i-p/linkage.md) and this function; [`cutTree`](../a-h/cutTree.md) labels 0-based.
