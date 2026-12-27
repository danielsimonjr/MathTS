# directedHausdorff

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/distance-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/distance-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
directedHausdorff(u: readonly (readonly number[])[], v: readonly (readonly number[])[], seed?: SpatialSeed | null): DirectedHausdorffResult
```

**See Also:** [`braycurtis`](braycurtis.md) · [`canberra`](canberra.md) · [`cdist`](cdist.md) · [`correlation`](correlation.md) · [`cosine`](cosine.md) · [`dice`](dice.md) · [`hamming`](hamming.md) · [`isValidDm`](../i-p/isValidDm.md)
<!-- END GENERATED -->

Directed Hausdorff distance between two point sets, with the realizing row indices.

## Details

- `directedHausdorff(u, v, seed?)` matches `scipy.spatial.distance.directed_hausdorff(u, v, seed=0)` and uses the exact early-break algorithm of Taha & Hanbury (2015).
- The distance is the greatest nearest-neighbor distance from a row of `u` to the rows of `v; `index1`names the`u`row and`index2`the nearest`v` row.
- `seed` shuffles the scan order deterministically (`0` by default; `null` disables shuffling); the distance value does not depend on it, only the realizing indices among ties can.
- The two point clouds must be finite and have the same number of columns.

## Examples

### Basic Examples

```ts
directedHausdorff(
  [
    [1, 1],
    [2, 2],
  ],
  [
    [1, 2.5],
    [5, 5],
  ]
); // => { distance: 1.5, index1: 0, index2: 0 }
directedHausdorff(
  [
    [0, 0],
    [1, 0],
    [0, 1],
  ],
  [[0, 0]]
); // => { distance: 1, index1: 1, index2: 0 }
```

## See Also

[`pdist`](../i-p/pdist.md) and [`cdist`](../a-h/cdist.md) measure full pairwise distances between point sets.
