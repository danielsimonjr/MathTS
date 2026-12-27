# kurtosis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/moments.ts)

**Surfaces:** functions export

**Usage**

```ts
kurtosis(x: Vec | VectorMatrix, opts?: KurtosisOptions): number
```

**See Also:** [`centralMoment`](../_-c/centralMoment.md) · [`moment`](../m-o/moment.md) · [`rankdata`](../p-r/rankdata.md) · [`skewness`](../s/skewness.md)
<!-- END GENERATED -->

Kurtosis of a sample: excess (Fisher) by default.

## Details

- `{ fisher: false }` returns Pearson's kurtosis (normal = 3) instead of the excess (normal = 0).
- The population estimator is the default (SciPy `bias = true`); `{ bias: false }` applies the sample correction.
- `nanPolicy` / `{ skipNaN }` / `skipna` follow the SciPy policies; a constant input throws.

## Examples

### Basic Examples

```ts
kurtosis([1, 2, 3, 4, 5]); // => -1.3
kurtosis([1, 2, 3, 4, 5], { fisher: false }); // => 1.7
```

## See Also

[`skewness`](../s/skewness.md) is the third standardized moment, [`lmoment`](../i-l/lmoment.md) the rank-based analogue.
