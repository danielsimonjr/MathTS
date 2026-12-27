# sokalsneath

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/distance-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/distance-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
sokalsneath(u: BooleanOrNumericVector, v: BooleanOrNumericVector, w?: DistanceVector): number
```

**See Also:** [`braycurtis`](../a-h/braycurtis.md) · [`canberra`](../a-h/canberra.md) · [`cdist`](../a-h/cdist.md) · [`correlation`](../a-h/correlation.md) · [`cosine`](../a-h/cosine.md) · [`dice`](../a-h/dice.md) · [`directedHausdorff`](../a-h/directedHausdorff.md) · [`hamming`](../a-h/hamming.md)
<!-- END GENERATED -->

Sokal-Sneath dissimilarity `2 * (c_TF + c_FT) / (c_TT + 2 * (c_TF + c_FT))`.

## Details

- `sokalsneath(u, v, w?)` matches `scipy.spatial.distance.sokalsneath(u, v, w=None)`.
- `u` and `v` may hold booleans or numbers; numbers are read as `x !== 0`, and weighted inputs multiply through the contingency totals.
- Only jointly-true positions soften the doubled mismatch count. When both vectors are entirely false there is no joint count and the call throws `RangeError`.

## Examples

### Basic Examples

```ts
sokalsneath([1, 0, 1, 1], [1, 1, 0, 1]); // => 0.6666666666666666
```

## See Also

[`rogerstanimoto`](../r-y/rogerstanimoto.md) keeps the jointly-false positions in the denominator.
