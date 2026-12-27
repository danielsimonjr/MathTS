# supsmooth

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-smoothing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-smoothing.ts)

**Surfaces:** functions export

**Usage**

```ts
supsmooth(vx: SmoothNumericSeq, vy: SmoothNumericSeq, opts?: SupSmoothOptions): number[]
```

**See Also:** [`DesignMatrix`](../d-e/DesignMatrix.md) · [`HistogramPointDensity`](../g-k/HistogramPointDensity.md) · [`MeanShift`](../m-o/MeanShift.md) · [`NearestNeighborG`](../m-o/NearestNeighborG.md) · [`PairCorrelationG`](../p-r/PairCorrelationG.md) · [`SmoothPointDensity`](SmoothPointDensity.md) · [`SpatialEstimate`](SpatialEstimate.md) · [`SpatialEstimatorFunction`](SpatialEstimatorFunction.md)
<!-- END GENERATED -->

Friedman super-smoother over paired data.

## Details

- `supsmooth(vx, vy, opts?)` returns the locally cross-validated linear smoothing of `vy` at every `x` of `vx` (each point's running linear fit, `opts` carrying the span settings of `SupSmoothOptions`).

## Examples

### Basic Examples

```ts
const r = supsmooth([1, 2, 3, 4], [2, 4, 6, 8]);
Math.round(r[1] * 1e12) / 1e12; // => 4
```

## See Also

[`ksmooth`](../g-k/ksmooth.md) fixes the bandwidth by hand.
