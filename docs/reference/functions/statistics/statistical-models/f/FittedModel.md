# FittedModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mathematica-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mathematica-models.ts)

**Surfaces:** functions export

**Usage**

```ts
FittedModel(dataOrModel: ModelFitDataInput | FittedModelObject, spec?: ParametricModelSpec | ModelFitShorthand, options?: ModelFitOptions): FittedModelObject
```

**See Also:** [`DecisionTreeModel`](../d-e/DecisionTreeModel.md) · [`EstimatedVariogramModel`](../d-e/EstimatedVariogramModel.md) · [`ExponentialModel`](../d-e/ExponentialModel.md) · [`FormulaModel`](FormulaModel.md) · [`KernelModelFit`](../g-k/KernelModelFit.md) · [`LocalModelFit`](../l/LocalModelFit.md) · [`LogModel`](../l/LogModel.md) · [`ModelFit`](../m-o/ModelFit.md)
<!-- END GENERATED -->

Fitted parametric model object (Wolfram `FittedModel`).

## Details

- `FittedModel(dataOrModel, spec?, options?)` fits the parametric spec (a spec object, a shorthand name such as `'linear'`, or a previously built model) to the data and returns the `FittedModelObject`: `kind`, `modelType`, `parameters` (with `paramNames`), `coefficients`, `stderr`, `tValues`, `pValues`, `covb`, `r2`, `adjR2`, `rss`, `sst`, `mse`, `rmse`, `dfResidual` and the `predict` readers.
- [`ModelFit`](../m-o/ModelFit.md) builds the same object under the Wolfram caller name.

## Examples

### Basic Examples

```ts
const m = FittedModel({ x: [1, 2, 3], y: [2, 4, 6] }, 'linear');
[Math.round(m.parameters[1] * 1e12) / 1e12, m.r2]; // => [2, 1]
```

## See Also

[`ModelFit`](../m-o/ModelFit.md) documents the model spec entries.
