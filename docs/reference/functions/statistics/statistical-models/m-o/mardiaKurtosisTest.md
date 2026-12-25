# mardiaKurtosisTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/manova-and-canonical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/manova-and-canonical.ts)

**Surfaces:** functions export

**Usage**

```ts
mardiaKurtosisTest(dataInput: NativeMatrixInput<readonly (readonly number[])[]>): MardiaKurtosisResult
```

**See Also:** [`baringhausHenzeTest`](../a-c/baringhausHenzeTest.md) · [`canoncorr`](../a-c/canoncorr.md) · [`canonvars`](../a-c/canonvars.md) · [`manova`](manova.md) · [`manova1`](manova1.md) · [`mardiaCombinedTest`](mardiaCombinedTest.md) · [`mardiaSkewnessTest`](mardiaSkewnessTest.md) · [`pillaiTraceTest`](../p-r/pillaiTraceTest.md)
<!-- END GENERATED -->

Mardia's multivariate kurtosis test.

## Details

- `mardiaKurtosisTest(data)` computes Mardia's multivariate kurtosis (the average squared Mahalanobis distance) over the rows of the observation matrix `data`, the standardized statistic and its two-sided normal p-value: `{ kurtosis, statistic, pValue }`.

## Examples

### Basic Examples

```ts
const r = mardiaKurtosisTest([
  [1, 1],
  [2, 2],
  [3, 3],
  [4, 4],
]);
[Math.round(r.kurtosis * 1e12) / 1e12, Math.round(r.statistic * 1e12) / 1e12];
// => [1.64, -1.59]
```

## See Also

[`mardiaCombinedTest`](mardiaCombinedTest.md) combines this test with the skewness test.
