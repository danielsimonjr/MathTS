# multipleComparison

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/multiple-comparison.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/multiple-comparison.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
multipleComparison(pValues: f64[], method?: 'bonferroni' | 'holm' | 'bh' | 'by'): f64[]
```

<!-- END GENERATED -->

Multiple-comparison p-value correction: Bonferroni, Holm, Benjamini-Hochberg or Benjamini-Yekutieli.

## Details

- `multipleComparison(pValues, method?)` corrects the p-values with 'bonferroni', 'holm' (step-down), 'bh' (the default) or 'by'; the result is one corrected p-value per input.

## Examples

### Basic Examples

```ts
multipleComparison([0.01, 0.02, 0.3]); // => [0.03, 0.03, 0.3]
multipleComparison([0.01, 0.02, 0.3], 'bonferroni'); // => [0.03, 0.06, 0.8999999999999999]
```

## See Also

[`multcompare`](../../matlab-inference/k-z/multcompare.md) compares means with simultaneous intervals instead of p-values.
