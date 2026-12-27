# jaccard

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/distance-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/distance-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
jaccard(u: BooleanOrNumericVector, v: BooleanOrNumericVector, w?: DistanceVector): number
```

**See Also:** [`braycurtis`](../a-h/braycurtis.md) · [`canberra`](../a-h/canberra.md) · [`cdist`](../a-h/cdist.md) · [`correlation`](../a-h/correlation.md) · [`cosine`](../a-h/cosine.md) · [`dice`](../a-h/dice.md) · [`directedHausdorff`](../a-h/directedHausdorff.md) · [`hamming`](../a-h/hamming.md)
<!-- END GENERATED -->

Jaccard-Needham dissimilarity of two boolean vectors: mismatches over jointly-true-or-true-anywhere positions.

## Details

- `jaccard(u, v, w?)` matches `scipy.spatial.distance.jaccard(u, v, w=None)` (SciPy 1.18.1 behavior).
- `u` and `v` may hold booleans or numbers; numbers are read as `x !== 0`, weighted inputs multiply through, and when no position has a nonzero value in either vector the result is `0`.
- The value is `num / den` with `num` the weight of one-sided mismatches and `den` the weight of positions where at least one side is true; identical vectors therefore score `0`.

## Examples

### Basic Examples

```ts
jaccard([1, 0, 1], [1, 1, 0]); // => 0.6666666666666666
jaccard([1, 1], [1, 1]); // => 0
```

## See Also

[`dice`](../a-h/dice.md) weighs the single-count of disagreements and [`hamming`](../a-h/hamming.md) counts outright disagreement.
