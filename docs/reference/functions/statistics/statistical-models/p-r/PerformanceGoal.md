# PerformanceGoal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
PerformanceGoal(goal?: PerformanceGoalName): PerformanceGoalSpec
```

**See Also:** [`CriterionFunction`](../a-c/CriterionFunction.md) · [`DispersionEstimatorFunction`](../d-e/DispersionEstimatorFunction.md) · [`DistanceFunction`](../d-e/DistanceFunction.md) · [`FitDegree`](../f/FitDegree.md) · [`LinearOffsetFunction`](../l/LinearOffsetFunction.md) · [`LinkFunction`](../l/LinkFunction.md) · [`Listable`](../l/Listable.md) · [`NominalVariables`](../m-o/NominalVariables.md)
<!-- END GENERATED -->

Performance-goal spec (accuracy/speed trade-off) for fitting calls.

## Details

- `PerformanceGoal(goal?)` with `'Quality'`, `'Speed'` or `'Automatic'` (default) returns the frozen `PerformanceGoalSpec` a fitting call reads as its `PerformanceGoal` option.

## Examples

### Basic Examples

```ts
PerformanceGoal('Speed').goal; // => 'Speed'
```

## See Also

[`SignificanceLevel`](../s/SignificanceLevel.md) is the other named option of the family.
