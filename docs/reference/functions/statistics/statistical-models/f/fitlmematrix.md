# fitlmematrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mixed-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mixed-models.ts)

**Surfaces:** functions export

**Usage**

```ts
fitlmematrix(XInput: NativeMatrixInput<number[][]>, yInput: ScientificVector, ZInput?: NativeMatrixInput<number[][]>, GInput?: readonly (string | number)[], options?: FitLmeOptions): LinearMixedModelObject
```

**See Also:** [`GeneralizedLinearMixedModel`](../g-k/GeneralizedLinearMixedModel.md) · [`LinearMixedModel`](../l/LinearMixedModel.md) · [`covarianceParameters`](../a-c/covarianceParameters.md) · [`fitglme`](fitglme.md) · [`fitlme`](fitlme.md) · [`fixedEffects`](fixedEffects.md) · [`randomEffects`](../p-r/randomEffects.md)
<!-- END GENERATED -->

Fits a linear mixed model from explicit design matrices.

## Details

- `fitlmematrix(X, y, Z?, G?, options?)` fits the linear mixed model whose fixed design is `X`, fixed effects response `y`, random design `Z` (one row per observation, `null` for a random-intercept-only model) and grouping categories `G`, returning the `LinearMixedModelObject`.

## Examples

### Basic Examples

```ts
const m = fitlmematrix(
  [[1], [2], [3], [4]],
  [2, 3.9, 6, 8.2],
  [[1], [1], [1], [1]],
  ['a', 'a', 'b', 'b'],
  {}
);
m.kind; // => 'LinearMixedModel'
```

## See Also

[`fitlme`](fitlme.md) builds the designs from data and formula.
