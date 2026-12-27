# gamfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-fitting/fit-estimates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-fitting/fit-estimates.ts)

**Surfaces:** functions export

**Usage**

```ts
gamfit(data: ArrayLike<number>, options?: number | FitEstimateOptions): FitEstimate
```

**See Also:** [`betafit`](betafit.md) · [`binofit`](binofit.md) · [`evfit`](evfit.md) · [`exponentialFit`](exponentialFit.md) · [`gevfit`](gevfit.md) · [`gpfit`](gpfit.md) · [`lognfit`](lognfit.md) · [`nbinfit`](nbinfit.md)
<!-- END GENERATED -->

Shape `a` and scale `b` of gamma data.

## Details

- The observations must be positive and not all equal; the limits follow the normal form of the parameter covariance.

## Examples

### Basic Examples

```ts
gamfit([1, 2, 3, 2])[0]; // => [7.114659249976668, 0.28110973832043445]
```

## See Also

[`gamlike`](gamlike.md) scores the fit; [`gammaPDF`](../../api-bindings/b-s/gammaPDF.md) is the density in the rate form.
