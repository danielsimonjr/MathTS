# ARMAProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/linear-timeseries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/linear-timeseries.ts)

**Surfaces:** functions export

**Usage**

```ts
ARMAProcess(a: readonly number[], b: readonly number[], v: number, init?: readonly number[]): ARMAProcessSpec
ARMAProcess(c: number, a: readonly number[], b: readonly number[], v: number, init?: readonly number[]): ARMAProcessSpec
```

**See Also:** [`ARCHProcess`](ARCHProcess.md) · [`ARIMAProcess`](ARIMAProcess.md) · [`ARProcess`](ARProcess.md) · [`FARIMAProcess`](../e-h/FARIMAProcess.md) · [`GARCHProcess`](../e-h/GARCHProcess.md) · [`MAProcess`](../i-p/MAProcess.md) · [`SARIMAProcess`](../q-s/SARIMAProcess.md) · [`SARMAProcess`](../q-s/SARMAProcess.md)
<!-- END GENERATED -->

Spec object of an autoregressive moving-average process.

## Details

- `ARMAProcess(a, b, v, init?)` or `ARMAProcess(c, a, b, v, init?)` builds the process with AR coefficients `a`, MA coefficients `b`, innovation variance `v > 0`, and constant `c` (default `0`).
- The optional `init` pins fixed initial values, which makes the process non-stationary by the [`WeakStationarity`](../t-w/WeakStationarity.md) definition.
- The frozen spec is discrete-time with `mean`, `variance` and `covariance` functions.

## Examples

### Basic Examples

```ts
const p = ARMAProcess(1, [0.5], [0.3], 1);
[p.a[0], p.b[0]]; // => [0.5, 0.3]
```

## See Also

[`ARProcess`](ARProcess.md) and [`MAProcess`](../i-p/MAProcess.md) are the single-component cases; [`TimeSeriesInvertibility`](../t-w/TimeSeriesInvertibility.md) tests the MA polynomial.
