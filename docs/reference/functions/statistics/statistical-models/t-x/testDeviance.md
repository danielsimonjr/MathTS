# testDeviance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regression-inference.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regression-inference.ts)

**Surfaces:** functions export

**Usage**

```ts
testDeviance(model: DevianceTestModelInput, nullModel?: DevianceTestModelInput): DevianceTestResult
```

**See Also:** [`coefCI`](../a-c/coefCI.md) · [`coefTest`](../a-c/coefTest.md) · [`designMatrix`](../d-e/designMatrix-2.md) · [`devianceTest`](../d-e/devianceTest.md) · [`glmval`](../g-k/glmval.md) · [`invpred`](../g-k/invpred.md) · [`polyconf`](../p-r/polyconf.md) · [`regress`](../p-r/regress.md)
<!-- END GENERATED -->

Analysis-of-deviance test of a fitted model against a null model.

## Details

- `testDeviance(model, nullModel?)` is the twin entry of [`devianceTest`](../d-e/devianceTest.md): the deviance difference between `model` and `nullModel` (default the intercept-only model), scaled by the dispersion, read as an F or chi-squared with its p-value.

## Examples

### Basic Examples

```ts
const m = GeneralizedLinearModel([[1], [2], [3], [4]], [0, 0, 1, 1]);
Math.round(testDeviance(m).pValue * 1e12) / 1e12; // => 0.10557280900008437
```

## See Also

[`devianceTest`](../d-e/devianceTest.md) documents the result in full.
