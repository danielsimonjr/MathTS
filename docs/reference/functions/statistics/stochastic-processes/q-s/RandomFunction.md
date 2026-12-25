# RandomFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/simulation-estimation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/simulation-estimation.ts)

**Surfaces:** functions export

**Usage**

```ts
RandomFunction(process: SpatialPointProcess, region: SpatialRegion, nConfigsOrOpts?: number | RandomFunctionOptions, opts?: RandomFunctionOptions): SpatialPointData | readonly SpatialPointData[]
RandomFunction(process: AnyStochasticProcess, timeSpec: TimeRangeSpec, nPathsOrOpts?: number | RandomFunctionOptions, opts?: RandomFunctionOptions): TimeSeriesData<number> | EventSeriesData<number> | TemporalData<number>
```

**See Also:** [`EstimatedProcess`](../e-h/EstimatedProcess.md) · [`FindProcessParameters`](../e-h/FindProcessParameters.md) · [`KalmanFilter`](../i-p/KalmanFilter.md) · [`ProcessParameterAssumptions`](../i-p/ProcessParameterAssumptions.md) · [`ProcessParameterQ`](../i-p/ProcessParameterQ.md)
<!-- END GENERATED -->

Simulates sample paths of a process or point process with a seed.

## Details

- `RandomFunction(process, timeSpec, nPathsOrOpts?, opts?)` takes a stochastic process and a time spec — a count `n` (discrete steps) or a `[tMin, tMax]` or `[tMin, tMax, dt]` range — and returns frozen series data of the matching kind (`TimeSeries`, `EventSeries` or a `TemporalData` ensemble when several paths are simulated).
- `RandomFunction(process, region, ...)` on a spatial point process instead samples configurations inside the region and returns `SpatialPointData`.
- `opts` (or the number `nPaths`) selects the number of paths (`paths`, default `1`), the SDE method for diffusion processes (`'exact'`, `'euler'`, `'milstein'`, `'heun'`), MCMC steps for Gibbs point processes, and the deterministic `seed`.

## Examples

### Basic Examples

```ts
RandomFunction(WhiteNoiseProcess(1), 5, { seed: 1 }).values.length; // => 6
RandomFunction(WhiteNoiseProcess(1), [0, 2, 1], { seed: 1 }).kind; // => 'TimeSeries'
```

## See Also

[`FindProcessParameters`](../e-h/FindProcessParameters.md) fits a process to such a path.
