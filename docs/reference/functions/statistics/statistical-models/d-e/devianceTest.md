# devianceTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regression-inference.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regression-inference.ts)

**Surfaces:** functions export

**Usage**

```ts
devianceTest(model: DevianceTestModelInput, nullModel?: DevianceTestModelInput): DevianceTestResult
```

**See Also:** [`coefCI`](../a-c/coefCI.md) · [`coefTest`](../a-c/coefTest.md) · [`designMatrix`](designMatrix-2.md) · [`glmval`](../g-k/glmval.md) · [`invpred`](../g-k/invpred.md) · [`polyconf`](../p-r/polyconf.md) · [`regress`](../p-r/regress.md) · [`regstats`](../p-r/regstats.md)
<!-- END GENERATED -->

Deviance-ratio (analysis of deviance) test of a fitted model against a null model.

## Details

- `devianceTest(model, nullModel?)` compares the deviances of the fitted model `model` and the baseline `nullModel` (default: the intercept-only GLM of the same data) and computes `D = (devianceNull - devianceFull) / df` divided by the dispersion, read as an F (`testType: 'F'`) or a chi-squared statistic with its p-value.
- The result is `{ devianceDiff, df, statistic, pValue, testType, devianceFull, devianceNull }`.
- [`testDeviance`](../t-x/testDeviance.md) is the synonym entry of the same computation.

## Examples

### Basic Examples

```ts
const m = GeneralizedLinearModel([[1], [2], [3], [4]], [0, 0, 1, 1]);
[
  Math.round(devianceTest(m).devianceDiff * 1e12) / 1e12,
  Math.round(devianceTest(m).pValue * 1e12) / 1e12,
];
// => [0.8, 0.105572809]
```

## See Also

[`testDeviance`](../t-x/testDeviance.md) is the twin entry, and [`GeneralizedLinearModel`](../g-k/GeneralizedLinearModel.md) carries the deviances.
