# exponentialFit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-fitting/fit-estimates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-fitting/fit-estimates.ts)

**Surfaces:** functions export

**Usage**

```ts
exponentialFit(data: ArrayLike<number>, options?: number | FitEstimateOptions): ScalarFitEstimate
```

**See Also:** [`betafit`](betafit.md) · [`binofit`](binofit.md) · [`evfit`](evfit.md) · [`gamfit`](gamfit.md) · [`gevfit`](gevfit.md) · [`gpfit`](gpfit.md) · [`lognfit`](lognfit.md) · [`nbinfit`](nbinfit.md)
<!-- END GENERATED -->

Mean of exponential data, with exact chi-square limits.

## Details

- The name is `expFit` in MATLAB, whose name here is an exponential curve fit; with censoring the mean is the total time over the number of exact observations. The observations must not be negative.

## Examples

### Basic Examples

```ts
exponentialFit([1, 2, 3, 4])[0]; // => 2.5
```

## See Also

[`explike`](explike.md) scores the fit; [`reliabilityDist`](../../process-distributions/r-s/reliabilityDist.md) builds systems of such lifetimes.
