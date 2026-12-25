# SARIMAProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/linear-timeseries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/linear-timeseries.ts)

**Surfaces:** functions export

**Usage**

```ts
SARIMAProcess(a: readonly number[], d: number, b: readonly number[], seasonal: SARIMASeasonalInput, v: number, init?: readonly number[]): SARIMAProcessSpec
SARIMAProcess(c: number, a: readonly number[], d: number, b: readonly number[], seasonal: SARIMASeasonalInput, v: number, init?: readonly number[]): SARIMAProcessSpec
```

**See Also:** [`ARCHProcess`](../a-d/ARCHProcess.md) · [`ARIMAProcess`](../a-d/ARIMAProcess.md) · [`ARMAProcess`](../a-d/ARMAProcess.md) · [`ARProcess`](../a-d/ARProcess.md) · [`FARIMAProcess`](../e-h/FARIMAProcess.md) · [`GARCHProcess`](../e-h/GARCHProcess.md) · [`MAProcess`](../i-p/MAProcess.md) · [`SARMAProcess`](SARMAProcess.md)
<!-- END GENERATED -->

Spec object of a seasonal autoregressive integrated moving-average process.

## Details

- `SARIMAProcess(a, d, b, seasonal, v, init?)` or the form with a leading constant `c` builds the process with AR coefficients `a`, integration order `d` (a non-negative integer), MA coefficients `b`, a seasonal part `seasonal` (`{ s, beta?, a? }` with period `s`), innovation variance `v > 0` and constant `c` (default `0`); `init` pins fixed initial values.
- The frozen spec is discrete-time with `mean`, `variance` and `covariance`.

## Examples

### Basic Examples

```ts
const p = SARIMAProcess(1, [0.4], 0, [0.3], { s: 12, beta: [0.2] }, 1);
[p.d, p.seasonal.s]; // => [0, 12]
```

## See Also

[`SARMAProcess`](SARMAProcess.md) drops the integration, and [`ARIMAProcess`](../a-d/ARIMAProcess.md) drops the seasonal part.
