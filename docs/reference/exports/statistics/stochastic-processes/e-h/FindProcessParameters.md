# FindProcessParameters

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/simulation-estimation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/simulation-estimation.ts)

**Surfaces:** functions export

**Usage**

```ts
FindProcessParameters(data: SeriesInput<number>, processSpec: AnyStochasticProcess | AnyStochasticProcess['kind'], opts?: ProcessEstimationOptions): FindProcessParametersResult
```

**See Also:** [`EstimatedProcess`](EstimatedProcess.md) · [`KalmanFilter`](../i-p/KalmanFilter.md) · [`ProcessParameterAssumptions`](../i-p/ProcessParameterAssumptions.md) · [`ProcessParameterQ`](../i-p/ProcessParameterQ.md) · [`RandomFunction`](../q-s/RandomFunction.md)
<!-- END GENERATED -->

Estimates process parameters from data, with a full diagnostic report.

## Details

- `FindProcessParameters(data, processSpec, opts?)` fits the process of the given spec or kind name to a series and returns a `FindProcessParametersResult` whose `process` entry is the fitted frozen process.
- The estimation runs per process kind: for a `WhiteNoiseProcess` the innovation variance is the sample variance of the data, and linear time-series processes estimate coefficients and variance from the series.
- Use [`EstimatedProcess`](EstimatedProcess.md) when only the fitted process object is needed.

## Examples

### Basic Examples

```ts
FindProcessParameters([1, 0.5, -0.4, 0.6, -0.2, 0.1], 'WhiteNoiseProcess').process.kind; // => 'WhiteNoiseProcess'
```

## See Also

[`EstimatedProcess`](EstimatedProcess.md) returns only the process, and [`ProcessParameterQ`](../i-p/ProcessParameterQ.md) checks spec validity.
