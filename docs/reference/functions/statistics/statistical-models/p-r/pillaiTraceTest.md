# pillaiTraceTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/manova-and-canonical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/manova-and-canonical.ts)

**Surfaces:** functions export

**Usage**

```ts
pillaiTraceTest(groups: readonly NativeMatrixInput<readonly (readonly number[])[]>[]): MultivariateStatDetail
```

**See Also:** [`baringhausHenzeTest`](../a-c/baringhausHenzeTest.md) · [`canoncorr`](../a-c/canoncorr.md) · [`canonvars`](../a-c/canonvars.md) · [`manova`](../m-o/manova.md) · [`manova1`](../m-o/manova1.md) · [`mardiaCombinedTest`](../m-o/mardiaCombinedTest.md) · [`mardiaKurtosisTest`](../m-o/mardiaKurtosisTest.md) · [`mardiaSkewnessTest`](../m-o/mardiaSkewnessTest.md)
<!-- END GENERATED -->

Pillai's trace test of mean-vector equality across groups.

## Details

- `pillaiTraceTest(groups)` accepts one observation matrix per group (one row per observation) and returns the `MultivariateStatDetail` `{ statistic, fStatistic, df1, df2, pValue }`: Pillai's trace is the usual `sum i / (1 + i)` over the eigenvalues of the between-to-within SSCP ratio, converted to the approximate F statistic.

## Examples

### Basic Examples

```ts
const r = pillaiTraceTest([
  [
    [1, 1],
    [2, 2],
    [1.5, 1],
  ],
  [
    [5, 5],
    [6, 6],
    [5.5, 6],
  ],
]);
[Math.round(r.statistic * 1e12) / 1e12, Math.round(r.pValue * 1e12) / 1e12];
// => [0.960784313725, 0.007765863082]
```

## See Also

[`wilksWTest`](../t-x/wilksWTest.md) is the likelihood-ratio counterpart, and [`manova`](../m-o/manova.md) reports all four statistics per factor.
