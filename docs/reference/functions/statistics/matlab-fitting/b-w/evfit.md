# evfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-fitting/fit-estimates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-fitting/fit-estimates.ts)

**Surfaces:** functions export

**Usage**

```ts
evfit(data: ArrayLike<number>, options?: number | FitEstimateOptions): FitEstimate
```

**See Also:** [`betafit`](betafit.md) · [`binofit`](binofit.md) · [`exponentialFit`](exponentialFit.md) · [`gamfit`](gamfit.md) · [`gevfit`](gevfit.md) · [`gpfit`](gpfit.md) · [`lognfit`](lognfit.md) · [`nbinfit`](nbinfit.md)
<!-- END GENERATED -->

Location and scale of extreme value data: the law of minima.

## Details

- This is the law of minima, `F(x) = 1 - exp(-exp((x - mu) / sigma))`; for maxima change the sign of the data and of `mu`. The observations must not all be equal.

## Examples

### Basic Examples

```ts
evfit([1, 2, 3, 4, 5])[0]; // => [3.703392171131045, 1.2666532222367497]
```

## See Also

{evlike@matlab-fitting} scores the fit; {gevfit@matlab-fitting} generalizes it.
