# hazardFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
hazardFunction(distOrModel: Distribution | SurvivalModel, x: f64): f64
hazardFunction(distOrModel: Distribution | SurvivalModel, x: readonly f64[] | Float64Array): f64[]
```

**See Also:** [`ccdf`](ccdf.md) · [`cdf`](cdf.md) · [`centralMomentGeneratingFunction`](centralMomentGeneratingFunction.md) · [`characteristicFunction`](characteristicFunction.md) · [`cumulant`](cumulant.md) · [`cumulantGeneratingFunction`](cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](factorialMomentGeneratingFunction.md) · [`iccdf`](iccdf.md)
<!-- END GENERATED -->

Hazard function `h(x) = f(x) / S(x)` of a distribution or fitted survival model.

## Details

- `hazardFunction(distOrModel, x)` reads a plain `Distribution` or a Kaplan-Meier model.

## Examples

### Basic Examples

```ts
hazardFunction(exponentialDist(1), 1); // => 1
```

## See Also

[`survivalFunction`](../l-t/survivalFunction.md) is the denominator; [`meanfailtime`](../../survival-analysis/a-s/meanfailtime.md) integrates the survival.
