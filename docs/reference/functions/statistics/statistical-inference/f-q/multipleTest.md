# multipleTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/contingency-and-multiple-testing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/contingency-and-multiple-testing.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
multipleTest(values: readonly number[], option?: "bh" | "bonferroni" | "by" | "holm" | undefined): number[]
multipleTest(values: VectorMatrix, option?: "bh" | "bonferroni" | "by" | "holm" | undefined): OutputMatrix
```

**See Also:** [`chi2Contingency`](../a-e/chi2Contingency.md)
<!-- END GENERATED -->

Multiple-testing p-value adjustment in the original input order.

## Details

- `multipleTest(pValues, method)` adjusts a family of p-values; the four methods match `statsmodels multipletests`:
  - `'bonferroni'` multiplies each p-value by the family size and clips at 1.
  - `'holm'` runs the step-down procedure on the sorted p-values.
  - `'bh'` (default) runs the Benjamini-Hochberg step-up FDR procedure.
  - `'by'` multiplies the `bh` adjustment by the harmonic number `Sum 1/i`, the form valid under arbitrary dependence.
- The adjusted values come back in the input order.
- An unknown method throws a `TypeError` naming the four accepted names.

## Options

- `'bonferroni'` - each p-value times the family size, clipped at 1.
- `'holm'` - step-down FWER control.
- `'bh'` - step-up FDR control (default).
- `'by'` - the FDR form valid under arbitrary dependence.

## Examples

### Basic Examples

```ts
multipleTest([0.01, 0.04, 0.5], 'bonferroni'); // => [0.03, 0.12, 1]
multipleTest([0.01, 0.04, 0.5]); // => [0.03, 0.06, 0.5]
```

## See Also

[`wilsonInterval`](../r-w/wilsonInterval.md) bounds a single proportion before the family is adjusted.
