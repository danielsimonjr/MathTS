# adfuller

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/timeseries-diagnostics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/timeseries-diagnostics.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
adfuller(x: ScientificVector, maxlag?: number): AdfullerResult
```

**See Also:** [`durbinWatson`](../d-e/durbinWatson.md) · [`ljungBox`](../l/ljungBox.md) · [`pacf`](../p-r/pacf.md)
<!-- END GENERATED -->

Augmented Dickey-Fuller test for a unit root (constant-only regression).

## Details

- `adfuller(x)` regresses the first differences of `x` on `[1, x_(t-1), Delta x_(t-1), ..., Delta x_(t-maxlag)]` by OLS and takes the t-statistic of the lagged level.
- A negative statistic rejects the unit root. The `pValue` interpolates MacKinnon-style 1%/5%/10% critical values for the constant-only model, so it is indicative, not the exact response surface.
- The default `maxlag` is `floor(12 * (n/100)^0.25)`, clamped downward until the regression is well-posed; `usedLag` reports the count actually used.
- A series shorter than 4 entries, or one where every lag order is ill-posed, throws an `Error`.

## Examples

### Basic Examples

```ts
const r = adfuller([5, 3, 7, 4, 6, 8, 2, 9, 5, 7, 3, 8], 0);
r.usedLag; // => 0
r.statistic; // => -6.94384329135664
```

## See Also

[`durbinWatson`](../d-e/durbinWatson.md) scores the autocorrelation of the residuals of such a regression; [`ljungBox`](../l/ljungBox.md) tests it with a portmanteau statistic; [`pacf`](../p-r/pacf.md) reads the autocorrelation structure out of a series.
