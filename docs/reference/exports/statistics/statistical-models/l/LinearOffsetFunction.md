# LinearOffsetFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
LinearOffsetFunction(offset: number | readonly number[] | ((index: number, predictors?: readonly number[]) => number)): LinearOffsetSpec
```

**See Also:** [`CriterionFunction`](../a-c/CriterionFunction.md) · [`DispersionEstimatorFunction`](../d-e/DispersionEstimatorFunction.md) · [`DistanceFunction`](../d-e/DistanceFunction.md) · [`FitDegree`](../f/FitDegree.md) · [`LinkFunction`](LinkFunction.md) · [`Listable`](Listable.md) · [`NominalVariables`](../m-o/NominalVariables.md) · [`PerformanceGoal`](../p-r/PerformanceGoal.md)
<!-- END GENERATED -->

Linear-offset spec for regression and GLM fits.

## Details

- `LinearOffsetFunction(offset)` wraps the scalar, vector, or per-row `(index, predictors) => number` offset into the frozen `LinearOffsetSpec` that a GLM or regression fit adds to its linear predictor; the spec exposes `kind` and the wrapped `offset`.

## Examples

### Basic Examples

```ts
LinearOffsetFunction(1).kind; // => 'LinearOffsetFunction'
```

## See Also

[`LinkFunction`](LinkFunction.md) is the other GLM option wrapper of the file.
