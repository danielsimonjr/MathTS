# leveneTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/variance-homogeneity.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/variance-homogeneity.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
leveneTest(groupsInput: NativeMatrixInput<f64[][]>, center?: 'median' | 'mean' | 'trimmed'): VarianceTestResult
```

**See Also:** [`bartlettTest`](bartlettTest.md) · [`brownForsytheTest`](brownForsytheTest.md)
<!-- END GENERATED -->

Levene's test of equal variances, run as a one-way F test on the deviations from each center.

## Details

- `leveneTest(groups, center?)` defaults to the median center (the Brown-Forsythe variant and the SciPy default); 'mean' gives the original form and 'trimmed' the 10 percent trimmed mean.

## Examples

### Basic Examples

```ts
leveneTest([
  [8.1, 8.3, 7.9],
  [9.1, 9.5, 8.9],
]); // => { statistic: 0.24999999999999778, pValue: 0.6433299631818639, degreesOfFreedom: [1, 4] }
```

## See Also

{bartlettTest@tests-of-significance} is the parametric form; {anova@tests-of-significance} is the F test it embeds.
