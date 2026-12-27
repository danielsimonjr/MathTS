# fitDistribution

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/fit-distribution.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/fit-distribution.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
fitDistribution(name: DistributionName, input: readonly number[] | VectorMatrix | CensoredData, options?: FitDistributionOptions): FitDistributionResult
```

<!-- END GENERATED -->

Maximum-likelihood distribution fitting by family name (`fitdist` parity).

## Details

- `fitDistribution(name, data)` returns the fitted parameters plus the achieved log-likelihood; `normal`, `exponential`, `poisson`, and `lognormal` fit in closed form, `gamma` solves the Choi-Wette shape equation, and the remaining families use the extended fitters.

## Examples

### Basic Examples

```ts
fitDistribution('normal', [1, 2, 3, 4, 5]); // => {params: {mean: 3, std: 1.4142135623730951}, logLikelihood: -8.827560617423227}
```

## See Also

[`fit`](fit.md) is the general bounded-MLE form.
