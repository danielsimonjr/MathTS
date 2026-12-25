# dagostinoTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/normality.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/normality.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
dagostinoTest(sample: ScientificVector): NormalityTestResult
```

**See Also:** [`andersonDarlingTest`](andersonDarlingTest.md) · [`kurtosistest`](kurtosistest.md) · [`skewtest`](../s-t/skewtest.md)
<!-- END GENERATED -->

D'Agostino-Pearson omnibus normality test: the sum of the squared shape z-scores.

## Details

- `dagostinoTest(x)` computes `K2 = z_skew^2 + z_kurtosis^2`, chi-square with 2 degrees of freedom and p = `exp(-K2 / 2)`; at least 8 observations are needed.

## Examples

### Basic Examples

```ts
dagostinoTest([1, 2, 3, 4, 5, 6, 7, 8]); // => { statistic: 1.7004056883060088, pValue: 0.4273282421214336 }
```

## See Also

{skewtest@tests-of-significance} and {kurtosistest@tests-of-significance} are its parts.
