# DistanceFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
DistanceFunction(spec?: DistanceFunctionName | ((a: readonly number[], b: readonly number[]) => number)): DistanceFunctionSpec
```

**See Also:** [`CriterionFunction`](../a-c/CriterionFunction.md) · [`DispersionEstimatorFunction`](DispersionEstimatorFunction.md) · [`FitDegree`](../f/FitDegree.md) · [`LinearOffsetFunction`](../l/LinearOffsetFunction.md) · [`LinkFunction`](../l/LinkFunction.md) · [`Listable`](../l/Listable.md) · [`NominalVariables`](../m-o/NominalVariables.md) · [`PerformanceGoal`](../p-r/PerformanceGoal.md)
<!-- END GENERATED -->

Distance-function spec for clustering and spatial calls.

## Details

- `DistanceFunction(spec?)` with a metric name (Euclidean, Manhattan, Chebyshev, CosineDistance, ...) or a custom `(a, b) => number` returns the frozen `DistanceFunctionSpec` whose `evaluate(a, b)` applies the metric (a name resolves to the built-in pairwise distance implementation).

## Examples

### Basic Examples

```ts
const d = DistanceFunction();
Math.round(d.evaluate([0, 0], [3, 4]) * 1e12) / 1e12; // => 5
```

## See Also

[`pdist`](../../spatial-clustering/i-p/pdist.md) lists the same metric names pairwise.
