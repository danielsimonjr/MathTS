# numObsDm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/distance-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/distance-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
numObsDm(D: readonly (readonly number[])[]): number
```

**See Also:** [`braycurtis`](../a-h/braycurtis.md) · [`canberra`](../a-h/canberra.md) · [`cdist`](../a-h/cdist.md) · [`correlation`](../a-h/correlation.md) · [`cosine`](../a-h/cosine.md) · [`dice`](../a-h/dice.md) · [`directedHausdorff`](../a-h/directedHausdorff.md) · [`hamming`](../a-h/hamming.md)
<!-- END GENERATED -->

Number of original observations behind a square distance matrix.

## Details

- `numObsDm(D)` matches `scipy.spatial.distance.num_obs_dm(D)`: it validates `D` as a square matrix (with the symmetry and diagonal checks skipped, `tol = Infinity`) and returns its row count.

## Examples

### Basic Examples

```ts
numObsDm([
  [0, 1, 2],
  [1, 0, 1],
  [2, 1, 0],
]); // => 3
```

## See Also

[`numObsY`](../i-p/numObsY.md) reads the count from a condensed vector, and [`isValidDm`](../i-p/isValidDm.md) validates shape fully.
