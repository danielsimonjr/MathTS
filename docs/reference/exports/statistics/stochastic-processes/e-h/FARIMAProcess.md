# FARIMAProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/linear-timeseries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/linear-timeseries.ts)

**Surfaces:** functions export

**Usage**

```ts
FARIMAProcess(a: readonly number[], d: number, b: readonly number[], v: number, init?: readonly number[]): FARIMAProcessSpec
FARIMAProcess(c: number, a: readonly number[], d: number, b: readonly number[], v: number, init?: readonly number[]): FARIMAProcessSpec
```

**See Also:** [`ARCHProcess`](../a-d/ARCHProcess.md) · [`ARIMAProcess`](../a-d/ARIMAProcess.md) · [`ARMAProcess`](../a-d/ARMAProcess.md) · [`ARProcess`](../a-d/ARProcess.md) · [`GARCHProcess`](GARCHProcess.md) · [`MAProcess`](../i-p/MAProcess.md) · [`SARIMAProcess`](../q-s/SARIMAProcess.md) · [`SARMAProcess`](../q-s/SARMAProcess.md)
<!-- END GENERATED -->

Spec object of a fractionally integrated ARMA process.

## Details

- `FARIMAProcess(a, d, b, v, init?)` or `FARIMAProcess(c, a, d, b, v, init?)` builds the process whose fractional integration order `d` can be any real number; a `d <= -1/2` has no invertible representation ([`ToInvertibleTimeSeries`](../t-w/ToInvertibleTimeSeries.md) throws for it).
- `a`, `b` are the AR and MA coefficient vectors, `v > 0` the innovation variance, and `c` the constant (default `0`); `init` pins fixed initial values.
- The frozen spec is discrete-time with long-memory covariance over lags.

## Examples

### Basic Examples

```ts
FARIMAProcess(1, [0.4], 0.3, [0.2], 1).d; // => 0.3
```

## See Also

[`ARIMAProcess`](../a-d/ARIMAProcess.md) is the integer-order case, and [`WeakStationarity`](../t-w/WeakStationarity.md) reads the same parameters.
