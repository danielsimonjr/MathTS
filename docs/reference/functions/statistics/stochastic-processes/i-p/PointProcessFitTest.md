# PointProcessFitTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/point-processes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/point-processes.ts)

**Surfaces:** functions export

**Usage**

```ts
PointProcessFitTest(pointsInput: readonly (readonly number[])[] | SpatialPointData, process?: SpatialPointProcess, opts?: PointProcessFitTestOptions): PointProcessFitTestResult
PointProcessFitTest(pointsInput: readonly (readonly number[])[] | SpatialPointData, process: SpatialPointProcess | undefined, propertyOrOpts: string | PointProcessFitTestOptions | undefined): unknown
```

**See Also:** [`BinomialPointProcess`](../a-d/BinomialPointProcess.md) · [`CauchyPointProcess`](../a-d/CauchyPointProcess.md) · [`DiggleGatesPointProcess`](../a-d/DiggleGatesPointProcess.md) · [`DiggleGrattonPointProcess`](../a-d/DiggleGrattonPointProcess.md) · [`EstimatedPointProcess`](../e-h/EstimatedPointProcess.md) · [`FindPointProcessParameters`](../e-h/FindPointProcessParameters.md) · [`GibbsPointProcess`](../e-h/GibbsPointProcess.md) · [`HardcorePointProcess`](../e-h/HardcorePointProcess.md)
<!-- END GENERATED -->

Tests whether point data is consistent with a candidate point process.

## Details

- `PointProcessFitTest(pointsInput, process?, opts?)` normalizes the input (an array of points or `SpatialPointData`, with `opts.region` when needed) and compares it against `process` (default: the Poisson process of the point-count intensity).
- Three statistics are computed: the Clark-Evans nearest-neighbor test (its `z` statistic and two-sided normal p-value), the quadrat chi-square dispersion test (with `opts.gridDivisions`), and the maximum deviation of Besag's L from the process ripley K judged by a Monte Carlo envelope test over `opts.simulations` simulations (default `39`) with `opts.seed`.
- `opts.method` forces one of `'ClarkEvans'`, `'Quadrat'`, `'RipleyK'` (the default picks Clark-Evans for Poisson and binomial nulls, RipleyK otherwise); `opts.alpha` (default `0.05`) feeds the decision.
- The result carries `method`, `statistic`, `pValue`, `accepted`, the null `process`, and the per-test sub-results; the property form `PointProcessFitTest(input, process, 'pValue')` reads a single entry.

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
PointProcessFitTest(data.points).method; // => 'ClarkEvans'
```

## See Also

[`FindPointProcessParameters`](../e-h/FindPointProcessParameters.md) fits instead of tests.
