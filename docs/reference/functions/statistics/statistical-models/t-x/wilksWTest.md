# wilksWTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/manova-and-canonical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/manova-and-canonical.ts)

**Surfaces:** functions export

**Usage**

```ts
wilksWTest(groups: readonly NativeMatrixInput<readonly (readonly number[])[]>[]): MultivariateStatDetail
```

**See Also:** [`baringhausHenzeTest`](../a-c/baringhausHenzeTest.md) · [`canoncorr`](../a-c/canoncorr.md) · [`canonvars`](../a-c/canonvars.md) · [`manova`](../m-o/manova.md) · [`manova1`](../m-o/manova1.md) · [`mardiaCombinedTest`](../m-o/mardiaCombinedTest.md) · [`mardiaKurtosisTest`](../m-o/mardiaKurtosisTest.md) · [`mardiaSkewnessTest`](../m-o/mardiaSkewnessTest.md)
<!-- END GENERATED -->

Wilks' lambda test of mean-vector equality across groups.

## Details

- `wilksWTest(groups)` accepts one observation matrix per group and returns the `MultivariateStatDetail` `{ statistic, fStatistic, df1, df2, pValue }`: the statistic is Wilks' lambda (the ratio of within to total SSCP determinants), converted to the approximate F statistic with Rao's degrees of freedom.

## Examples

### Basic Examples

```ts
const r = wilksWTest([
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
// => [0.039215686275, 0.007765863082]
```

## See Also

[`pillaiTraceTest`](../p-r/pillaiTraceTest.md) is the more robust trace counterpart.
