# cdist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/distance-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/distance-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
cdist(XA: readonly (readonly number[])[], XB: readonly (readonly number[])[], metric?: DistanceMetric, opts?: PairwiseDistanceOptions): number[][]
```

**See Also:** [`braycurtis`](braycurtis.md) · [`canberra`](canberra.md) · [`correlation`](correlation.md) · [`cosine`](cosine.md) · [`dice`](dice.md) · [`directedHausdorff`](directedHausdorff.md) · [`hamming`](hamming.md) · [`isValidDm`](../i-p/isValidDm.md)
<!-- END GENERATED -->

Pairwise distances between every row of two observation matrices, as an `mA x mB` matrix.

## Details

- `cdist(XA, XB, metric?, opts?)` matches `scipy.spatial.distance.cdist(XA, XB, metric='euclidean', **kwargs)`.
- `metric` is any supported name (default `'euclidean'`) or a custom `(u, v) => number` callback; the names include the metrics of this category listed in [`pdist`](../i-p/pdist.md).
- `opts` carries the metric parameters `p` (Minkowski order), `w` (weights) and, for `'seuclidean'` and `'mahalanobis'`, `V` and `VI`. When those two metrics name no own parameter, both matrices together supply the default `V` or inverse covariance.
- `XA` and `XB` must have the same number of columns; a mismatch throws `RangeError`.
- `result[i][j]` is the distance from `XA[i]` to `XB[j]`.

## Examples

### Basic Examples

```ts
cdist(
  [[1, 2]],
  [
    [3, 4],
    [1, 2],
  ]
); // => [[2.8284271247461903, 0]]
cdist([[0], [1]], [[2]], 'cityblock'); // => [[2], [1]]
```

### Applications

Find the closest depot for each delivery by minimizing each row. The result gives zero-based indices into the depot list.

```ts
const depots = [
  [0, 0],
  [5, 5],
];
const distances = cdist(
  [
    [4, 5],
    [1, 0],
    [2, 1],
  ],
  depots
);
distances.map((row) => row.indexOf(Math.min(...row))); // => [1, 0, 0]
```

## See Also

[`pdist`](../i-p/pdist.md) condenses one matrix's own pairwise distances, and [`squareform`](../r-y/squareform.md) converts shapes.
