# canberra

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/distance-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/distance-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
canberra(u: DistanceVector, v: DistanceVector, w?: DistanceVector): number
```

**See Also:** [`braycurtis`](braycurtis.md) · [`cdist`](cdist.md) · [`correlation`](correlation.md) · [`cosine`](cosine.md) · [`dice`](dice.md) · [`directedHausdorff`](directedHausdorff.md) · [`hamming`](hamming.md) · [`isValidDm`](../i-p/isValidDm.md)
<!-- END GENERATED -->

Canberra distance `sum_i |u_i - v_i| / (|u_i| + |v_i|)`, with `0 / 0` terms dropped.

## Details

- `canberra(u, v, w?)` matches `scipy.spatial.distance.canberra(u, v, w=None)`.
- A term whose numerator and denominator are both zero contributes `0`; identical entries therefore cost nothing while a near-zero coordinate pair contributes a large term.
- With weights `w` each term is scaled by `w[i]`.

## Examples

### Basic Examples

```ts
canberra([1, 2, 0], [2, 0, 0]); // => 1.3333333333333333
canberra([1, 1], [1, 1]); // => 0
```

## See Also

[`braycurtis`](../a-h/braycurtis.md) and [`correlation`](../a-h/correlation.md) are related dissimilarities, and [`pdist`](../i-p/pdist.md) applies any of them pairwise.
