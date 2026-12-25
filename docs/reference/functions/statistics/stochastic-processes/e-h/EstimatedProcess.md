# EstimatedProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/simulation-estimation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/simulation-estimation.ts)

**Surfaces:** functions export

**Usage**

```ts
EstimatedProcess(data: SeriesInput<number>, processSpec: AnyStochasticProcess | AnyStochasticProcess['kind'], opts?: ProcessEstimationOptions): AnyStochasticProcess
```

**See Also:** [`FindProcessParameters`](FindProcessParameters.md) · [`KalmanFilter`](../i-p/KalmanFilter.md) · [`ProcessParameterAssumptions`](../i-p/ProcessParameterAssumptions.md) · [`ProcessParameterQ`](../i-p/ProcessParameterQ.md) · [`RandomFunction`](../q-s/RandomFunction.md)
<!-- END GENERATED -->

Fits a stochastic process of a given kind or spec to data.

## Details

- `EstimatedProcess(data, processSpec, opts?)` takes a series (value list, pair list, time series or event series) and a process spec or its kind name; it returns the fitted frozen process of the same kind with the estimated parameters.
- `opts` follows `ProcessEstimationOptions` (estimation variants and seeds); for a `WhiteNoiseProcess` the innovation variance is the sample variance of the data, as the example shows.
- Use [`FindProcessParameters`](FindProcessParameters.md) when the result object with diagnostics and log-likelihoods is needed instead of the bare process.

## Examples

### Basic Examples

```ts
EstimatedProcess([1, 0.5, -0.4, 0.6, -0.2], 'WhiteNoiseProcess').v; // => 0.362
```

## See Also

[`FindProcessParameters`](FindProcessParameters.md) reports the diagnostics of the same fit.
