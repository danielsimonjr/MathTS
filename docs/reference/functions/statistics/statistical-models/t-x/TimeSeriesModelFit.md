# TimeSeriesModelFit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mathematica-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mathematica-models.ts)

**Surfaces:** functions export

**Usage**

```ts
TimeSeriesModelFit(seriesInput: ScientificVector, options?: TimeSeriesModelFitOptions): TimeSeriesModelFitObject
```

**See Also:** [`DecisionTreeModel`](../d-e/DecisionTreeModel.md) · [`EstimatedVariogramModel`](../d-e/EstimatedVariogramModel.md) · [`ExponentialModel`](../d-e/ExponentialModel.md) · [`FittedModel`](../f/FittedModel.md) · [`FormulaModel`](../f/FormulaModel.md) · [`KernelModelFit`](../g-k/KernelModelFit.md) · [`LocalModelFit`](../l/LocalModelFit.md) · [`LogModel`](../l/LogModel.md)
<!-- END GENERATED -->

Automatic ARIMA-class identification and fit for a series.

## Details

- `TimeSeriesModelFit(seriesInput, options?)` takes a numeric series and identifies the best AR/MA/ARIMA order over `options` (candidate orders, criterion `aic`/`bic`), returning the `TimeSeriesModelFitObject` with `order` (`[p, d, q]`), the fitted `ar` and `ma` coefficient vectors, `intercept`, `sigma2`, `logLikelihood`, `aic`, `bic`, `residuals`, `fittedValues`, and the `forecast(steps)` and `predict` readers.

## Examples

### Basic Examples

```ts
const m = TimeSeriesModelFit([1, 2, 3, 4, 5, 6, 7, 8, 9], {});
[m.kind, m.order]; // => ['TimeSeriesModelFit', [1, 0, 0]]
```

## See Also

[`TimeSeriesForecast`](TimeSeriesForecast.md) runs the plain AR(1) forecast without model selection.
