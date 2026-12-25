# EstimatedPointProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/point-processes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/point-processes.ts)

**Surfaces:** functions export

**Usage**

```ts
EstimatedPointProcess(pointsInput: readonly (readonly number[])[] | SpatialPointData, processSpec: SpatialPointProcess | SpatialPointProcess['kind'], opts?: PointProcessEstimationOptions): SpatialPointProcess
```

**See Also:** [`BinomialPointProcess`](../a-d/BinomialPointProcess.md) · [`CauchyPointProcess`](../a-d/CauchyPointProcess.md) · [`DiggleGatesPointProcess`](../a-d/DiggleGatesPointProcess.md) · [`DiggleGrattonPointProcess`](../a-d/DiggleGrattonPointProcess.md) · [`FindPointProcessParameters`](FindPointProcessParameters.md) · [`GibbsPointProcess`](GibbsPointProcess.md) · [`HardcorePointProcess`](HardcorePointProcess.md) · [`InhomogeneousPoissonPointProcess`](../i-p/InhomogeneousPoissonPointProcess.md)
<!-- END GENERATED -->

Fits a spatial point process to point data.

## Details

- `EstimatedPointProcess(pointsInput, processSpec, opts?)` takes an array of points (`d`-element arrays) or `SpatialPointData` and a template process or its kind name, and returns the fitted frozen point process.
- Per kind the estimator differs: `PoissonPointProcess` and `BinomialPointProcess` fit by maximum likelihood (the intensity is `n / region.volume`), `HardcorePointProcess` by the smallest observed inter-point gap, Gibbs kinds by pairwise-approximate pseudolikelihood, and cluster kinds by the minimum-contrast method.
- `opts` carries the `region` (needed when the input is a bare point array), the [`PointProcessEstimator`](../i-p/PointProcessEstimator.md) spec and its knobs.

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
[
  EstimatedPointProcess(data.points, 'PoissonPointProcess').mu,
  EstimatedPointProcess(data.points, 'PoissonPointProcess').kind,
];
// => [30.69075261644699, 'PoissonPointProcess']
```

## See Also

[`FindPointProcessParameters`](FindPointProcessParameters.md) reports the same fit with diagnostics.
