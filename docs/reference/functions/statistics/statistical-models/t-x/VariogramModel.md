# VariogramModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mathematica-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mathematica-models.ts)

**Surfaces:** functions export

**Usage**

```ts
VariogramModel(type?: VariogramType, params?: VariogramParams): VariogramModelObject
```

**See Also:** [`DecisionTreeModel`](../d-e/DecisionTreeModel.md) · [`EstimatedVariogramModel`](../d-e/EstimatedVariogramModel.md) · [`ExponentialModel`](../d-e/ExponentialModel.md) · [`FittedModel`](../f/FittedModel.md) · [`FormulaModel`](../f/FormulaModel.md) · [`KernelModelFit`](../g-k/KernelModelFit.md) · [`LocalModelFit`](../l/LocalModelFit.md) · [`LogModel`](../l/LogModel.md)
<!-- END GENERATED -->

Variogram model spec of a spatial field.

## Details

- `VariogramModel(type?, params?)` builds the frozen variogram spec from a type name (`'spherical'`, `'exponential'`, `'gaussian'`, `'cubic'`, `'wave'`, `'constant'`, ...), with `params.nugget`, `params.sill` and `params.range` (defaults `0`, `1`, `1`).
- The object exposes `kind`, `type`, `nugget`, `sill`, `range` and the `evaluate(r)` and `covariance(r)` readers; [`EstimatedVariogramModel`](../d-e/EstimatedVariogramModel.md) fits these parameters to data.

## Examples

### Basic Examples

```ts
const m = VariogramModel('spherical');
[m.type, m.range]; // => ['spherical', 1]
```

## See Also

[`EstimatedVariogramModel`](../d-e/EstimatedVariogramModel.md) fits the parameters.
