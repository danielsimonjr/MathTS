# varianceEquivalenceTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/resampling-and-meta.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/resampling-and-meta.ts)

**Surfaces:** functions export

**Usage**

```ts
varianceEquivalenceTest(groupsInput: NativeMatrixInput<readonly Vec[]>, opts?: VarianceEquivalenceOptions): VarianceEquivalenceResult
```

**See Also:** [`combinePvalues`](../a-e/combinePvalues.md) · [`dunnett`](../a-e/dunnett.md) · [`goodnessOfFit`](../f-q/goodnessOfFit.md) · [`logRankTest`](../f-q/logRankTest.md) · [`statisticalPower`](statisticalPower.md) · [`verifyTestAssumptions`](verifyTestAssumptions.md)
<!-- END GENERATED -->

Unified variance-equivalence test across groups.

## Details

- `varianceEquivalenceTest(groupsInput, opts?)` matches Mathematica `VarianceEquivalenceTest` for `k >= 2` groups.
- In `'auto'` mode (the default) it checks each group's normality and selects `'bartlett'` (or `'f-test'` for two groups) when the groups are normal enough, and `'brown-forsythe'` otherwise; `opts.method` forces one of those directly.
- The result is the variance test result `{ statistic, df1, df2, pValue, ... }` extended with the chosen `method` name.

## Examples

### Basic Examples

```ts
const r = varianceEquivalenceTest([
  [1, 2, 3],
  [10, 20, 30],
]);
[Math.round(r.statistic * 1e12) / 1e12, r.method]; // => [0.01, 'f-test']
```

## See Also

[`fTest`](../f-q/fTest.md) is the plain two-sample variance test it defaults to.
