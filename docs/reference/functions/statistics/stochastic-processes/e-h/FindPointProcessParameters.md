# FindPointProcessParameters

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/point-processes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/point-processes.ts)

**Surfaces:** functions export

**Usage**

```ts
FindPointProcessParameters(pointsInput: readonly (readonly number[])[] | SpatialPointData, processSpec: SpatialPointProcess | SpatialPointProcess['kind'], opts?: PointProcessEstimationOptions): FindPointProcessParametersResult
```

**See Also:** [`BinomialPointProcess`](../a-d/BinomialPointProcess.md) · [`CauchyPointProcess`](../a-d/CauchyPointProcess.md) · [`DiggleGatesPointProcess`](../a-d/DiggleGatesPointProcess.md) · [`DiggleGrattonPointProcess`](../a-d/DiggleGrattonPointProcess.md) · [`EstimatedPointProcess`](EstimatedPointProcess.md) · [`GibbsPointProcess`](GibbsPointProcess.md) · [`HardcorePointProcess`](HardcorePointProcess.md) · [`InhomogeneousPoissonPointProcess`](../i-p/InhomogeneousPoissonPointProcess.md)
<!-- END GENERATED -->

Estimates point-process parameters from data, with a full diagnostic report.

## Details

- `FindPointProcessParameters(pointsInput, processSpec, opts?)` returns a `{ kind, dimension, estimator, params, objective, region, process }` result: the estimated parameters, the objective value at them, the region the input was read against, and the fitted process object.
- `PoissonPointProcess` and `BinomialPointProcess` fit by maximum likelihood (`estimator: 'MaximumLikelihood'`), `HardcorePointProcess` by the minimum inter-point gap plus a free-volume pseudolikelihood, others by pseudolikelihood or minimum contrast as the kind allows and the estimator option requests.
- `opts` carries `region`, the estimator spec of [`PointProcessEstimator`](../i-p/PointProcessEstimator.md), and its `rMax` / `gridSize` / `numRadii` knobs.

## Examples

### Basic Examples

```ts
const data = RandomFunction(
  PoissonPointProcess(4),
  [
    [0, 1],
    [0, 1],
  ],
  { seed: 5 }
);
const r = FindPointProcessParameters(data.points, 'PoissonPointProcess');
[Math.round(r.params.mu * 1e10) / 1e10, r.estimator]; // => [30.6907526164, 'MaximumLikelihood']
```

## See Also

[`EstimatedPointProcess`](EstimatedPointProcess.md) returns only the process object.
