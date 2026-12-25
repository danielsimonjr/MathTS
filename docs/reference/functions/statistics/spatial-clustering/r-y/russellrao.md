# russellrao

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/distance-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/distance-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
russellrao(u: BooleanOrNumericVector, v: BooleanOrNumericVector, w?: DistanceVector): number
```

**See Also:** [`braycurtis`](../a-h/braycurtis.md) · [`canberra`](../a-h/canberra.md) · [`cdist`](../a-h/cdist.md) · [`correlation`](../a-h/correlation.md) · [`cosine`](../a-h/cosine.md) · [`dice`](../a-h/dice.md) · [`directedHausdorff`](../a-h/directedHausdorff.md) · [`hamming`](../a-h/hamming.md)
<!-- END GENERATED -->

Russell-Rao dissimilarity `(n - c_TT) / n`: the proportion of positions that are not jointly true.

## Details

- `russellrao(u, v, w?)` matches `scipy.spatial.distance.russellrao(u, v, w=None)`.
- `u` and `v` may hold booleans or numbers; numbers are read as `x !== 0`; with weights, totals and joint counts multiply through the weights.
- Identical all-true vectors score `0`; identical all-false vectors score `1`, because only jointly-true positions are discounted.

## Examples

### Basic Examples

```ts
russellrao([1, 0, 1, 1], [1, 1, 0, 1]); // => 0.5
russellrao([1, 1], [1, 1]); // => 0
```

## See Also

[`rogerstanimoto`](../r-y/rogerstanimoto.md) and [`yule`](../r-y/yule.md) are the other contingency measures that keep the jointly-false positions.
