# SpatialNoiseLevel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
SpatialNoiseLevel(nugget?: number | 'Automatic'): SpatialNoiseLevelSpec
```

**See Also:** [`CriterionFunction`](../a-c/CriterionFunction.md) · [`DispersionEstimatorFunction`](../d-e/DispersionEstimatorFunction.md) · [`DistanceFunction`](../d-e/DistanceFunction.md) · [`FitDegree`](../f/FitDegree.md) · [`LinearOffsetFunction`](../l/LinearOffsetFunction.md) · [`LinkFunction`](../l/LinkFunction.md) · [`Listable`](../l/Listable.md) · [`NominalVariables`](../m-o/NominalVariables.md)
<!-- END GENERATED -->

Nugget (measurement noise) spec for spatial fitting.

## Details

- `SpatialNoiseLevel(nugget?)` with a non-negative nugget (or the `'Automatic'` name) returns the frozen `SpatialNoiseLevelSpec` a spatial fit reads as its noise option.

## Examples

### Basic Examples

```ts
SpatialNoiseLevel(0.1).nugget; // => 0.1
```

## See Also

[`SpatialTrendFunction`](SpatialTrendFunction.md) is the mean-structure spec of the same family.
