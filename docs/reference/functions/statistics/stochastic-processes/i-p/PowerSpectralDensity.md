# PowerSpectralDensity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/time-series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/time-series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
PowerSpectralDensity(source: SpectralProcess | SeriesInput<number>, omega: number, opts?: PowerSpectralDensityOptions): number
PowerSpectralDensity(source: SpectralProcess | SeriesInput<number>, omega: readonly number[], opts?: PowerSpectralDensityOptions): number[]
```

**See Also:** [`AdjustTimeSeriesForecast`](../a-d/AdjustTimeSeriesForecast.md) · [`CastColumns`](../a-d/CastColumns.md) · [`Databin`](../a-d/Databin.md) · [`EventSeriesAccumulate`](../e-h/EventSeriesAccumulate.md) · [`EventSeriesLookup`](../e-h/EventSeriesLookup.md) · [`EventSeriesQ`](../e-h/EventSeriesQ.md) · [`FindAstroEvent`](../e-h/FindAstroEvent.md) · [`HolidayCalendar`](../e-h/HolidayCalendar.md)
<!-- END GENERATED -->

Power spectral density of a process or series.

## Details

- `PowerSpectralDensity(source, omega, opts?)` computes the spectral density at frequency `omega` (a number, or a list for a vector result); the source is a stochastic process whose analytic spectrum is known (white noise, AR, ARMA, ...) or a numeric series (the periodogram estimate, with `opts.window` and `opts.nfft`).

## Examples

### Basic Examples

```ts
Math.round(PowerSpectralDensity(WhiteNoiseProcess(1), 1) * 1e8) / 1e8; // => 0.15915494
```

## See Also

[`WhiteNoiseProcess`](../t-w/WhiteNoiseProcess.md) has the exact constant spectrum.
