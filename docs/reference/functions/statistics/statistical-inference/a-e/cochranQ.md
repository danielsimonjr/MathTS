# cochranQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/noncentral-circular-categorical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/noncentral-circular-categorical.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cochranQ(dataInput: NativeMatrixInput<readonly (readonly number[])[]>): CochranQResult
```

**See Also:** [`circmean`](circmean.md) · [`circstd`](circstd.md) · [`circvar`](circvar.md) · [`mcnemar`](../f-q/mcnemar.md) · [`noncentralChi2CDF`](../f-q/noncentralChi2CDF.md) · [`noncentralFCDF`](../f-q/noncentralFCDF.md) · [`noncentralTCDF`](../f-q/noncentralTCDF.md) · [`vonMisesPDF`](../r-w/vonMisesPDF.md)
<!-- END GENERATED -->

Cochran's Q test for k matched binary treatments.

## Details

- `cochranQ(data)` extends McNemar's test: `data` holds one row per subject and one column per treatment with 0/1 entries, and the statistic `Q = (k-1) * (k*Sum C_j^2 - N^2) / (k*N - Sum R_i^2)` reads the column sums `C_j`, the row sums `R_i` and the grand total `N`.
- The result is `{ Q, pValue, dof }`, with `dof = k - 1` and the p-value from the upper chi-square tail.
- An empty row set, fewer than 2 columns, or a ragged table throws an `Error`.

## Examples

### Basic Examples

```ts
cochranQ([
  [1, 1, 0],
  [1, 0, 0],
  [1, 1, 1],
  [0, 1, 0],
  [1, 1, 0],
]); // => { Q: 4.5, pValue: 0.10539922456186443, dof: 2 }
```

## See Also

[`mcnemar`](../f-q/mcnemar.md) is the paired 2x2 special case; [`chi2Contingency`](chi2Contingency.md) tests an unpaired table.
