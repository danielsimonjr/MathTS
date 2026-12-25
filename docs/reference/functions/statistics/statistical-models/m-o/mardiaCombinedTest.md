# mardiaCombinedTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/manova-and-canonical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/manova-and-canonical.ts)

**Surfaces:** functions export

**Usage**

```ts
mardiaCombinedTest(dataInput: NativeMatrixInput<readonly (readonly number[])[]>, opts?: MardiaTestOptions): MardiaCombinedResult
```

**See Also:** [`baringhausHenzeTest`](../a-c/baringhausHenzeTest.md) · [`canoncorr`](../a-c/canoncorr.md) · [`canonvars`](../a-c/canonvars.md) · [`manova`](manova.md) · [`manova1`](manova1.md) · [`mardiaKurtosisTest`](mardiaKurtosisTest.md) · [`mardiaSkewnessTest`](mardiaSkewnessTest.md) · [`pillaiTraceTest`](../p-r/pillaiTraceTest.md)
<!-- END GENERATED -->

Combined Mardia test of multivariate skewness and kurtosis.

## Details

- `mardiaCombinedTest(data, opts?)` computes the multivariate skewness and kurtosis of the observation matrix `data` (one row per observation) and combines the two chi-squared statistics by the sum of their z-values (`opts` accepts `missing` handling), reporting `{ statistic, degreesOfFreedom, pValue, skewness, kurtosis }` with each component's own result nested.

## Examples

### Basic Examples

```ts
const r = mardiaCombinedTest([
  [1, 1],
  [2, 2],
  [3, 3],
  [4, 4],
]);
[Math.round(r.statistic * 1e12) / 1e12, Math.round(r.pValue * 1e12) / 1e12];
// => [2.5281, 0.772257336873]
```

## See Also

[`mardiaSkewnessTest`](mardiaSkewnessTest.md) and [`mardiaKurtosisTest`](mardiaKurtosisTest.md) are the single-moment tests.
