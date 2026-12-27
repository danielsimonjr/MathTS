# GARCHProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/linear-timeseries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/linear-timeseries.ts)

**Surfaces:** functions export

**Usage**

```ts
GARCHProcess(kappa: number, alpha: readonly number[], beta: readonly number[], init?: readonly number[]): GARCHProcessSpec
```

**See Also:** [`ARCHProcess`](../a-d/ARCHProcess.md) · [`ARIMAProcess`](../a-d/ARIMAProcess.md) · [`ARMAProcess`](../a-d/ARMAProcess.md) · [`ARProcess`](../a-d/ARProcess.md) · [`FARIMAProcess`](FARIMAProcess.md) · [`MAProcess`](../i-p/MAProcess.md) · [`SARIMAProcess`](../q-s/SARIMAProcess.md) · [`SARMAProcess`](../q-s/SARMAProcess.md)
<!-- END GENERATED -->

Spec object of a generalized autoregressive conditionally heteroskedastic process.

## Details

- `GARCHProcess(kappa, alpha, beta, init?)` builds the GARCH(p, q) process whose conditional variance at time `t` is `kappa + sum_j alpha[j] * eps^2_(t - 1 - j) + sum_k beta[k] * sigma^2_(t - 1 - k)`; `kappa >= 0`, the `alpha` and `beta` entries are non-negative, and `beta` may be empty.
- The optional `init` pins fixed initial residuals and variances, which makes the process non-stationary by the [`WeakStationarity`](../t-w/WeakStationarity.md) definition.
- The frozen spec is discrete-time and works with `RandomFunction`.

## Examples

### Basic Examples

```ts
const p = GARCHProcess(0.1, [0.7], [0.2]);
[p.kappa, p.beta[0]]; // => [0.1, 0.2]
```

## See Also

[`ARCHProcess`](../a-d/ARCHProcess.md) is the case with an empty [`beta`](../../probability-laws/b-w/beta.md).
