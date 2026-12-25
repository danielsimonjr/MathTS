# ARProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/linear-timeseries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/linear-timeseries.ts)

**Surfaces:** functions export

**Usage**

```ts
ARProcess(a: readonly number[], v: number, init?: readonly number[]): ARProcessSpec
ARProcess(c: number, a: readonly number[], v: number, init?: readonly number[]): ARProcessSpec
```

**See Also:** [`ARCHProcess`](ARCHProcess.md) · [`ARIMAProcess`](ARIMAProcess.md) · [`ARMAProcess`](ARMAProcess.md) · [`FARIMAProcess`](../e-h/FARIMAProcess.md) · [`GARCHProcess`](../e-h/GARCHProcess.md) · [`MAProcess`](../i-p/MAProcess.md) · [`SARIMAProcess`](../q-s/SARIMAProcess.md) · [`SARMAProcess`](../q-s/SARMAProcess.md)
<!-- END GENERATED -->

Spec object of an autoregressive process.

## Details

- `ARProcess(a, v, init?)` or `ARProcess(c, a, v, init?)` builds the process `x_t = c + sum_j a[j] * x_(t - 1 - j) + eps_t` with innovation variance `v > 0` and constant `c` (default `0`).
- The optional `init` pins fixed initial values, which makes the process non-stationary by the [`WeakStationarity`](../t-w/WeakStationarity.md) definition.
- The frozen spec is discrete-time with `mean`, `variance` and `covariance` functions.

## Examples

### Basic Examples

```ts
const p = ARProcess([0.5], 1);
p.a[0]; // => 0.5
p.v; // => 1
ARProcess(2, [0.5], 1).c; // => 2
```

## See Also

[`ARMAProcess`](ARMAProcess.md) adds MA terms and [`GARCHProcess`](../e-h/GARCHProcess.md) models the variance.
