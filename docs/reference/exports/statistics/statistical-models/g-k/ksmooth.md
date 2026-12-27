# ksmooth

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-smoothing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-smoothing.ts)

**Surfaces:** functions export

**Usage**

```ts
ksmooth(vx: SmoothNumericSeq, vy: SmoothNumericSeq, bandwidth: number, opts?: KSmoothOptions): number[]
```

**See Also:** [`DesignMatrix`](../d-e/DesignMatrix.md) · [`HistogramPointDensity`](HistogramPointDensity.md) · [`MeanShift`](../m-o/MeanShift.md) · [`NearestNeighborG`](../m-o/NearestNeighborG.md) · [`PairCorrelationG`](../p-r/PairCorrelationG.md) · [`SmoothPointDensity`](../s/SmoothPointDensity.md) · [`SpatialEstimate`](../s/SpatialEstimate.md) · [`SpatialEstimatorFunction`](../s/SpatialEstimatorFunction.md)
<!-- END GENERATED -->

R-shaped kernel smoothing over paired data.

## Details

- `ksmooth(vx, vy, bandwidth, opts?)` returns the kernel-smoothed values `R`-style at each `x` of `vx`: the weighted mean of the `y` values with the kernel of `opts.kernel` (default `'normal'`) and the given `bandwidth` (of `opts Kernel`).

## Examples

### Basic Examples

```ts
const r = ksmooth([1, 2, 3, 4], [2, 4, 6, 8], 1);
[Math.round(r[0] * 1e12) / 1e12, Math.round(r[2] * 1e12) / 1e12]; // => [2.050553645861, 5.999998280492]
```

## See Also

[`supsmooth`](../s/supsmooth.md) picks the bandwidth automatically, and [`predict`](../p-r/predict.md) evaluates a smooth.
