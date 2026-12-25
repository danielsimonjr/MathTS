# kurtosistest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/normality.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/normality.ts)

**Surfaces:** functions export

**Usage**

```ts
kurtosistest(sample: ScientificVector | Float64Array, opts?: ShapeTestOptions): NormalityTestResult
```

**See Also:** [`andersonDarlingTest`](andersonDarlingTest.md) · [`dagostinoTest`](dagostinoTest.md) · [`skewtest`](../s-t/skewtest.md)
<!-- END GENERATED -->

Anscombe-Glynn kurtosis test of normality (the SciPy form).

## Details

- `kurtosistest(x, opts?)` returns the z-score of the sample kurtosis against that of the normal law, with the same `alternative` values as the skew test; at least 5 observations (20 recommended).

## Examples

### Basic Examples

```ts
kurtosistest([1, 2, 3, 4, 5, 6, 7, 8]); // => { statistic: -0.8238198962461388, pValue: 0.41004190075894487 }
```

## See Also

{skewtest@tests-of-significance} is the skewness part; {dagostinoTest@tests-of-significance} combines both.
