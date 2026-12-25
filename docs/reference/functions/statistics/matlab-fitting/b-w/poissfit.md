# poissfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-fitting/fit-estimates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-fitting/fit-estimates.ts)

**Surfaces:** functions export

**Usage**

```ts
poissfit(data: ArrayLike<number>, options?: number | CompleteFitOptions): ScalarFitEstimate
```

**See Also:** [`betafit`](betafit.md) · [`binofit`](binofit.md) · [`evfit`](evfit.md) · [`exponentialFit`](exponentialFit.md) · [`gamfit`](gamfit.md) · [`gevfit`](gevfit.md) · [`gpfit`](gpfit.md) · [`lognfit`](lognfit.md)
<!-- END GENERATED -->

Mean of Poisson counts, as `[lambda, [lower, upper]]`.

## Details

- The limits are exact when the sum of the counts is below 100, and normal limits otherwise; `fitdist(data, 'Poisson').paramci()` always gives the exact ones.

## Examples

### Basic Examples

```ts
poissfit([1, 2, 3, 4])[0]; // => 2.5
```

## See Also

[`nbinfit`](nbinfit.md) fits the negative binomial form; [`poissonPMF`](../../api-bindings/b-s/poissonPMF.md) is the mass.
