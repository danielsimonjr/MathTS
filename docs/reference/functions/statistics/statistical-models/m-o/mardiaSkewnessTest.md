# mardiaSkewnessTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/manova-and-canonical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/manova-and-canonical.ts)

**Surfaces:** functions export

**Usage**

```ts
mardiaSkewnessTest(dataInput: NativeMatrixInput<readonly (readonly number[])[]>, opts?: MardiaTestOptions): MardiaSkewnessResult
```

**See Also:** [`baringhausHenzeTest`](../a-c/baringhausHenzeTest.md) · [`canoncorr`](../a-c/canoncorr.md) · [`canonvars`](../a-c/canonvars.md) · [`manova`](manova.md) · [`manova1`](manova1.md) · [`mardiaCombinedTest`](mardiaCombinedTest.md) · [`mardiaKurtosisTest`](mardiaKurtosisTest.md) · [`pillaiTraceTest`](../p-r/pillaiTraceTest.md)
<!-- END GENERATED -->

Mardia's multivariate skewness test.

## Details

- `mardiaSkewnessTest(data, opts?)` computes Mardia's multivariate skewness (the average squared cross-Mahalanobis product) over the rows of the observation matrix `data`, with the small-sample correction selected by `opts`, reporting `{ skewness, statistic, degreesOfFreedom, pValue }` for the chi-squared`(p(p+1)(p+2)/6)` test.

## Examples

### Basic Examples

```ts
const r = mardiaSkewnessTest([
  [1, 1],
  [2, 2],
  [3, 3],
  [4, 4],
]);
[Math.round(r.statistic * 1e12) / 1e12, r.degreesOfFreedom]; // => [0, 4]
```

## See Also

[`mardiaCombinedTest`](mardiaCombinedTest.md) adds the kurtosis half of the moments.
