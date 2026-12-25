# LogModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mathematica-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mathematica-models.ts)

**Surfaces:** functions export

**Usage**

```ts
LogModel(options?: { shifted?: boolean; }): LinearBasisModelSpec | NonlinearModelSpec
```

**See Also:** [`DecisionTreeModel`](../d-e/DecisionTreeModel.md) · [`EstimatedVariogramModel`](../d-e/EstimatedVariogramModel.md) · [`ExponentialModel`](../d-e/ExponentialModel.md) · [`FittedModel`](../f/FittedModel.md) · [`FormulaModel`](../f/FormulaModel.md) · [`KernelModelFit`](../g-k/KernelModelFit.md) · [`LocalModelFit`](LocalModelFit.md) · [`ModelFit`](../m-o/ModelFit.md)
<!-- END GENERATED -->

Logarithmic model spec for nonlinear fitting.

## Details

- `LogModel(options?)` builds the model spec `y = a + b * log(x)` on the linear basis, or the shifted form `y = a + b * log(x + c)` with `{ shifted: true }`; the result feeds [`ModelFit`](../m-o/ModelFit.md).

## Examples

### Basic Examples

```ts
LogModel().linear; // => true
```

## See Also

[`ExponentialModel`](../d-e/ExponentialModel.md) and [`PowerModel`](../p-r/PowerModel.md) are the other nonlinear specs.
