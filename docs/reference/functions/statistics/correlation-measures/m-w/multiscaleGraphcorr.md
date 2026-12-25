# multiscaleGraphcorr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/association-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/association-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
multiscaleGraphcorr(xInput: Vec | NativeMatrixInput<readonly (readonly number[])[]>, yInput: Vec | NativeMatrixInput<readonly (readonly number[])[]>, opts?: MultiscaleGraphcorrOptions): MultiscaleGraphcorrResult
```

**See Also:** [`blomqvistBetaTest`](../a-l/blomqvistBetaTest.md) · [`chatterjeexi`](../a-l/chatterjeexi.md) · [`goodmanKruskalGammaTest`](../a-l/goodmanKruskalGammaTest.md) · [`hoeffdingDTest`](../a-l/hoeffdingDTest.md) · [`pearsonCorrelationTest`](pearsonCorrelationTest.md) · [`pointbiserialr`](pointbiserialr.md) · [`somersd`](somersd.md) · [`spearmanRankTest`](spearmanRankTest.md)
<!-- END GENERATED -->

Multiscale graph correlation: a nonparametric independence test over scales.

## Details

- `multiscaleGraphcorr(x, y, opts?)` detects linear, nonlinear and high-dimensional relationships by combining local and global neighborhood scales; `reps` (default 1,000) permutation draws and `seed` give the p-value, and each sample needs at least 5 points.

## Examples

### Basic Examples

```ts
multiscaleGraphcorr([1, 2, 3, 4, 5, 6], [2, 4, 6, 8, 10, 12]).statistic; // => 1
```

## See Also

[`hoeffdingDTest`](../a-l/hoeffdingDTest.md) is the classic non-monotone test; `dcorr` (a different name without a page) is the single-scale form.
