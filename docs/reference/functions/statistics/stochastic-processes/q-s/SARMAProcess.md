# SARMAProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/linear-timeseries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/linear-timeseries.ts)

**Surfaces:** functions export

**Usage**

```ts
SARMAProcess(a: readonly number[], b: readonly number[], seasonal: SARMASeasonalInput, v: number, init?: readonly number[]): SARMAProcessSpec
SARMAProcess(c: number, a: readonly number[], b: readonly number[], seasonal: SARMASeasonalInput, v: number, init?: readonly number[]): SARMAProcessSpec
```

**See Also:** [`ARCHProcess`](../a-d/ARCHProcess.md) · [`ARIMAProcess`](../a-d/ARIMAProcess.md) · [`ARMAProcess`](../a-d/ARMAProcess.md) · [`ARProcess`](../a-d/ARProcess.md) · [`FARIMAProcess`](../e-h/FARIMAProcess.md) · [`GARCHProcess`](../e-h/GARCHProcess.md) · [`MAProcess`](../i-p/MAProcess.md) · [`SARIMAProcess`](SARIMAProcess.md)
<!-- END GENERATED -->

Spec object of a seasonal autoregressive moving-average process.

## Details

- `SARMAProcess(a, b, seasonal, v, init?)` or the form with a leading constant `c` builds the process with AR coefficients `a`, MA coefficients `b`, a seasonal part `seasonal` (`{ s, beta?, a? }` with period `s`), innovation variance `v > 0` and constant `c` (default `0`); `init` pins fixed initial values.
- The frozen spec is discrete-time with `mean`, `variance` and `covariance`, and feeds `RandomFunction` and the estimation functions.

## Examples

### Basic Examples

```ts
const p = SARMAProcess(1, [0.5], [0.3], { s: 4, beta: [0.6] }, 1);
p.seasonal.s; // => 4
```

## See Also

[`SARIMAProcess`](SARIMAProcess.md) adds the integration order, and [`ARMAProcess`](../a-d/ARMAProcess.md) is the nonseasonal case.
