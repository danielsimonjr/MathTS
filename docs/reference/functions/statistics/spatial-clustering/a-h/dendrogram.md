# dendrogram

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/hierarchical-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/hierarchical-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
dendrogram(Z: readonly (readonly number[])[], opts?: DendrogramOptions): DendrogramResult
```

**See Also:** [`clusterdata`](clusterdata.md) · [`cophenet`](cophenet.md) · [`cutTree`](cutTree.md) · [`fcluster`](fcluster.md) · [`fclusterdata`](fclusterdata.md) · [`inconsistent`](../i-p/inconsistent.md) · [`isClusterIsomorphic`](../i-p/isClusterIsomorphic.md) · [`leaders`](../i-p/leaders.md)
<!-- END GENERATED -->

Dendrogram layout data for a linkage matrix, without rendering a plot.

## Details

- `dendrogram(Z, opts?)` matches `scipy.cluster.hierarchy.dendrogram(Z, ..., no_plot=True)`: it computes the drawing geometry and leaves the rendering to the caller.
- The result holds `icoord` and `dcoord` (the four corner coordinates of each U-shaped link on the horizontal and vertical axes), `ivl` (the leaf labels, left to right), `leaves` (the leaf ids in that order, `null` when `getLeaves` is `false`), `colorList` (one color string per link) and `leavesColorList` (one color per leaf).
- `opts` controls truncation (`truncateMode` `'lastp'` or `'level'` with depth or count `p`, default `30`; `null` draws every node), `colorThreshold` (default `0.7 *` the maximum merge height), `labels` (one string per observation), `countSort` and `distanceSort` (children ordering; only one may be set), `showLeafCounts`, `noLabels`, `leafLabelFunc`, `linkColorFunc` and `aboveThresholdColor`.
- Links at or above the color threshold take `aboveThresholdColor` (default `'C0'`); links below it cycle through `'C1'`..`'C9'`.

## Examples

### Basic Examples

```ts
const X = [
  [0, 0],
  [0, 2],
  [3, 5],
  [5, 4],
];
dendrogram(ward(X), { labels: ['a', 'b', 'c', 'd'] }).ivl; // => ['a', 'b', 'c', 'd']
dendrogram(
  single([
    [0, 0],
    [0, 2],
    [1, 5],
  ])
).dcoord.length; // => 2
```

## See Also

[`leavesList`](../i-p/leavesList.md) lists the leaf order alone, and [`toTree`](../r-y/toTree.md) exposes the tree itself.
