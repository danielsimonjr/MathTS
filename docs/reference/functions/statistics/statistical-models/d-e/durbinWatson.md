# durbinWatson

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/timeseries-diagnostics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/timeseries-diagnostics.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
durbinWatson(residuals: ScientificVector): number
```

**See Also:** [`adfuller`](../a-c/adfuller.md) · [`ljungBox`](../l/ljungBox.md) · [`pacf`](../p-r/pacf.md)
<!-- END GENERATED -->

Durbin-Watson statistic of residual autocorrelation.

## Details

- `durbinWatson(e)` returns `Σ_(t=2)^n (e_t - e_(t-1))^2 / Σ e_t^2`. The value lies in `(0, 4)`: about `2` means no autocorrelation, below `2` positive, above `2` negative.
- Fewer than 2 residuals, or zero-variance residuals, throw an `Error`.

## Examples

### Basic Examples

```ts
durbinWatson([1, 1, 1, 2, 2, 2]); // => 0.06666666666666667
durbinWatson([1, -1, 1, -1]); // => 3
```

## See Also

[`ljungBox`](../l/ljungBox.md) tests the same autocorrelation with a chi-squared statistic; [`adfuller`](../a-c/adfuller.md) runs the unit-root test on the level series.
