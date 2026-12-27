# DispersionEstimatorFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
DispersionEstimatorFunction(spec?: DispersionEstimatorName | ((data: readonly number[]) => number)): DispersionEstimatorSpec
```

**See Also:** [`CriterionFunction`](../a-c/CriterionFunction.md) · [`DistanceFunction`](DistanceFunction.md) · [`FitDegree`](../f/FitDegree.md) · [`LinearOffsetFunction`](../l/LinearOffsetFunction.md) · [`LinkFunction`](../l/LinkFunction.md) · [`Listable`](../l/Listable.md) · [`NominalVariables`](../m-o/NominalVariables.md) · [`PerformanceGoal`](../p-r/PerformanceGoal.md)
<!-- END GENERATED -->

Dispersion estimator spec for GLM and count fits.

## Details

- `DispersionEstimatorFunction(spec?)` with a name (`‘Automatic’`, `'PearsonChiSquare'`, `'PearsonChiSquareDegreesOfFreedom'`, ...) or a custom `(data) => number` returns the frozen `DispersionEstimatorSpec` a GLM fit reads as its `EstimatedDispersion` option.

## Examples

### Basic Examples

```ts
DispersionEstimatorFunction().kind; // => 'DispersionEstimatorFunction'
```

## See Also

[`LinkFunction`](../l/LinkFunction.md) is the other named spec of the GLM option family.
