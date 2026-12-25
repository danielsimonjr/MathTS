# ExponentialModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mathematica-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mathematica-models.ts)

**Surfaces:** functions export

**Usage**

```ts
ExponentialModel(options?: { offset?: boolean; }): NonlinearModelSpec
```

**See Also:** [`DecisionTreeModel`](DecisionTreeModel.md) · [`EstimatedVariogramModel`](EstimatedVariogramModel.md) · [`FittedModel`](../f/FittedModel.md) · [`FormulaModel`](../f/FormulaModel.md) · [`KernelModelFit`](../g-k/KernelModelFit.md) · [`LocalModelFit`](../l/LocalModelFit.md) · [`LogModel`](../l/LogModel.md) · [`ModelFit`](../m-o/ModelFit.md)
<!-- END GENERATED -->

Exponential-decay model spec for nonlinear fitting.

## Details

- `ExponentialModel(options?)` builds the `NonlinearModelSpec` `y = a * exp(-b * x) + c` with parameter names `a`, `b` (and `c` with `{ offset: true }`), ready for [`ModelFit`](../m-o/ModelFit.md).

## Examples

### Basic Examples

```ts
ExponentialModel().modelType; // => 'ExponentialModel'
```

## See Also

[`PowerModel`](../p-r/PowerModel.md) and [`LogModel`](../l/LogModel.md) are the other nonlinear specs.
