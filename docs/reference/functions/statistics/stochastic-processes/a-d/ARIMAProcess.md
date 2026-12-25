# ARIMAProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/linear-timeseries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/linear-timeseries.ts)

**Surfaces:** functions export

**Usage**

```ts
ARIMAProcess(a: readonly number[], d: number, b: readonly number[], v: number, init?: readonly number[]): ARIMAProcessSpec
ARIMAProcess(c: number, a: readonly number[], d: number, b: readonly number[], v: number, init?: readonly number[]): ARIMAProcessSpec
```

**See Also:** [`ARCHProcess`](ARCHProcess.md) · [`ARMAProcess`](ARMAProcess.md) · [`ARProcess`](ARProcess.md) · [`FARIMAProcess`](../e-h/FARIMAProcess.md) · [`GARCHProcess`](../e-h/GARCHProcess.md) · [`MAProcess`](../i-p/MAProcess.md) · [`SARIMAProcess`](../q-s/SARIMAProcess.md) · [`SARMAProcess`](../q-s/SARMAProcess.md)
<!-- END GENERATED -->

Spec object of an autoregressive integrated moving-average process.

## Details

- `ARIMAProcess(a, d, b, v, init?)` or `ARIMAProcess(c, a, d, b, v, init?)` builds the process with AR coefficients `a`, integration order `d` (a non-negative integer), MA coefficients `b`, innovation variance `v > 0`, and constant `c` (default `0`).
- `init` pins fixed initial values, which makes the process non-stationary by the [`WeakStationarity`](../t-w/WeakStationarity.md) definition.
- The frozen spec is discrete-time with `mean`, `variance`, `covariance` and, for `d > 0`, nonstationary behavior fed to `RandomFunction`.

## Examples

### Basic Examples

```ts
const p = ARIMAProcess(1, [0.4], 1, [0.3], 1);
[p.d, p.b[0]]; // => [1, 0.3]
```

## See Also

[`ARMAProcess`](ARMAProcess.md) is the integrated order `0` case and [`SARIMAProcess`](../q-s/SARIMAProcess.md) adds the seasonal part.
