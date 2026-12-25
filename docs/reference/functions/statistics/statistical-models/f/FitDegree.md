# FitDegree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
FitDegree(degree: number | readonly number[]): FitDegreeSpec
```

**See Also:** [`CriterionFunction`](../a-c/CriterionFunction.md) · [`DispersionEstimatorFunction`](../d-e/DispersionEstimatorFunction.md) · [`DistanceFunction`](../d-e/DistanceFunction.md) · [`LinearOffsetFunction`](../l/LinearOffsetFunction.md) · [`LinkFunction`](../l/LinkFunction.md) · [`Listable`](../l/Listable.md) · [`NominalVariables`](../m-o/NominalVariables.md) · [`PerformanceGoal`](../p-r/PerformanceGoal.md)
<!-- END GENERATED -->

Degree-spec of a polynomial trend fit.

## Details

- `FitDegree(degree)` wraps a fixed degree (a number) or a candidate list for an automatic-degree search into the frozen `FitDegreeSpec` a spatial or trend fit reads as its degree option.

## Examples

### Basic Examples

```ts
FitDegree(2).degree; // => 2
```

## See Also

[`PolynomialModel`](../p-r/PolynomialModel.md) declares the full polynomial model instead.
