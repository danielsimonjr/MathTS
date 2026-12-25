# ProbitModelFit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mathematica-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mathematica-models.ts)

**Surfaces:** functions export

**Usage**

```ts
ProbitModelFit(XInput: NativeMatrixInput<number[][]>, yInput: ScientificVector, options?: Omit<FitGlmOptions, 'distribution' | 'family' | 'link'>): ProbitModelFitObject
```

**See Also:** [`DecisionTreeModel`](../d-e/DecisionTreeModel.md) · [`EstimatedVariogramModel`](../d-e/EstimatedVariogramModel.md) · [`ExponentialModel`](../d-e/ExponentialModel.md) · [`FittedModel`](../f/FittedModel.md) · [`FormulaModel`](../f/FormulaModel.md) · [`KernelModelFit`](../g-k/KernelModelFit.md) · [`LocalModelFit`](../l/LocalModelFit.md) · [`LogModel`](../l/LogModel.md)
<!-- END GENERATED -->

Probit (normal-link) regression model object.

## Details

- `ProbitModelFit(X, y, options?)` fits the binomial GLM with the probit link over the design `X` (rows are observations) against the 0/1 response `y`; `options` follows the `FitGlmOptions` minus the family and link keys.
- The model object carries the GLM-style fields (`coefficients`, `stderr`, `tValues`, `pValues`, `covb`, `fittedValues`, the residual families, `deviance`, `aic`, `bic`, `predict`) plus the classifier methods `predictProba(Xnew)` and `predictClass(Xnew)`, and `report(alpha?)` for the parameter table.

## Examples

### Basic Examples

```ts
const m = ProbitModelFit([[1], [2], [3], [4]], [0, 0, 1, 1]);
[m.link, m.family]; // => ['probit', 'binomial']
```

## See Also

[`GeneralizedLinearModel`](../g-k/GeneralizedLinearModel.md) is the general family case.
