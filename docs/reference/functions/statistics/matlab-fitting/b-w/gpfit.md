# gpfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-fitting/fit-estimates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-fitting/fit-estimates.ts)

**Surfaces:** functions export

**Usage**

```ts
gpfit(data: ArrayLike<number>, options?: number | FitEstimateOptions): FitEstimate
```

**See Also:** [`betafit`](betafit.md) · [`binofit`](binofit.md) · [`evfit`](evfit.md) · [`exponentialFit`](exponentialFit.md) · [`gamfit`](gamfit.md) · [`gevfit`](gevfit.md) · [`lognfit`](lognfit.md) · [`nbinfit`](nbinfit.md)
<!-- END GENERATED -->

Tail index and scale of generalized Pareto data with the threshold 0.

## Details

- Subtract another threshold from the data first, or use `fitdist(data, 'GeneralizedPareto', { theta })`. The limits are NaN for `k <= -1/2`, and data whose likelihood grows without limit (`k` near -1 and below) throw a RangeError.

## Examples

### Basic Examples

```ts
gpfit([0.5, 1, 1.5, 3, 8])[0].length; // => 2
```

## See Also

[`gplike`](gplike.md) scores the fit; [`gprnd`](../../named-distributions/b-h/gprnd.md) draws.
