# skewtest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/normality.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/normality.ts)

**Surfaces:** functions export

**Usage**

```ts
skewtest(sample: ScientificVector | Float64Array, opts?: ShapeTestOptions): NormalityTestResult
```

**See Also:** [`andersonDarlingTest`](../a-p/andersonDarlingTest.md) · [`dagostinoTest`](../a-p/dagostinoTest.md) · [`kurtosistest`](../a-p/kurtosistest.md)
<!-- END GENERATED -->

D'Agostino skewness test of normality (the SciPy form).

## Details

- `skewtest(x, opts?)` returns the z-score of the sample skewness against 0, with `alternative` 'two-sided' (default), 'less' or 'greater'; at least 8 observations are needed.

## Examples

### Basic Examples

```ts
skewtest([1, 2, 3, 4, 5, 6, 7, 8]); // => { statistic: 1.0108048609177787, pValue: 0.3121098361421898 }
```

## See Also

[`kurtosistest`](../a-p/kurtosistest.md) is the kurtosis part; [`dagostinoTest`](../a-p/dagostinoTest.md) combines both.
