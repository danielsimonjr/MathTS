# KalmanFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/simulation-estimation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/simulation-estimation.ts)

**Surfaces:** functions export

**Usage**

```ts
KalmanFilter(modelInput: KalmanStateSpaceModel | LinearTimeSeriesProcess, measurements: readonly (number | readonly number[])[] | SeriesInput<number>, opts?: KalmanFilterOptions): KalmanFilterResult
```

**See Also:** [`EstimatedProcess`](../e-h/EstimatedProcess.md) · [`FindProcessParameters`](../e-h/FindProcessParameters.md) · [`ProcessParameterAssumptions`](ProcessParameterAssumptions.md) · [`ProcessParameterQ`](ProcessParameterQ.md) · [`RandomFunction`](../q-s/RandomFunction.md)
<!-- END GENERATED -->

Linear-Gaussian Kalman filter, optionally with Rauch-Tung-Striebel smoothing.

## Details

- `KalmanFilter(modelInput, measurements, opts?)` runs the filter over a `KalmanStateSpaceModel` (scalar or matrix entries for `A`, optional `B`, `C`, optional `D`, `Q`, `R`) or over a linear time-series process converted to its state-space form.
- `measurements` is a list of scalars or row vectors (or a series input); `opts` carries `smooth` (default `true`), `initialState`, `initialCovariance` and noise-level variants.
- The result is the `KalmanFilterResult` with `filteredStates`, `filteredCovariances`, `predictedStates`, `predictedCovariances`, `innovations`, `innovationCovariances`, `kalmanGains`, the exact Gaussian `logLikelihood` and, unless `smooth` is `false`, the RTS `smoothedStates` and `smoothedCovariances`.

## Examples

### Basic Examples

```ts
const kf = KalmanFilter(ARProcess([0.9], 0.1), [1, 1.2, 0.9, 1.1]);
kf.filteredStates.length; // => 4
kf.logLikelihood; // => -1.8834495502446027
```

## See Also

[`ARProcess`](../a-d/ARProcess.md) is a typical state-space input; [`RandomFunction`](../q-s/RandomFunction.md) simulates the measurements.
