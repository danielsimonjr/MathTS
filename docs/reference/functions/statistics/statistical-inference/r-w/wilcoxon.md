# wilcoxon

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/hypothesis-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/hypothesis-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
wilcoxon(x: Vec | VectorMatrix, yOrOpts?: Vec | VectorMatrix | WilcoxonOptions, optsArg?: WilcoxonOptions): WilcoxonResult
```

**See Also:** [`fTest`](../f-q/fTest.md) · [`fisherExact`](../f-q/fisherExact.md) · [`jarqueBera`](../f-q/jarqueBera.md) · [`kruskalWallis`](../f-q/kruskalWallis.md) · [`signedRankTest`](signedRankTest.md) · [`studentizedRangeCDF`](studentizedRangeCDF.md) · [`studentizedRangeQuantile`](studentizedRangeQuantile.md) · [`tukeyHSD`](tukeyHSD.md)
<!-- END GENERATED -->

Wilcoxon signed-rank test (paired samples, or one sample against zero).

## Details

- `wilcoxon(x)` tests the differences `x` against zero; `wilcoxon(x, y)` against the paired differences `x - y` (equal lengths required).
- `opts` follows `scipy.stats.wilcoxon`: `alternative` (`'two-sided'` default, `'less'`, `'greater'`), `zeroMethod` (`'wilcox'` default, `'pratt'`, `'zsplit'`), `correction` (normal-approximation continuity correction, default `false`) and `method` (`'auto'` default, `'exact'`, `'asymptotic'`).
- The result is `{ statistic, pValue, zStatistic }`; the statistic is `min(W+, W-)` for the two-sided alternative and `W+` for one-sided ones, and small samples get exact permutation or enumeration p-values.
- A `NaN` difference yields `NaN` entries instead of throwing.

## Examples

### Basic Examples

```ts
wilcoxon([2.1, 1.9, 3.2, 2.8], [2.0, 1.8, 3.0, 2.9]).pValue; // => 0.5
wilcoxon([0.8, -0.1, 0.4, 0.2]).pValue; // => 0.25
```

## See Also

[`signedRankTest`](signedRankTest.md) adds the hypothesized median `mu0` form of the same test.
