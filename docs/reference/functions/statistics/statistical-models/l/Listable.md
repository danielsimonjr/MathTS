# Listable

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
Listable<T, R>(fn: (...args: readonly T[]) => R): (...args: readonly NestedList<T>[]) => NestedList<R>
```

**See Also:** [`CriterionFunction`](../a-c/CriterionFunction.md) · [`DispersionEstimatorFunction`](../d-e/DispersionEstimatorFunction.md) · [`DistanceFunction`](../d-e/DistanceFunction.md) · [`FitDegree`](../f/FitDegree.md) · [`LinearOffsetFunction`](LinearOffsetFunction.md) · [`LinkFunction`](LinkFunction.md) · [`NominalVariables`](../m-o/NominalVariables.md) · [`PerformanceGoal`](../p-r/PerformanceGoal.md)
<!-- END GENERATED -->

Lifts a scalar function to nested lists.

## Details

- `Listable(fn)` returns a wrapper that applies `fn` elementwise over its arguments, recursing into nested lists so matrix-shaped inputs produce matrix-shaped outputs. The returned wrapper has no side effects beyond the calls to `fn`.

## Examples

### Basic Examples

```ts
const twice = Listable((a) => a * 2);
twice([1, 2]); // => [2, 4]
```

## See Also

[`DistanceFunction`](../d-e/DistanceFunction.md) is a wrapped metric built by the same option-family pattern.
