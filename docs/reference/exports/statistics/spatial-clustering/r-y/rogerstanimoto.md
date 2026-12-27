# rogerstanimoto

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/distance-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/distance-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
rogerstanimoto(u: BooleanOrNumericVector, v: BooleanOrNumericVector, w?: DistanceVector): number
```

**See Also:** [`braycurtis`](../a-h/braycurtis.md) · [`canberra`](../a-h/canberra.md) · [`cdist`](../a-h/cdist.md) · [`correlation`](../a-h/correlation.md) · [`cosine`](../a-h/cosine.md) · [`dice`](../a-h/dice.md) · [`directedHausdorff`](../a-h/directedHausdorff.md) · [`hamming`](../a-h/hamming.md)
<!-- END GENERATED -->

Rogers-Tanimoto dissimilarity `2 * (c_TF + c_FT) / (c_TT + c_FF + 2 * (c_TF + c_FT))`.

## Details

- `rogerstanimoto(u, v, w?)` matches `scipy.spatial.distance.rogerstanimoto(u, v, w=None)`.
- `u` and `v` may hold booleans or numbers; numbers are read as `x !== 0`, and weighted inputs multiply through the contingency totals.
- Identical vectors score `0`; the mismatched positions count double against both the matching positions and the jointly-false positions.

## Examples

### Basic Examples

```ts
rogerstanimoto([1, 0, 1, 1], [1, 1, 0, 1]); // => 0.6666666666666666
```

## See Also

[`sokalsneath`](../r-y/sokalsneath.md) drops the jointly-false positions from the denominator, and [`dice`](../a-h/dice.md) doubles the joint count instead.
