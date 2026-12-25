# seuclidean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/distance-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/distance-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
seuclidean(u: DistanceVector, v: DistanceVector, V: DistanceVector): number
```

**See Also:** [`braycurtis`](../a-h/braycurtis.md) · [`canberra`](../a-h/canberra.md) · [`cdist`](../a-h/cdist.md) · [`correlation`](../a-h/correlation.md) · [`cosine`](../a-h/cosine.md) · [`dice`](../a-h/dice.md) · [`directedHausdorff`](../a-h/directedHausdorff.md) · [`hamming`](../a-h/hamming.md)
<!-- END GENERATED -->

Standardized Euclidean distance `sqrt(sum_i (u_i - v_i)^2 / V_i)` under a fixed variance vector.

## Details

- `seuclidean(u, v, V)` matches `scipy.spatial.distance.seuclidean(u, v, V)`.
- `V` is a positive variance vector with one entry per dimension; the three lengths must agree (otherwise `TypeError` or `RangeError`).
- Use [`pdist`](../i-p/pdist.md) or [`cdist`](../a-h/cdist.md) with `metric = 'seuclidean'` when `V` should default to the sample variance of the data instead of being supplied.

## Examples

### Basic Examples

```ts
seuclidean([1, 2, 3], [4, 5, 6], [1, 1, 1]); // => 5.196152422706632
seuclidean([1, 2, 3], [4, 5, 6], [3, 3, 3]); // => 3
```

## See Also

[`pdist`](../i-p/pdist.md) and [`cdist`](../a-h/cdist.md) derive a default `V` from the data.
