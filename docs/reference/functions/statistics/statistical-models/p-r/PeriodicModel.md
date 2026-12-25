# PeriodicModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mathematica-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mathematica-models.ts)

**Surfaces:** functions export

**Usage**

```ts
PeriodicModel(options?: { harmonics?: number; period?: number; omega?: number; }): LinearBasisModelSpec
```

**See Also:** [`DecisionTreeModel`](../d-e/DecisionTreeModel.md) · [`EstimatedVariogramModel`](../d-e/EstimatedVariogramModel.md) · [`ExponentialModel`](../d-e/ExponentialModel.md) · [`FittedModel`](../f/FittedModel.md) · [`FormulaModel`](../f/FormulaModel.md) · [`KernelModelFit`](../g-k/KernelModelFit.md) · [`LocalModelFit`](../l/LocalModelFit.md) · [`LogModel`](../l/LogModel.md)
<!-- END GENERATED -->

Periodic (harmonic) model spec for linear fitting.

## Details

- `PeriodicModel(options?)` builds the linear-basis model of `harmonics` (default `1`) sine and cosine pairs at `omega` (default `1`) — `offset` and harmonics form the basis functions that [`ModelFit`](../m-o/ModelFit.md) fits by least squares.

## Examples

### Basic Examples

```ts
PeriodicModel({ harmonics: 2 }).linear; // => true
```

## See Also

[`PolynomialModel`](PolynomialModel.md) is the polynomial basis, and [`LogModel`](../l/LogModel.md) the logarithmic one.
