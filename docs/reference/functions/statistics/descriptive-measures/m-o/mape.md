# mape

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
mape(forecast: NumericSequence, actual: NumericSequence, opts?: ErrorMetricOptions): number
```

**See Also:** [`AugmentedSymmetricPolynomial`](../a-c/AugmentedSymmetricPolynomial.md) · [`BiweightLocation`](../a-c/BiweightLocation.md) · [`BiweightMidvariance`](../a-c/BiweightMidvariance.md) · [`Counts`](../a-c/Counts.md) · [`Cumulant`](../a-c/Cumulant.md) · [`MinMax`](MinMax.md) · [`RootMeanSquare`](../p-r/RootMeanSquare.md) · [`bayes_mvs`](../a-c/bayes_mvs.md)
<!-- END GENERATED -->

Mean absolute percentage error of a forecast against actuals, in percent (`mape(F, A)` parity).

## Details

- Computes `100·mean(|F − A|/|A|)`.
- `zeroAction` is `'inf'` (the MATLAB default: a zero actual gives `Infinity`, or NaN when the forecast is also 0) or `'omit'` to skip zero actuals.
- `weights` must be non-negative and sum to a positive number; `nanFlag` defaults to `'includenan'`.
- The inputs must be non-empty and of equal length.

## Examples

### Basic Examples

```ts
mape([110, 100], [100, 100]); // => 5
```

## See Also

[`rmse`](../p-r/rmse.md) penalizes large misses instead of relative ones.
