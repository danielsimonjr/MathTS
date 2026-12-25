# TimeSeriesInvertibility

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/linear-timeseries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/linear-timeseries.ts)

**Surfaces:** functions export

**Usage**

```ts
TimeSeriesInvertibility(processOrMaCoeffs: LinearTimeSeriesProcess | readonly number[]): boolean
```

**See Also:** [`ARCHProcess`](../a-d/ARCHProcess.md) · [`ARIMAProcess`](../a-d/ARIMAProcess.md) · [`ARMAProcess`](../a-d/ARMAProcess.md) · [`ARProcess`](../a-d/ARProcess.md) · [`FARIMAProcess`](../e-h/FARIMAProcess.md) · [`GARCHProcess`](../e-h/GARCHProcess.md) · [`MAProcess`](../i-p/MAProcess.md) · [`SARIMAProcess`](../q-s/SARIMAProcess.md)
<!-- END GENERATED -->

Tests the invertibility of a linear time-series process or MA coefficient vector.

## Details

- `TimeSeriesInvertibility(processOrMaCoeffs)` returns `true` when every root of the moving-average polynomial `1 + b_1 B + ... + b_q B^q` lies outside the unit circle; the input is a linear time-series process (its `b` coefficients are read) or a bare coefficient vector.
- AR, ARCH, GARCH and white-noise processes are always invertible (`true`), since their MA polynomial is trivial.

## Examples

### Basic Examples

```ts
TimeSeriesInvertibility(MAProcess([0.5], 1)); // => true
TimeSeriesInvertibility(MAProcess([2], 1)); // => false
TimeSeriesInvertibility([0.5]); // => true
```

## See Also

[`ToInvertibleTimeSeries`](ToInvertibleTimeSeries.md) returns the invertible representative.
