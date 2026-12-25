# fitlme

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mixed-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mixed-models.ts)

**Surfaces:** functions export

**Usage**

```ts
fitlme(data: MixedModelTabularData, formula: string, options?: FitLmeOptions): LinearMixedModelObject
fitlme(X: NativeMatrixInput<number[][]>, y: ScientificVector, group: readonly (string | number)[], options?: FitLmeOptions): LinearMixedModelObject
```

**See Also:** [`GeneralizedLinearMixedModel`](../g-k/GeneralizedLinearMixedModel.md) · [`LinearMixedModel`](../l/LinearMixedModel.md) · [`covarianceParameters`](../a-c/covarianceParameters.md) · [`fitglme`](fitglme.md) · [`fitlmematrix`](fitlmematrix.md) · [`fixedEffects`](fixedEffects.md) · [`randomEffects`](../p-r/randomEffects.md)
<!-- END GENERATED -->

Fits a linear mixed model (MATLAB `fitlme` name).

## Details

- `fitlme(data, formula, options?)` fits the LMM of a tabular dataset against the model `formula`; `fitlme(X, y, group, options?)` is the matrix form with one grouping category per row. The result is the `LinearMixedModelObject` (the same object [`LinearMixedModel`](../l/LinearMixedModel.md) returns).

## Examples

### Basic Examples

```ts
const m = fitlme([[1], [2], [3], [4]], [2, 3.9, 6, 8.2], ['a', 'a', 'b', 'b'], {});
m.kind; // => 'LinearMixedModel'
```

## See Also

[`fitlmematrix`](fitlmematrix.md) passes the random-effect design explicitly.
