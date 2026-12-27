# yule

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/distance-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/distance-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
yule(u: BooleanOrNumericVector, v: BooleanOrNumericVector, w?: DistanceVector): number
```

**See Also:** [`braycurtis`](../a-h/braycurtis.md) · [`canberra`](../a-h/canberra.md) · [`cdist`](../a-h/cdist.md) · [`correlation`](../a-h/correlation.md) · [`cosine`](../a-h/cosine.md) · [`dice`](../a-h/dice.md) · [`directedHausdorff`](../a-h/directedHausdorff.md) · [`hamming`](../a-h/hamming.md)
<!-- END GENERATED -->

Yule dissimilarity `2 * c_TF * c_FT / (c_TT * c_FF + c_TF * c_FT)` between two boolean vectors.

## Details

- `yule(u, v, w?)` matches `scipy.spatial.distance.yule(u, v, w=None)`.
- `u` and `v` may hold booleans or numbers; numbers are read as `x !== 0`, and weighted inputs multiply through the contingency totals.
- The value lies in `[0, 2]`. When no position has `u` true and `v` false, or the other way, the numerator is zero and the result is `0`.

## Examples

### Basic Examples

```ts
yule([1, 0, 0, 1], [0, 1, 1, 0]); // => 2
yule([1, 1, 0, 0], [1, 1, 1, 0]); // => 0
```

## See Also

[`rogerstanimoto`](../r-y/rogerstanimoto.md) and [`russellrao`](../r-y/russellrao.md) are the other contingency measures of this category.
