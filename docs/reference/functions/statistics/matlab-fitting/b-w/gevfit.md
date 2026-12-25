# gevfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-fitting/fit-estimates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-fitting/fit-estimates.ts)

**Surfaces:** functions export

**Usage**

```ts
gevfit(data: ArrayLike<number>, options?: number | FitEstimateOptions): FitEstimate
```

**See Also:** [`betafit`](betafit.md) · [`binofit`](binofit.md) · [`evfit`](evfit.md) · [`exponentialFit`](exponentialFit.md) · [`gamfit`](gamfit.md) · [`gpfit`](gpfit.md) · [`lognfit`](lognfit.md) · [`nbinfit`](nbinfit.md)
<!-- END GENERATED -->

Shape, scale and location of generalized extreme value data.

## Details

- SciPy has the shape `c = -k`. The limits are NaN for `k <= -1/2`, where the estimates have no normal asymptotic law.

## Examples

### Basic Examples

```ts
gevfit([1, 2, 3, 4, 5, 9])[0].length; // => 3
```

## See Also

{evfit@matlab-fitting} is the two-parameter form; {gpfit@matlab-fitting} tails the exceedances.
