# hamming

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/distance-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/distance-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
hamming(u: BooleanOrNumericVector, v: BooleanOrNumericVector, w?: DistanceVector): number
```

**See Also:** [`braycurtis`](braycurtis.md) · [`canberra`](canberra.md) · [`cdist`](cdist.md) · [`correlation`](correlation.md) · [`cosine`](cosine.md) · [`dice`](dice.md) · [`directedHausdorff`](directedHausdorff.md) · [`isValidDm`](../i-p/isValidDm.md)
<!-- END GENERATED -->

Proportion of disagreeing coordinates between two vectors.

## Details

- `hamming(u, v, w?)` matches `scipy.spatial.distance.hamming(u, v, w=None)`.
- `u` and `v` may hold booleans or numbers; positions count as disagreeing when the values differ.
- With weights `w` the result is the weighted disagreement sum over the weight sum; with equal weights it is the plain proportion.
- An empty unweighted pair returns `NaN`.

## Examples

### Basic Examples

```ts
hamming([1, 0, 1, 1], [1, 1, 0, 1]); // => 0.5
hamming([true, false, true], [true, true, true]); // => 0.3333333333333333
```

## See Also

[`jaccard`](../i-p/jaccard.md) and [`dice`](../a-h/dice.md) discount the jointly-zero positions instead.
