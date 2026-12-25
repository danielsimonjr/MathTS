# lognfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-fitting/fit-estimates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-fitting/fit-estimates.ts)

**Surfaces:** functions export

**Usage**

```ts
lognfit(data: ArrayLike<number>, options?: number | FitEstimateOptions): FitEstimate
```

**See Also:** [`betafit`](betafit.md) · [`binofit`](binofit.md) · [`evfit`](evfit.md) · [`exponentialFit`](exponentialFit.md) · [`gamfit`](gamfit.md) · [`gevfit`](gevfit.md) · [`gpfit`](gpfit.md) · [`nbinfit`](nbinfit.md)
<!-- END GENERATED -->

Parameters of lognormal data: the `normfit` of the logarithms.

## Details

- The observations must be positive; censoring and `frequency` work as in `normfit`.

## Examples

### Basic Examples

```ts
lognfit([1, Math.E, Math.E ** 2])[0]; // => [1, 1]
```

## See Also

{lognlike@matlab-fitting} scores the fit; {normfit@matlab-fitting} is the plain form.
