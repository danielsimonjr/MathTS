# dice

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/distance-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/distance-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
dice(u: BooleanOrNumericVector, v: BooleanOrNumericVector, w?: DistanceVector): number
```

**See Also:** [`braycurtis`](braycurtis.md) · [`canberra`](canberra.md) · [`cdist`](cdist.md) · [`correlation`](correlation.md) · [`cosine`](cosine.md) · [`directedHausdorff`](directedHausdorff.md) · [`hamming`](hamming.md) · [`isValidDm`](../i-p/isValidDm.md)
<!-- END GENERATED -->

Dice dissimilarity of two boolean vectors: `(c_TF + c_FT) / (2 * c_TT + c_TF + c_FT)`.

## Details

- `dice(u, v, w?)` matches `scipy.spatial.distance.dice(u, v, w=None)`.
- `u` and `v` may hold booleans or numbers; numbers are read as `x !== 0`, and weighted non-boolean inputs are multiplied out as in SciPy.
- `c_TT` counts the positions where both are true and `c_TF`, `c_FT` the positions where exactly one is true. When both vectors are entirely false the denominator is zero and the result is `NaN`.

## Examples

### Basic Examples

```ts
dice([1, 0, 1, 1], [1, 1, 0, 1]); // => 0.3333333333333333
dice([1, 1], [1, 1]); // => 0
```

## See Also

[`rogerstanimoto`](../r-y/rogerstanimoto.md), [`sokalsneath`](../r-y/sokalsneath.md) and [`yule`](../r-y/yule.md) are the other contingency measures of this category.
