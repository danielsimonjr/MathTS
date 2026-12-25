# chi2Contingency

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/contingency-and-multiple-testing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/contingency-and-multiple-testing.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
chi2Contingency(tableInput: NativeMatrixInput<readonly (readonly number[])[]>, opts?: Chi2ContingencyOptions): Chi2ContingencyResult
```

**See Also:** [`multipleTest`](../f-q/multipleTest.md)
<!-- END GENERATED -->

Chi-square test of independence on a contingency table.

## Details

- `chi2Contingency(table)` computes the expected counts `E_ij = rowSum_i * colSum_j / total`, the statistic `Sum (O_ij - E_ij)^2 / E_ij`, the degrees of freedom `(rows - 1) * (cols - 1)`, and returns `{ chi2, pValue, dof, expected, cramersV }` with the `pValue` from the upper chi-square tail.
- On 2x2 tables the Yates continuity correction `(|O_ij - E_ij| - 0.5)^2 / E_ij` applies by default; `{ correction: false }` turns it off.
- `cramersV = sqrt(chi2 / (total * min(rows - 1, cols - 1)))` is the effect size.
- A table with fewer than 2 rows or columns, a ragged table, or a non-positive total throws an `Error`.
- This is the SciPy-parity contingency test; the 1D goodness-of-fit and plain 2D form is `chiSquareTest`.

## Options

- `correction` - apply the Yates continuity correction on 2x2 tables (default `true`).

## Examples

### Basic Examples

```ts
chi2Contingency(
  [
    [10, 20],
    [30, 40],
  ],
  { correction: false }
); // => { chi2: 0.7936507936507937, pValue: 0.372998483613, dof: 1, expected: [[12, 18], [28, 42]], cramersV: 0.08908708063753234 }
```

### Default Correction

```ts
chi2Contingency([
  [10, 20],
  [30, 40],
]).chi2; // => 0.4464285714285714
```

## See Also

[`mcnemar`](../f-q/mcnemar.md) tests the paired 2x2 form; [`powerDivergence`](../f-q/powerDivergence.md) generalizes the statistic to Cressie-Read's family; [`mutualInformation`](../../correlation-measures/m-w/mutualInformation.md) reads the association without a model.
