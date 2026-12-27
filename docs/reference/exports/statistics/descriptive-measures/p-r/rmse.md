# rmse

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
rmse(forecast: NumericSequence, actual: NumericSequence, opts?: ErrorMetricOptions): number
```

**See Also:** [`AugmentedSymmetricPolynomial`](../_-c/AugmentedSymmetricPolynomial.md) · [`BiweightLocation`](../_-c/BiweightLocation.md) · [`BiweightMidvariance`](../_-c/BiweightMidvariance.md) · [`Counts`](../_-c/Counts.md) · [`Cumulant`](../_-c/Cumulant.md) · [`MinMax`](../m-o/MinMax.md) · [`RootMeanSquare`](RootMeanSquare.md) · [`bayes_mvs`](../_-c/bayes_mvs.md)
<!-- END GENERATED -->

Root-mean-square error of a forecast against actuals (`rmse(F, A)` parity).

## Details

- Computes `sqrt(mean((F − A)²))` with the same overflow-safe scaling as [`rms`](rms.md).
- `weights` must be non-negative, of the input length, and sum to a positive number; the weighted form divides by the weight sum.
- `nanFlag` defaults to `'includenan'`; `'omitnan'` skips pairs whose difference or weight is NaN.
- The inputs must be non-empty and of equal length.

## Examples

### Basic Examples

```ts
rmse([1, 2, 3], [2, 2, 2]); // => 0.816496580927726
rmse([1, 2, 3], [2, 2, 2], { weights: [1, 1, 2] }); // => 0.8660254037844386
```

## See Also

[`mape`](../m-o/mape.md) is the relative error form, and [`rms`](rms.md) the single-series level.
