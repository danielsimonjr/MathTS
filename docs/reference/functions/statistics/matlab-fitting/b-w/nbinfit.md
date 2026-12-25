# nbinfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-fitting/fit-estimates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-fitting/fit-estimates.ts)

**Surfaces:** functions export

**Usage**

```ts
nbinfit(data: ArrayLike<number>, options?: number | CompleteFitOptions): FitEstimate
```

**See Also:** [`betafit`](betafit.md) · [`binofit`](binofit.md) · [`evfit`](evfit.md) · [`exponentialFit`](exponentialFit.md) · [`gamfit`](gamfit.md) · [`gevfit`](gevfit.md) · [`gpfit`](gpfit.md) · [`lognfit`](lognfit.md)
<!-- END GENERATED -->

Parameters `r` and `p` of negative binomial counts of failures.

## Details

- The limits are normal, cut to the parameter space. When the variance of the data (divisor `n`) does not exceed the mean, the likelihood grows with `r` towards the Poisson law and the result is `[Infinity, 1]`; `poissfit` is the law to use there.

## Examples

### Basic Examples

```ts
nbinfit([0, 1, 1, 2, 4, 7, 12])[0].length; // => 2
```

## See Also

[`poissfit`](poissfit.md) fits the Poisson limit; [`nbinrnd`](../../named-distributions/i-q/nbinrnd.md) draws.
