# fitglme

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mixed-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mixed-models.ts)

**Surfaces:** functions export

**Usage**

```ts
fitglme(data: MixedModelTabularData, formula: string, options?: FitGlmeOptions): GeneralizedLinearMixedModelObject
fitglme(X: NativeMatrixInput<number[][]>, y: ScientificVector, group: readonly (string | number)[], options?: FitGlmeOptions): GeneralizedLinearMixedModelObject
```

**See Also:** [`GeneralizedLinearMixedModel`](../g-k/GeneralizedLinearMixedModel.md) · [`LinearMixedModel`](../l/LinearMixedModel.md) · [`covarianceParameters`](../a-c/covarianceParameters.md) · [`fitlme`](fitlme.md) · [`fitlmematrix`](fitlmematrix.md) · [`fixedEffects`](fixedEffects.md) · [`randomEffects`](../p-r/randomEffects.md)
<!-- END GENERATED -->

Fits a generalized linear mixed model (MATLAB `fitglme` name).

## Details

- `fitglme(data, formula, options?)` fits the GLMM of a tabular dataset against the model `formula`; `fitglme(X, y, group, options?)` is the matrix form with one grouping category per row. The result is the `GeneralizedLinearMixedModelObject` (the same object [`GeneralizedLinearMixedModel`](../g-k/GeneralizedLinearMixedModel.md) returns).

## Examples

### Basic Examples

```ts
const m = fitglme([[1], [2], [3], [4]], [0, 0, 1, 1], ['a', 'a', 'b', 'b'], {});
m.kind; // => 'GeneralizedLinearMixedModel'
```

## See Also

[`GeneralizedLinearMixedModel`](../g-k/GeneralizedLinearMixedModel.md) documents the model object.
