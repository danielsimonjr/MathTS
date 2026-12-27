# CriterionFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
CriterionFunction(spec?: CriterionName | ((input: CriterionInput) => number)): CriterionFunctionSpec
```

**See Also:** [`DispersionEstimatorFunction`](../d-e/DispersionEstimatorFunction.md) · [`DistanceFunction`](../d-e/DistanceFunction.md) · [`FitDegree`](../f/FitDegree.md) · [`LinearOffsetFunction`](../l/LinearOffsetFunction.md) · [`LinkFunction`](../l/LinkFunction.md) · [`Listable`](../l/Listable.md) · [`NominalVariables`](../m-o/NominalVariables.md) · [`PerformanceGoal`](../p-r/PerformanceGoal.md)
<!-- END GENERATED -->

Clustering criterion spec for `FindClusters`-style fitting.

## Details

- `CriterionFunction(spec?)` with a criterion name (`'Automatic'`, `'SquaredSum-of-Squares'`, `'TotalSum-of-Squares'`, ...) or a custom `(input) => number` scorer returns the frozen `CriterionFunctionSpec` that a clustering call reads as its `Method` option.
- The spec exposes `kind`, the named criterion (or `custom`) and a `evaluate(input)` reader for the selected scorer.

## Examples

### Basic Examples

```ts
CriterionFunction().kind; // => 'CriterionFunction'
```

## See Also

[`kmeans`](../g-k/kmeans.md) is a typical consumer of a clustering criterion.
