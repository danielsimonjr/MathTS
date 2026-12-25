# LinkFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/descriptive-p2-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/descriptive-p2-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
LinkFunction(spec?: LinkFunctionName | { link: (mu: number) => number; inverse: (eta: number) => number; derivative: (mu: number) => number; }): LinkFunctionSpec
```

**See Also:** [`CriterionFunction`](../a-c/CriterionFunction.md) · [`DispersionEstimatorFunction`](../d-e/DispersionEstimatorFunction.md) · [`DistanceFunction`](../d-e/DistanceFunction.md) · [`FitDegree`](../f/FitDegree.md) · [`LinearOffsetFunction`](LinearOffsetFunction.md) · [`Listable`](Listable.md) · [`NominalVariables`](../m-o/NominalVariables.md) · [`PerformanceGoal`](../p-r/PerformanceGoal.md)
<!-- END GENERATED -->

Link-function spec for GLM fits.

## Details

- `LinkFunction(spec?)` with a name (`'Identity'`, `'Log'`, `'Logit'`, `'Probit'`, `'InverseSqrt'`, ...) or a custom `{ link, inverse, derivative }` triple returns the frozen `LinkFunctionSpec` a GLM fit reads as its link option (the name resolves to the built-in link with its inverse and derivative).

## Examples

### Basic Examples

```ts
LinkFunction().kind; // => 'LinkFunction'
```

## See Also

[`glm`](../g-k/glm.md) accepts the resolved link in a fit.
