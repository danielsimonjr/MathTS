# signedRankTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/hypothesis-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/hypothesis-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
signedRankTest(x: Vec | VectorMatrix, yOrMuOrOpts?: Vec | VectorMatrix | number | WilcoxonOptions, opts?: WilcoxonOptions): WilcoxonResult
```

**See Also:** [`fTest`](../f-q/fTest.md) · [`fisherExact`](../f-q/fisherExact.md) · [`jarqueBera`](../f-q/jarqueBera.md) · [`kruskalWallis`](../f-q/kruskalWallis.md) · [`studentizedRangeCDF`](studentizedRangeCDF.md) · [`studentizedRangeQuantile`](studentizedRangeQuantile.md) · [`tukeyHSD`](tukeyHSD.md) · [`wilcoxon`](wilcoxon.md)
<!-- END GENERATED -->

Wilcoxon signed-rank test with a hypothesized median.

## Details

- `signedRankTest(x, yOrMuOrOpts?, opts?)`: passing a number `mu0` shifts the sample by it and runs [`wilcoxon`](wilcoxon.md); passing a vector `y` runs the paired form, and passing an options object runs the one-sample test.
- The result is the same `{ statistic, pValue, zStatistic }` of [`wilcoxon`](wilcoxon.md), with the same SciPy options (`alternative`, `zeroMethod`, `correction`, `method`).

## Examples

### Basic Examples

```ts
signedRankTest([1, 2, 3, 4], 2).pValue; // => 0.75
signedRankTest([2.1, 1.9, 3.2, 2.8], [2.0, 1.8, 3.0, 2.9]).statistic; // => 2.5
```

## See Also

[`wilcoxon`](wilcoxon.md) documents the underlying machinery.
