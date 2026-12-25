# correlation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/distance-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/distance-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
correlation(u: DistanceVector, v: DistanceVector, w?: DistanceVector, centered?: boolean): number
```

**See Also:** [`braycurtis`](braycurtis.md) · [`canberra`](canberra.md) · [`cdist`](cdist.md) · [`cosine`](cosine.md) · [`dice`](dice.md) · [`directedHausdorff`](directedHausdorff.md) · [`hamming`](hamming.md) · [`isValidDm`](../i-p/isValidDm.md)
<!-- END GENERATED -->

Correlation distance `1 - r`, with the Pearson `r` of the centered vectors (SciPy parity).

## Details

- `correlation(u, v, w?, centered?)` matches `scipy.spatial.distance.correlation(u, v, w=None, centered=True)`.
- With the default `centered = true` the (weighted) means are subtracted first, so the value is `1 - Pearson r` in `[0, 2]`; with `centered = false` the raw cosine angle is measured instead, which is what [`cosine`](../a-h/cosine.md) calls.
- The result is `NaN` when a centered vector has zero variance or when `n` is zero.

## Examples

### Basic Examples

```ts
correlation([1, 2, 3, 4], [1, 2, 3, 4]); // => 0
correlation([1, 2, 3, 4], [4, 3, 2, 1]); // => 2
correlation([1, 2], [3, 5], undefined, false); // => 0.002945514498418511
```

## See Also

[`cosine`](../a-h/cosine.md) is the uncentered form of the same measurement, and [`pdist`](../i-p/pdist.md) applies it pairwise.
