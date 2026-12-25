# wblfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-fitting/fit-estimates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-fitting/fit-estimates.ts)

**Surfaces:** functions export

**Usage**

```ts
wblfit(data: ArrayLike<number>, options?: number | FitEstimateOptions): FitEstimate
```

**See Also:** [`betafit`](betafit.md) · [`binofit`](binofit.md) · [`evfit`](evfit.md) · [`exponentialFit`](exponentialFit.md) · [`gamfit`](gamfit.md) · [`gevfit`](gevfit.md) · [`gpfit`](gpfit.md) · [`lognfit`](lognfit.md)
<!-- END GENERATED -->

Scale `a` and shape `b` of Weibull data.

## Details

- The observations must be positive and not all equal; censoring and `frequency` work as in `normfit`.

## Examples

### Basic Examples

```ts
wblfit([1, 2, 3, 4, 5])[0]; // => [3.3942907181094863, 2.293806670712317]
```

## See Also

[`wbllike`](wbllike.md) scores the fit; [`fitacclife`](../../survival-analysis/a-s/fitacclife.md) fits the stress form.
