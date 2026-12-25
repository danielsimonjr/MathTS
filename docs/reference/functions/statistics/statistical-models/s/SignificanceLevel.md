# SignificanceLevel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
SignificanceLevel(alpha?: number): SignificanceLevelSpec
```

**See Also:** [`CriterionFunction`](../a-c/CriterionFunction.md) · [`DispersionEstimatorFunction`](../d-e/DispersionEstimatorFunction.md) · [`DistanceFunction`](../d-e/DistanceFunction.md) · [`FitDegree`](../f/FitDegree.md) · [`LinearOffsetFunction`](../l/LinearOffsetFunction.md) · [`LinkFunction`](../l/LinkFunction.md) · [`Listable`](../l/Listable.md) · [`NominalVariables`](../m-o/NominalVariables.md)
<!-- END GENERATED -->

Significance-level spec for testing calls.

## Details

- `SignificanceLevel(alpha?)` wraps a probability in `(0, 1)` (default `0.05`) into the frozen `SignificanceLevelSpec` a test reads as its alpha option.

## Examples

### Basic Examples

```ts
SignificanceLevel(0.01).alpha; // => 0.01
```

## See Also

[`PerformanceGoal`](../p-r/PerformanceGoal.md) is the sibling option of the family.
