# ModelFit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mathematica-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mathematica-models.ts)

**Surfaces:** functions export

**Usage**

```ts
ModelFit(data: ModelFitDataInput, spec?: ParametricModelSpec | ModelFitShorthand, options?: ModelFitOptions): FittedModelObject
```

**See Also:** [`DecisionTreeModel`](../d-e/DecisionTreeModel.md) · [`EstimatedVariogramModel`](../d-e/EstimatedVariogramModel.md) · [`ExponentialModel`](../d-e/ExponentialModel.md) · [`FittedModel`](../f/FittedModel.md) · [`FormulaModel`](../f/FormulaModel.md) · [`KernelModelFit`](../g-k/KernelModelFit.md) · [`LocalModelFit`](../l/LocalModelFit.md) · [`LogModel`](../l/LogModel.md)
<!-- END GENERATED -->

Fits a parametric model to data (Wolfram `ModelFit`).

## Details

- `ModelFit(data, spec?, options?)` fits the spec — a spec object built by [`PolynomialModel`](../p-r/PolynomialModel.md), [`ExponentialModel`](../d-e/ExponentialModel.md), [`FormulaModel`](../f/FormulaModel.md) and family, or a shorthand name (`'linear'`, `'quadratic'`, ...), with a model or spec entry accepted as `dataOrModel` — and returns the `FittedModelObject`: `parameters`, `paramNames`, `stderr`, `tValues`, `pValues`, `covb`, `r2`, `adjR2`, `rss`, `mse`, `rmse`, `dfResidual` and the `predict` readers.

## Examples

### Basic Examples

```ts
const m = ModelFit(
  [
    [1, 1],
    [2, 2],
    [3, 3],
  ],
  'linear'
);
[Math.round(m.parameters[1] * 1e12) / 1e12, m.r2]; // => [1, 1]
```

## See Also

[`ModelFitReport`](ModelFitReport.md) tabulates the fit, and [`FittedModel`](../f/FittedModel.md) is the same call.
