# verifyTestAssumptions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/resampling-and-meta.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/resampling-and-meta.ts)

**Surfaces:** functions export

**Usage**

```ts
verifyTestAssumptions(samplesInput: Vec | NativeMatrixInput<readonly Vec[]>, targetTest?: AssumptionTargetTest, opts?: VerifyAssumptionsOptions): VerifyAssumptionsResult
```

**See Also:** [`combinePvalues`](../a-e/combinePvalues.md) · [`dunnett`](../a-e/dunnett.md) · [`goodnessOfFit`](../f-q/goodnessOfFit.md) · [`logRankTest`](../f-q/logRankTest.md) · [`statisticalPower`](statisticalPower.md) · [`varianceEquivalenceTest`](varianceEquivalenceTest.md)
<!-- END GENERATED -->

Checks the assumptions a target test needs.

## Details

- `verifyTestAssumptions(samples, targetTest?, opts?)` matches Mathematica `VerifyTestAssumptions`: it runs the diagnostics (normality, variance homogeneity, symmetry) that the target test needs — `'t-test'` (default), `'anova'`, `'f-test'`, `'bartlett'`, `'wilcoxon'`, `'mann-whitney'` or `'pearson'` — and reports each with its own statistic, p-value and `passed` flag at `opts.alpha` (default `0.05`).
- The result is `{ passed, alpha, targetTest, checks }`, where `passed` is the conjunction of the checks and each entry of `checks` carries `assumption`, `test`, `statistic`, `pValue` and `passed`.

## Examples

### Basic Examples

```ts
const r = verifyTestAssumptions(
  [
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    [2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  ],
  't-test'
);
[r.passed, r.checks.length, r.targetTest]; // => [true, 3, 't-test']
```

## See Also

[`varianceEquivalenceTest`](varianceEquivalenceTest.md) applies the same normality checking to pick a variance test.
