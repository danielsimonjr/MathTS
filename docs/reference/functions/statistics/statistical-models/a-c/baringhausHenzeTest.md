# baringhausHenzeTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/manova-and-canonical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/manova-and-canonical.ts)

**Surfaces:** functions export

**Usage**

```ts
baringhausHenzeTest(dataInput: NativeMatrixInput<readonly (readonly number[])[]>, opts?: BaringhausHenzeOptions): { statistic: number; pValue: number; beta: number; }
```

**See Also:** [`canoncorr`](canoncorr.md) · [`canonvars`](canonvars.md) · [`manova`](../m-o/manova.md) · [`manova1`](../m-o/manova1.md) · [`mardiaCombinedTest`](../m-o/mardiaCombinedTest.md) · [`mardiaKurtosisTest`](../m-o/mardiaKurtosisTest.md) · [`mardiaSkewnessTest`](../m-o/mardiaSkewnessTest.md) · [`pillaiTraceTest`](../p-r/pillaiTraceTest.md)
<!-- END GENERATED -->

Baringhaus-Henze (energy) test of multivariate normality.

## Details

- `baringhausHenzeTest(data, opts?)` computes the energy (Baringhaus-Henze) test of the sample matrix `data` (one observation per row) against normality: the statistic compares the empirical energy distance to its Gaussian expectation, with the smoothing `beta` shown in the result (set through `opts`).
- The result is `{ statistic, pValue, beta }`.

## Examples

### Basic Examples

```ts
const r = baringhausHenzeTest([
  [1, 1],
  [2, 2],
  [1.5, 1.5],
  [5, 5],
]);
[Math.round(r.statistic * 1e12) / 1e12, Math.round(r.pValue * 1e12) / 1e12];
// => [0.514685777452, 0.03530885557]
```

## See Also

[`mardiaCombinedTest`](../m-o/mardiaCombinedTest.md) is the moments-based normality test of the same file.
