# PolynomialModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mathematica-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mathematica-models.ts)

**Surfaces:** functions export

**Usage**

```ts
PolynomialModel(degree?: number): LinearBasisModelSpec
```

**See Also:** [`DecisionTreeModel`](../d-e/DecisionTreeModel.md) · [`EstimatedVariogramModel`](../d-e/EstimatedVariogramModel.md) · [`ExponentialModel`](../d-e/ExponentialModel.md) · [`FittedModel`](../f/FittedModel.md) · [`FormulaModel`](../f/FormulaModel.md) · [`KernelModelFit`](../g-k/KernelModelFit.md) · [`LocalModelFit`](../l/LocalModelFit.md) · [`LogModel`](../l/LogModel.md)
<!-- END GENERATED -->

Polynomial model spec for linear fitting.

## Details

- `PolynomialModel(degree?)` (default degree `1`) builds the `LinearBasisModelSpec` whose basis functions are the powers `x^0, x^1, ..., x^degree`, ready for [`ModelFit`](../m-o/ModelFit.md).

## Examples

### Basic Examples

```ts
PolynomialModel(2).linear; // => true
```

## See Also

[`PeriodicModel`](PeriodicModel.md) and [`FormulaModel`](../f/FormulaModel.md) define other linear bases.
