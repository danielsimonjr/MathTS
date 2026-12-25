# pdist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/distance-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/distance-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
pdist(X: readonly (readonly number[])[], metric?: DistanceMetric, opts?: PairwiseDistanceOptions): number[]
```

**See Also:** [`braycurtis`](../a-h/braycurtis.md) · [`canberra`](../a-h/canberra.md) · [`cdist`](../a-h/cdist.md) · [`correlation`](../a-h/correlation.md) · [`cosine`](../a-h/cosine.md) · [`dice`](../a-h/dice.md) · [`directedHausdorff`](../a-h/directedHausdorff.md) · [`hamming`](../a-h/hamming.md)
<!-- END GENERATED -->

Condensed pairwise distances between the rows of one observation matrix.

## Details

- `pdist(X, metric?, opts?)` matches `scipy.spatial.distance.pdist(X, metric='euclidean', **kwargs)` and MATLAB `pdist`.
- It returns the `m * (m - 1) / 2` distances of the upper triangle, row-major order: first all distances from row `i = 0` to later rows, then from row `1`, and so on.
- `metric` is a supported name (default `'euclidean'`) or a custom `(u, v) => number` callback. The names are `euclidean`, `sqeuclidean`, `cityblock`/`manhattan`, `chebyshev`/`chebychev`, `minkowski`, `cosine`, `correlation`, `hamming`, `jaccard`, `braycurtis`, `canberra`, `dice`, `rogerstanimoto`, `russellrao`, `seuclidean`, `sokalsneath`, `yule`, `mahalanobis`, `jensenshannon`, `kulczynski1`, `sokalmichener` and `spearman`.
- `opts` carries the optional parameters `p` (Minkowski order), `w` (per-dimension weights), `V` (variance vector for `'seuclidean'`), and `VI` (inverse covariance matrix for `'mahalanobis'`). Without them, `'seuclidean'` uses the sample variance of `X` (`ddof = 1`) and `'mahalanobis'` needs more rows than columns of `X` and takes the inverse of the sample covariance.
- Fewer than two rows produce an empty vector. An unknown metric name throws `RangeError`.

## Examples

### Basic Examples

```ts
pdist([
  [1, 2],
  [3, 4],
  [1, 2],
]); // => [2.8284271247461903, 0, 2.8284271247461903]
pdist(
  [
    [0, 0],
    [3, 4],
  ],
  'minkowski',
  { p: 1 }
); // => [7]
pdist([
  [0, 0],
  [1, 1],
  [2, 2],
  [3, 3],
]).length; // => 6
```

## See Also

[`cdist`](../a-h/cdist.md) compares two matrices in grid form, and [`squareform`](../r-y/squareform.md) reshapes the output.
