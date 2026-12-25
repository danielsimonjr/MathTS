# anova

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/anova.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/anova.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
anova(groupsInput: NativeMatrixInput<f64[][]>): AnovaResult
anova(y: readonly number[] | Float64Array, factors: readonly FactorLabel[] | readonly (readonly FactorLabel[])[], opts?: AnovanOptions): ModelAnovaResult
```

<!-- END GENERATED -->

Analysis of variance: the groups form, or a multi-factor model form.

## Details

- `anova(groups)` is the classic one-way form and returns `{ fStatistic, pValue, dfBetween, dfWithin }`; `anova(y, factors, opts?)` fits the MATLAB multi-factor model with Type I, II or III sums of squares (`ssType`, default 3) and a `table`.

## Examples

### Basic Examples

```ts
const r = anova([
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
]);
r.fStatistic; // => 27
r.pValue; // => 0.001000000000000001
```

## See Also

[`multcompare`](../../matlab-inference/k-z/multcompare.md) compares the means afterwards; [`anova2`](anova2.md) is the balanced two-way form.
