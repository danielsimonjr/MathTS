# survivalFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
survivalFunction(distOrModel: Distribution | SurvivalModel, x: f64): f64
survivalFunction(distOrModel: Distribution | SurvivalModel, x: readonly f64[] | Float64Array): f64[]
```

**See Also:** [`ccdf`](../b-i/ccdf.md) · [`cdf`](../b-i/cdf.md) · [`centralMomentGeneratingFunction`](../b-i/centralMomentGeneratingFunction.md) · [`characteristicFunction`](../b-i/characteristicFunction.md) · [`cumulant`](../b-i/cumulant.md) · [`cumulantGeneratingFunction`](../b-i/cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](../b-i/factorialMomentGeneratingFunction.md) · [`hazardFunction`](../b-i/hazardFunction.md)
<!-- END GENERATED -->

Survival function `P(X > x)` of a distribution or a fitted survival model.

## Details

- `survivalFunction(distOrModel, x)` reads a plain `Distribution` or a fitted `SurvivalModel` of Kaplan-Meier.

## Examples

### Basic Examples

```ts
survivalFunction(exponentialDist(1), 1); // => 0.36787944117144233
```

## See Also

[`sf`](sf.md) is the SciPy name; [`survivalModelFit`](../../survival-analysis/a-s/survivalModelFit.md) fits the model form.
