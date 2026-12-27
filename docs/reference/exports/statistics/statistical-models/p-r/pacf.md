# pacf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/timeseries-diagnostics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/timeseries-diagnostics.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
pacf(x: number[], nlags: number): number[]
pacf(a: VectorMatrix, nlags: number): OutputMatrix
```

**See Also:** [`adfuller`](../a-c/adfuller.md) · [`durbinWatson`](../d-e/durbinWatson.md) · [`ljungBox`](../l/ljungBox.md)
<!-- END GENERATED -->

Partial autocorrelation function up to `nlags` (inclusive).

## Details

- `pacf(x, nlags)` applies the Levinson-Durbin recursion to the biased autocorrelations of `x`, so `pacf[0] = 1` and the array has `nlags + 1` entries. The method matches `statsmodels pacf(..., method='ldb')`.
- The lag-1 entry is the ordinary lag-1 autocorrelation.

## Examples

### Basic Examples

```ts
pacf([1, 2, 3, 2, 1, 2, 3, 2, 1, 2, 3, 2], 3); // => [1, 0, -0.8333333333333333, 0]
```

## See Also

[`ljungBox`](../l/ljungBox.md) tests the autocorrelations the pacf reads; [`durbinWatson`](../d-e/durbinWatson.md) is the order-1 summary.
