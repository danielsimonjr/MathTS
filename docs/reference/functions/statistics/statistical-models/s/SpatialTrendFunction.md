# SpatialTrendFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
SpatialTrendFunction(spec?: SpatialTrendName | ((point: readonly number[]) => number[])): SpatialTrendSpec
```

**See Also:** [`CriterionFunction`](../a-c/CriterionFunction.md) · [`DispersionEstimatorFunction`](../d-e/DispersionEstimatorFunction.md) · [`DistanceFunction`](../d-e/DistanceFunction.md) · [`FitDegree`](../f/FitDegree.md) · [`LinearOffsetFunction`](../l/LinearOffsetFunction.md) · [`LinkFunction`](../l/LinkFunction.md) · [`Listable`](../l/Listable.md) · [`NominalVariables`](../m-o/NominalVariables.md)
<!-- END GENERATED -->

Trend (mean-structure) spec for spatial fitting.

## Details

- `SpatialTrendFunction(spec?)` with a trend name (`'Constant'`, `'Linear'`, `'Quadratic'`, ...) or a custom `(point) => number[]` basis returns the frozen `SpatialTrendSpec` a spatial fit reads as its mean-structure option.

## Examples

### Basic Examples

```ts
SpatialTrendFunction().kind; // => 'SpatialTrendFunction'
```

## See Also

[`SpatialNoiseLevel`](SpatialNoiseLevel.md) is the variance spec of the same family.
