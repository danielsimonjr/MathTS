# EstimatedVariogramModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mathematica-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mathematica-models.ts)

**Surfaces:** functions export

**Usage**

```ts
EstimatedVariogramModel(coordsInput: NativeMatrixInput<number[][]> | ScientificVector, valuesInput: ScientificVector, options?: EstimatedVariogramOptions): EstimatedVariogramModelObject
```

**See Also:** [`DecisionTreeModel`](DecisionTreeModel.md) · [`ExponentialModel`](ExponentialModel.md) · [`FittedModel`](../f/FittedModel.md) · [`FormulaModel`](../f/FormulaModel.md) · [`KernelModelFit`](../g-k/KernelModelFit.md) · [`LocalModelFit`](../l/LocalModelFit.md) · [`LogModel`](../l/LogModel.md) · [`ModelFit`](../m-o/ModelFit.md)
<!-- END GENERATED -->

Fits a variogram model to spatial observations.

## Details

- `EstimatedVariogramModel(coords, values, options?)` takes the observation coordinates (one point per row) and their values, bins the pairwise semivariances into lags, fits the variogram family of [`VariogramModel`](../t-x/VariogramModel.md) (`options.type` or an automatic pick) and returns the `EstimatedVariogramModelObject`: the `model` object, its `type`, `nugget`, `sill`, `range`, the `lags` and `semivariance` bins with `pairCounts`, the fit `rss`, and the `evaluate(r)` and `covariance(r)` readers.

## Examples

### Basic Examples

```ts
const m = EstimatedVariogramModel(
  [
    [0, 0],
    [1, 0],
    [2, 0],
  ],
  [1, 2, 3]
);
[Math.round(m.nugget * 1e12) / 1e12, m.type]; // => [0.04968472082, 'spherical']
```

## See Also

[`VariogramModel`](../t-x/VariogramModel.md) builds the fixed-parameter spec it estimates.
