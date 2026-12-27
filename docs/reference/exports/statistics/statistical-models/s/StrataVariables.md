# StrataVariables

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
StrataVariables(variables: number | string | readonly (number | string)[]): StrataVariablesSpec
```

**See Also:** [`CriterionFunction`](../a-c/CriterionFunction.md) · [`DispersionEstimatorFunction`](../d-e/DispersionEstimatorFunction.md) · [`DistanceFunction`](../d-e/DistanceFunction.md) · [`FitDegree`](../f/FitDegree.md) · [`LinearOffsetFunction`](../l/LinearOffsetFunction.md) · [`LinkFunction`](../l/LinkFunction.md) · [`Listable`](../l/Listable.md) · [`NominalVariables`](../m-o/NominalVariables.md)
<!-- END GENERATED -->

Strata spec for grouped inference.

## Details

- `StrataVariables(variables)` wraps the stratum index, name or list into the frozen `StrataVariablesSpec` that a stratified test reads as its grouping option.

## Examples

### Basic Examples

```ts
StrataVariables(3).variables; // => [3]
```

## See Also

[`NominalVariables`](../m-o/NominalVariables.md) is the categorical-column spec of the same option family.
