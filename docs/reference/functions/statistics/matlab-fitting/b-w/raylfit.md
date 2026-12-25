# raylfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-fitting/fit-estimates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-fitting/fit-estimates.ts)

**Surfaces:** functions export

**Usage**

```ts
raylfit(data: ArrayLike<number>, options?: number | FitEstimateOptions): ScalarFitEstimate
```

**See Also:** [`betafit`](betafit.md) · [`binofit`](binofit.md) · [`evfit`](evfit.md) · [`exponentialFit`](exponentialFit.md) · [`gamfit`](gamfit.md) · [`gevfit`](gevfit.md) · [`gpfit`](gpfit.md) · [`lognfit`](lognfit.md)
<!-- END GENERATED -->

Scale of Rayleigh data, with exact chi-square limits.

## Details

- The observations must be positive.

## Examples

### Basic Examples

```ts
raylfit([1, 1, 2, 4])[0]; // => 1.6583123951777
```

## See Also

[`raylrnd`](../../named-distributions/r-w/raylrnd.md) draws; [`wblfit`](wblfit.md) is the shape-carrying parent.
