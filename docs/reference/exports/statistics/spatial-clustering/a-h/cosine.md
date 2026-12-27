# cosine

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/distance-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/distance-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
cosine(u: DistanceVector, v: DistanceVector, w?: DistanceVector): number
```

**See Also:** [`braycurtis`](braycurtis.md) · [`canberra`](canberra.md) · [`cdist`](cdist.md) · [`correlation`](correlation.md) · [`dice`](dice.md) · [`directedHausdorff`](directedHausdorff.md) · [`hamming`](hamming.md) · [`isValidDm`](../i-p/isValidDm.md)
<!-- END GENERATED -->

Cosine distance `1 - (u . v) / (||u|| ||v||)`, without centering.

## Details

- `cosine(u, v, w?)` matches `scipy.spatial.distance.cosine(u, v, w=None)`; it is [`correlation`](../a-h/correlation.md) with `centered = false`.
- The result is in `[0, 2]`, and `NaN` when either vector is the zero vector.
- With weights `w` the weighted dot products and norms are used.

## Examples

### Basic Examples

```ts
cosine([1, 0], [0, 1]); // => 1
cosine([2, 4], [1, 2]); // => 0
```

## See Also

[`correlation`](../a-h/correlation.md) centers the vectors before comparing them.
