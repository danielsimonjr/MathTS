# mcnemar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/noncentral-circular-categorical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/noncentral-circular-categorical.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
mcnemar(tableInput: NativeMatrixInput<readonly (readonly number[])[]>, opts?: McNemarOptions): McNemarResult
```

**See Also:** [`circmean`](../a-e/circmean.md) · [`circstd`](../a-e/circstd.md) · [`circvar`](../a-e/circvar.md) · [`cochranQ`](../a-e/cochranQ.md) · [`noncentralChi2CDF`](noncentralChi2CDF.md) · [`noncentralFCDF`](noncentralFCDF.md) · [`noncentralTCDF`](noncentralTCDF.md) · [`vonMisesPDF`](../r-w/vonMisesPDF.md)
<!-- END GENERATED -->

McNemar's test for paired nominal data on a 2x2 table.

## Details

- `mcnemar(table)` reads the table `[[a, b], [c, d]]`, keeps only the discordant pairs `b` and `c`, and computes `chi2 = (|b - c| - correction)^2 / (b + c)` with the continuity correction `1` applied by default; `{ correction: false }` drops it.
- The result is `{ chi2, pValue }` with the p-value from the upper chi-square tail at 1 degree of freedom.
- A table that is not 2x2 throws an `Error`.

## Options

- `correction` - apply the continuity correction, subtracting 1 from `|b - c|` (default `true`).

## Examples

### Basic Examples

```ts
mcnemar(
  [
    [10, 5],
    [3, 12],
  ],
  { correction: false }
); // => { chi2: 0.5, pValue: 0.47950012218695315 }
mcnemar([
  [10, 5],
  [3, 12],
]); // => { chi2: 0.125, pValue: 0.7236736098317629 }
```

## See Also

[`cochranQ`](../a-e/cochranQ.md) extends the test to k matched treatments; [`newcombePairedInterval`](newcombePairedInterval.md) bounds the paired difference of proportions.
