# PointProcessEstimator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/point-processes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/point-processes.ts)

**Surfaces:** functions export

**Usage**

```ts
PointProcessEstimator(method?: PointProcessEstimatorMethod, opts?: { readonly rMax?: number; readonly gridSize?: number; readonly numRadii?: number; }): PointProcessEstimatorSpec
```

**See Also:** [`BinomialPointProcess`](../a-d/BinomialPointProcess.md) · [`CauchyPointProcess`](../a-d/CauchyPointProcess.md) · [`DiggleGatesPointProcess`](../a-d/DiggleGatesPointProcess.md) · [`DiggleGrattonPointProcess`](../a-d/DiggleGrattonPointProcess.md) · [`EstimatedPointProcess`](../e-h/EstimatedPointProcess.md) · [`FindPointProcessParameters`](../e-h/FindPointProcessParameters.md) · [`GibbsPointProcess`](../e-h/GibbsPointProcess.md) · [`HardcorePointProcess`](../e-h/HardcorePointProcess.md)
<!-- END GENERATED -->

Builds the estimator specification for point-process fitting.

## Details

- `PointProcessEstimator(method?, opts?)` creates the estimator spec consumed by [`EstimatedPointProcess`](../e-h/EstimatedPointProcess.md) and [`FindPointProcessParameters`](../e-h/FindPointProcessParameters.md).
- `method` is `'Automatic'` (default; each kind's natural estimator), `'MaximumLikelihood'`, `'PseudoLikelihood'` or `'MinimumContrast'` (with `rMax`, `gridSize` and `numRadii` knobs for the contrast method).
- The returned spec is frozen and carries `method` plus the given knobs.

## Examples

### Basic Examples

```ts
PointProcessEstimator('PseudoLikelihood').method; // => 'PseudoLikelihood'
PointProcessEstimator('Automatic', { numRadii: 20 }).numRadii; // => 20
```

## See Also

[`FindPointProcessParameters`](../e-h/FindPointProcessParameters.md) consumes the spec.
