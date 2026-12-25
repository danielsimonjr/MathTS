# MAProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/linear-timeseries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/linear-timeseries.ts)

**Surfaces:** functions export

**Usage**

```ts
MAProcess(b: readonly number[], v: number, init?: readonly number[]): MAProcessSpec
MAProcess(c: number, b: readonly number[], v: number, init?: readonly number[]): MAProcessSpec
```

**See Also:** [`ARCHProcess`](../a-d/ARCHProcess.md) · [`ARIMAProcess`](../a-d/ARIMAProcess.md) · [`ARMAProcess`](../a-d/ARMAProcess.md) · [`ARProcess`](../a-d/ARProcess.md) · [`FARIMAProcess`](../e-h/FARIMAProcess.md) · [`GARCHProcess`](../e-h/GARCHProcess.md) · [`SARIMAProcess`](../q-s/SARIMAProcess.md) · [`SARMAProcess`](../q-s/SARMAProcess.md)
<!-- END GENERATED -->

Spec object of a moving-average process.

## Details

- `MAProcess(b, v, init?)` or `MAProcess(c, b, v, init?)` builds the process `x_t = c + eps_t + sum_j b[j] * eps_(t - 1 - j)` with innovation variance `v > 0` and constant `c` (default `0`).
- The optional `init` pins fixed initial innovations.
- The frozen spec is discrete-time with `mean`, `variance`, `covariance` and `autocovariance(lag)`; its invertibility is a property of the MA polynomial, [`TimeSeriesInvertibility`](../t-w/TimeSeriesInvertibility.md) tests it and [`ToInvertibleTimeSeries`](../t-w/ToInvertibleTimeSeries.md) repairs it.

## Examples

### Basic Examples

```ts
MAProcess([0.5], 1).b; // => [0.5]
```

## See Also

[`ARMAProcess`](../a-d/ARMAProcess.md) adds AR terms, and [`ToInvertibleTimeSeries`](../t-w/ToInvertibleTimeSeries.md) reflects a non-invertible polynomial.
