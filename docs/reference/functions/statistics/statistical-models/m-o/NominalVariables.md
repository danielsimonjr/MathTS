# NominalVariables

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
NominalVariables(spec?: 'All' | 'None' | readonly (number | string)[]): NominalVariablesSpec
```

**See Also:** [`CriterionFunction`](../a-c/CriterionFunction.md) · [`DispersionEstimatorFunction`](../d-e/DispersionEstimatorFunction.md) · [`DistanceFunction`](../d-e/DistanceFunction.md) · [`FitDegree`](../f/FitDegree.md) · [`LinearOffsetFunction`](../l/LinearOffsetFunction.md) · [`LinkFunction`](../l/LinkFunction.md) · [`Listable`](../l/Listable.md) · [`PerformanceGoal`](../p-r/PerformanceGoal.md)
<!-- END GENERATED -->

Nominal-variable spec for regression designs.

## Details

- `NominalVariables(spec?)` with `'All'`, `'None'` (default) or a list of variable names or indices returns the frozen `NominalVariablesSpec` a regression design reads as its categorical-column option.

## Examples

### Basic Examples

```ts
NominalVariables('All').spec; // => 'All'
```

## See Also

[`designMatrix`](../d-e/designMatrix-2.md) applies the coding directly.
