# ljungBox

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/timeseries-diagnostics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/timeseries-diagnostics.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ljungBox(samples: ScientificVector, lags: number): LjungBoxResult
```

**See Also:** [`adfuller`](../a-c/adfuller.md) · [`durbinWatson`](../d-e/durbinWatson.md) · [`pacf`](../p-r/pacf.md)
<!-- END GENERATED -->

Ljung-Box portmanteau test for autocorrelation up to a lag.

## Details

- `ljungBox(x, lags)` returns `{ statistic, pValue }` with `Q = n(n+2) * Sum ρ_k^2 / (n-k)` over `k = 1..lags` and `pValue = chiSquaredSF(Q, lags)`, matching `statsmodels acorr_ljungbox`.
- `lags` must satisfy `1 <= lags < n`; anything else throws an `Error` naming the range.

## Examples

### Basic Examples

```ts
ljungBox([1, 2, 3, 2, 1, 2, 3, 2, 1, 2, 3, 2], 3); // => { statistic: 11.666666666666666, pValue: 0.00861677849792325 }
```

## See Also

[`durbinWatson`](../d-e/durbinWatson.md) is the order-1 summary of the same residuals; [`adfuller`](../a-c/adfuller.md) tests the level series for a unit root.
