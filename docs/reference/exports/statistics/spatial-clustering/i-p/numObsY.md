# numObsY

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/distance-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/distance-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
numObsY(y: DistanceVector): number
```

**See Also:** [`braycurtis`](../a-h/braycurtis.md) · [`canberra`](../a-h/canberra.md) · [`cdist`](../a-h/cdist.md) · [`correlation`](../a-h/correlation.md) · [`cosine`](../a-h/cosine.md) · [`dice`](../a-h/dice.md) · [`directedHausdorff`](../a-h/directedHausdorff.md) · [`hamming`](../a-h/hamming.md)
<!-- END GENERATED -->

Number of original observations behind a condensed distance vector.

## Details

- `numObsY(y)` matches `scipy.spatial.distance.num_obs_y(Y)`: it validates the condensed shape and returns the `n` such that `n * (n - 1) / 2` equals the vector's length.
- An empty vector is rejected (`RangeError`), because `n` cannot be recovered from it.

## Examples

### Basic Examples

```ts
numObsY([1, 2, 3]); // => 3
```

## See Also

[`numObsDm`](../i-p/numObsDm.md) reads the count from a square matrix.
