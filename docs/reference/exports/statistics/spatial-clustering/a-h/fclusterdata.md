# fclusterdata

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
fclusterdata(X: readonly (readonly number[])[], t: number, opts?: FClusterDataOptions): number[]
```

**See Also:** [`clusterdata`](clusterdata.md) · [`cophenet`](cophenet.md) · [`cutTree`](cutTree.md) · [`dendrogram`](dendrogram.md) · [`fcluster`](fcluster.md) · [`inconsistent`](../i-p/inconsistent.md) · [`isClusterIsomorphic`](../i-p/isClusterIsomorphic.md) · [`leaders`](../i-p/leaders.md)
<!-- END GENERATED -->

Flat clusters straight from an observation matrix: `pdist` + `linkage` + `fcluster`.

## Details

- `fclusterdata(X, t, opts?)` matches `scipy.cluster.hierarchy.fclusterdata(X, t, metric=..., method=...)`.
- It chains [`pdist`](../i-p/pdist.md) (with `opts.metric`, default `'euclidean'`), [`linkage`](../i-p/linkage.md) (with `opts.method`, default `'single'`) and [`fcluster`](../a-h/fcluster.md) with `opts.criterion` (default `'inconsistent'`, depth `2`; a precomputed `opts.R` may be supplied).
- `X` must have at least two rows. The result is a length-`n` array of 1-based labels.

## Examples

### Basic Examples

```ts
fclusterdata(
  [
    [0, 0],
    [0, 2],
    [1, 5],
    [4, 1],
  ],
  1
); // => [1, 1, 1, 1]
fclusterdata(
  [
    [0, 0],
    [0, 2],
    [3, 5],
    [5, 4],
  ],
  1,
  { method: 'ward' }
); // => [1, 1, 2, 2]
```

## See Also

[`clusterdata`](../a-h/clusterdata.md) is the MATLAB-flavored pipeline.
