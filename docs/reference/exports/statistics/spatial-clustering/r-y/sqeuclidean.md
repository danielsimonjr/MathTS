# sqeuclidean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/distance-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/distance-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
sqeuclidean(u: DistanceVector, v: DistanceVector, w?: DistanceVector): number
```

**See Also:** [`braycurtis`](../a-h/braycurtis.md) · [`canberra`](../a-h/canberra.md) · [`cdist`](../a-h/cdist.md) · [`correlation`](../a-h/correlation.md) · [`cosine`](../a-h/cosine.md) · [`dice`](../a-h/dice.md) · [`directedHausdorff`](../a-h/directedHausdorff.md) · [`hamming`](../a-h/hamming.md)
<!-- END GENERATED -->

Squared Euclidean distance `sum_i w_i * (u_i - v_i)^2` between two vectors.

## Details

- `sqeuclidean(u, v, w?)` matches `scipy.spatial.distance.sqeuclidean(u, v, w=None)`; without weights it is plain squared Euclidean distance, with weights each squared term is scaled by `w[i]`.
- `u` and `v` must hold equal-length numeric vectors.

## Examples

### Basic Examples

```ts
sqeuclidean([1, 2, 3], [4, 5, 6]); // => 27
sqeuclidean([1, 2], [0, 2], [1, 0]); // => 1
```

## See Also

[`pdist`](../i-p/pdist.md) applies the metric pairwise, and [`seuclidean`](../r-y/seuclidean.md) standardizes the terms by a variance vector.
