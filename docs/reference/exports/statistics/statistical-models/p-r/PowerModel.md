# PowerModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mathematica-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mathematica-models.ts)

**Surfaces:** functions export

**Usage**

```ts
PowerModel(options?: { offset?: boolean; }): NonlinearModelSpec
```

**See Also:** [`DecisionTreeModel`](../d-e/DecisionTreeModel.md) · [`EstimatedVariogramModel`](../d-e/EstimatedVariogramModel.md) · [`ExponentialModel`](../d-e/ExponentialModel.md) · [`FittedModel`](../f/FittedModel.md) · [`FormulaModel`](../f/FormulaModel.md) · [`KernelModelFit`](../g-k/KernelModelFit.md) · [`LocalModelFit`](../l/LocalModelFit.md) · [`LogModel`](../l/LogModel.md)
<!-- END GENERATED -->

Power-law model spec for nonlinear fitting.

## Details

- `PowerModel(options?)` builds the `NonlinearModelSpec` `y = a * x^b` (with the offset form `y = a * x^b + c` at `{ offset: true }`), ready for [`ModelFit`](../m-o/ModelFit.md).

## Examples

### Basic Examples

```ts
PowerModel().modelType; // => 'PowerModel'
```

## See Also

[`ExponentialModel`](../d-e/ExponentialModel.md) and [`LogModel`](../l/LogModel.md) are the other nonlinear specs.
