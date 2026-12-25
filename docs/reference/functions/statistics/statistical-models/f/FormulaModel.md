# FormulaModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mathematica-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mathematica-models.ts)

**Surfaces:** functions export

**Usage**

```ts
FormulaModel(config: FormulaModelInput): ParametricModelSpec
```

**See Also:** [`DecisionTreeModel`](../d-e/DecisionTreeModel.md) · [`EstimatedVariogramModel`](../d-e/EstimatedVariogramModel.md) · [`ExponentialModel`](../d-e/ExponentialModel.md) · [`FittedModel`](FittedModel.md) · [`KernelModelFit`](../g-k/KernelModelFit.md) · [`LocalModelFit`](../l/LocalModelFit.md) · [`LogModel`](../l/LogModel.md) · [`ModelFit`](../m-o/ModelFit.md)
<!-- END GENERATED -->

Custom linear-basis or nonlinear formula model spec.

## Details

- `FormulaModel({ basis, paramNames?, name? })` declares a linear model over the basis functions `phi_k(x)`; `FormulaModel({ evaluate, initialParams, ... })` declares a nonlinear model around the parametric function `f(x, params)`. Both return the frozen `ParametricModelSpec` consumed by [`ModelFit`](../m-o/ModelFit.md).
- The spec exposes `kind: 'FormulaModel'`, `modelType` (the `name` or the automatic label), `linear`, `basis` or `evaluate` with `initialParams`, and `fit(data, options?)` to fit it in one call.

## Examples

### Basic Examples

```ts
const s = FormulaModel({ basis: [(x) => 1, (x) => x] });
[s.linear, s.paramNames]; // => [true, ['p0', 'p1']]
```

## See Also

[`ModelFit`](../m-o/ModelFit.md) fits the spec, and [`PolynomialModel`](../p-r/PolynomialModel.md) is the built-in basis.
