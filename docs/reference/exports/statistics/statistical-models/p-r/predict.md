# predict

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-smoothing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-smoothing.ts)

**Surfaces:** functions export

**Usage**

```ts
predict(v: SmoothNumericSeq, m: number, n: number): number[]
```

**See Also:** [`DesignMatrix`](../d-e/DesignMatrix.md) · [`HistogramPointDensity`](../g-k/HistogramPointDensity.md) · [`MeanShift`](../m-o/MeanShift.md) · [`NearestNeighborG`](../m-o/NearestNeighborG.md) · [`PairCorrelationG`](PairCorrelationG.md) · [`SmoothPointDensity`](../s/SmoothPointDensity.md) · [`SpatialEstimate`](../s/SpatialEstimate.md) · [`SpatialEstimatorFunction`](../s/SpatialEstimatorFunction.md)
<!-- END GENERATED -->

Extrapolates a smooth series one step forward.

## Details

- `predict(v, m, n)` returns the `m`-step-ahead predictions of the numeric series `v`, after differencing to order `n`; the default is the local linear (ARIMA-free) forecast used internally by the smoothing entry points.

## Examples

### Basic Examples

```ts
const r = predict([1, 2, 4, 8], 1, 1);
Math.round(r[0] * 1e12) / 1e12; // => 6.4
```

## See Also

[`TimeSeriesForecast`](../t-x/TimeSeriesForecast.md) is the model-based forecast of the same series.
