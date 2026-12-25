# ToInvertibleTimeSeries

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/stationarity.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/stationarity.ts)

**Surfaces:** functions export

**Usage**

```ts
ToInvertibleTimeSeries<P extends LinearTimeSeriesProcess>(process: P): P
```

**See Also:** [`WeakStationarity`](WeakStationarity.md)
<!-- END GENERATED -->

The invertible process with the same mean and covariance as a linear time-series process.

## Details

- `ToInvertibleTimeSeries(process)` moves every root of the moving-average polynomial that lies inside the unit circle to its reflection outside it and rescales the innovation variance by `|w|^2` per flipped root, so the spectrum stays the same.
- For a seasonal process the change applies to the nonseasonal and the seasonal polynomial. AR, ARCH, GARCH and white-noise processes are always invertible and returned as they are.
- A root exactly on the unit circle (or a FARIMA order `d <= -1/2`) has no invertible representation and throws `RangeError`; an already-invertible process is returned unchanged.
- The input is an MA, ARMA, ARIMA, SARMA, SARIMA, FARIMA, AR, ARCH, GARCH or white-noise process; anything else throws `TypeError`.

## Examples

### Basic Examples

```ts
const p = ToInvertibleTimeSeries(MAProcess([2], 1));
[p.b[0], p.v]; // => [0.5, 4]
```

## See Also

[`WeakStationarity`](WeakStationarity.md) tests the moment conditions of the same process family.
