# fisherExact

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/hypothesis-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/hypothesis-tests.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
fisherExact(tableInput: NativeMatrixInput<readonly (readonly number[])[]>, optsOrAlt?: FisherExactOptions | 'two-sided' | 'less' | 'greater'): FisherExactResult
```

**See Also:** [`fTest`](fTest.md) · [`jarqueBera`](jarqueBera.md) · [`kruskalWallis`](kruskalWallis.md) · [`signedRankTest`](../m-w/signedRankTest.md) · [`studentizedRangeCDF`](../m-w/studentizedRangeCDF.md) · [`studentizedRangeQuantile`](../m-w/studentizedRangeQuantile.md) · [`tukeyHSD`](../m-w/tukeyHSD.md) · [`wilcoxon`](../m-w/wilcoxon.md)
<!-- END GENERATED -->

Fisher's exact test on a contingency table.

## Details

- `fisherExact(table, optsOrAlt?)` accepts a 2x2 table (numbers) or an R x C table and computes the exact (hypergeometric) probability of tables at least as extreme as the observed one.
- `optsOrAlt` is the option object or the bare alternative string `'two-sided'` (default), `'less'` or `'greater'` (one-sided alternatives for 2x2; R x C takes only `'two-sided'`).
- The result is `{ oddsRatio, pValue }`: the sample odds ratio for 2x2 (`NaN` for R x C), and the enumeration caps at two million candidate tables to stay bounded.

## Examples

### Basic Examples

```ts
const r = fisherExact([
  [8, 2],
  [1, 5],
]);
[r.oddsRatio, r.pValue]; // => [20, 0.03496503496503496]
fisherExact(
  [
    [8, 2],
    [1, 5],
  ],
  'greater'
).pValue; // => 0.02447552447552448
```

## See Also

[`barnardExact`](barnardExact.md) and [`boschlooExact`](boschlooExact.md) are the stronger 2x2 alternatives.
