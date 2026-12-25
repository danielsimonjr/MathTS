# contingencyAssociation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/contingency-tables.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/contingency-tables.ts)

**Surfaces:** functions export

**Usage**

```ts
contingencyAssociation(observedInput: NativeMatrixInput<readonly (readonly number[])[]>, opts?: ContingencyAssociationOptions): number
```

**See Also:** [`contingencyMargins`](contingencyMargins.md) · [`crosstab`](crosstab.md) · [`expectedFreq`](expectedFreq.md) · [`oddsRatio`](../m-w/oddsRatio.md) · [`relativeRisk`](../m-w/relativeRisk.md)
<!-- END GENERATED -->

Degree of association between two nominal variables from a contingency table.

## Details

- `contingencyAssociation(observed, opts?)` computes one of three coefficients from the 2-D table `observed`: Cramer's `V = sqrt(phi^2 / min(r - 1, c - 1))` (default `'cramer'`), Tschuprow's `T = sqrt(phi^2 / sqrt((r - 1)(c - 1)))` (method `'tschuprow'`) or Pearson's `C = sqrt(phi^2 / (1 + phi^2))` (method `'pearson'`).
- The `phi^2` basis is the chi-squared statistic of the table divided by the total count; `opts.correction` applies the Yates correction to the chi-squared statistic and `opts.lambda` scales it (a finite number, default `1`).
- An unknown `method` or a non-boolean `correction` throws.

## Examples

### Basic Examples

```ts
contingencyAssociation([
  [10, 20],
  [20, 40],
]); // => 0
```

## See Also

[`crosstab`](crosstab.md) and [`expectedFreq`](expectedFreq.md) build the table this coefficient describes.
