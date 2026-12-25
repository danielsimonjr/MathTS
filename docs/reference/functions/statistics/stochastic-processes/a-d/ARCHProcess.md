# ARCHProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/linear-timeseries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/linear-timeseries.ts)

**Surfaces:** functions export

**Usage**

```ts
ARCHProcess(kappa: number, alpha: readonly number[], init?: readonly number[]): ARCHProcessSpec
```

**See Also:** [`ARIMAProcess`](ARIMAProcess.md) · [`ARMAProcess`](ARMAProcess.md) · [`ARProcess`](ARProcess.md) · [`FARIMAProcess`](../e-h/FARIMAProcess.md) · [`GARCHProcess`](../e-h/GARCHProcess.md) · [`MAProcess`](../i-p/MAProcess.md) · [`SARIMAProcess`](../q-s/SARIMAProcess.md) · [`SARMAProcess`](../q-s/SARMAProcess.md)
<!-- END GENERATED -->

Spec object of an autoregressive conditionally heteroskedastic process.

## Details

- `ARCHProcess(kappa, alpha, init?)` builds the GARCH(0, p)-form process whose conditional variance at time `t` is `kappa + sum_j alpha[j] * eps^2_(t - 1 - j)`; `kappa >= 0` and the `alpha` entries are non-negative.
- The optional `init` pins fixed initial residuals, which makes the process non-stationary by the [`WeakStationarity`](../t-w/WeakStationarity.md) definition.
- The frozen spec is discrete-time with `mean`, `variance` and `covariance` functions and works with `RandomFunction`.

## Examples

### Basic Examples

```ts
const p = ARCHProcess(0.2, [0.8]);
[p.kappa, p.alpha[0]]; // => [0.2, 0.8]
```

## See Also

[`GARCHProcess`](../e-h/GARCHProcess.md) adds the lagged-variance terms, and [`WhiteNoiseProcess`](../t-w/WhiteNoiseProcess.md) is the constant-variance case.
