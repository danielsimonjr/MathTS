# braycurtis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/distance-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/distance-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
braycurtis(u: DistanceVector, v: DistanceVector, w?: DistanceVector): number
```

**See Also:** [`canberra`](canberra.md) · [`cdist`](cdist.md) · [`correlation`](correlation.md) · [`cosine`](cosine.md) · [`dice`](dice.md) · [`directedHausdorff`](directedHausdorff.md) · [`hamming`](hamming.md) · [`isValidDm`](../i-p/isValidDm.md)
<!-- END GENERATED -->

Dissimilarity of two vectors by the relative L1 norm: `sum(|u_i - v_i|) / sum(|u_i + v_i|)`.

## Details

- `braycurtis(u, v, w?)` matches `scipy.spatial.distance.braycurtis(u, v, w=None)`.
- `u` and `v` must be equal-length numeric vectors; with weights `w` each term is scaled by `w[i]`.
- The result is `NaN` when the denominator `sum(|u_i + v_i|)` is zero.

## Examples

### Basic Examples

```ts
braycurtis([1, 2, 3], [2, 4, 6]); // => 0.3333333333333333
braycurtis([0, 1], [0, 1]); // => 0
```

## See Also

[`canberra`](../a-h/canberra.md) and [`cosine`](../a-h/cosine.md) are related dissimilarities, and [`pdist`](../i-p/pdist.md) applies any of them pairwise.
