# clusterdata

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
clusterdata(X: readonly (readonly number[])[], cutoffOrOpts: number | ClusterDataOptions): number[]
```

**See Also:** [`cophenet`](cophenet.md) · [`cutTree`](cutTree.md) · [`dendrogram`](dendrogram.md) · [`fcluster`](fcluster.md) · [`fclusterdata`](fclusterdata.md) · [`inconsistent`](../i-p/inconsistent.md) · [`isClusterIsomorphic`](../i-p/isClusterIsomorphic.md) · [`leaders`](../i-p/leaders.md)
<!-- END GENERATED -->

MATLAB-style all-in-one hierarchical clustering of an observation matrix.

## Details

- `clusterdata(X, cutoffOrOpts)` matches MATLAB `clusterdata(X, cutoff)` and `clusterdata(X, opts)`.
- A numeric `cutoff` runs `pdist` (Euclidean) and `linkage` (single) and then cuts: an integer `>= 2` is read as a `'maxclust'` cluster count, and a value in `(0, 2)` as an `'inconsistent'` threshold with depth `2` (the MATLAB convention).
- An options object carries `maxclust`, or `cutoff` with `criterion` (`'inconsistent'` default or `'distance'`) and `depth`, plus `distance` (default `'euclidean'`) and `linkage` (default `'single'`). Passing neither `maxclust` nor `cutoff` throws `RangeError`.
- The result is a length-`n` array of 1-based cluster labels.

## Examples

### Basic Examples

```ts
clusterdata(
  [
    [0, 0],
    [0, 2],
    [1, 5],
    [4, 1],
  ],
  2
); // => [1, 1, 1, 2]
clusterdata(
  [
    [0, 0],
    [0, 2],
    [1, 5],
    [4, 1],
  ],
  { maxclust: 2 }
); // => [1, 1, 1, 2]
```

## See Also

[`fclusterdata`](../a-h/fclusterdata.md) is the SciPy-style pipeline, and [`fcluster`](../a-h/fcluster.md) cuts a ready [`linkage`](../i-p/linkage.md) result.
