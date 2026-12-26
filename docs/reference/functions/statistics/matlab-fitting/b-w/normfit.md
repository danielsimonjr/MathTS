# normfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-fitting/fit-estimates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-fitting/fit-estimates.ts)

**Surfaces:** functions export

**Usage**

```ts
normfit(data: ArrayLike<number>, options?: number | FitEstimateOptions): FitEstimate
```

**See Also:** [`betafit`](betafit.md) · [`binofit`](binofit.md) · [`evfit`](evfit.md) · [`exponentialFit`](exponentialFit.md) · [`gamfit`](gamfit.md) · [`gevfit`](gevfit.md) · [`gpfit`](gpfit.md) · [`lognfit`](lognfit.md)
<!-- END GENERATED -->

Mean and standard deviation of normal data, as `[parmhat, parmci]`.

## Details

- The `sigma` of complete data is the square root of the unbiased variance; with censoring it is the maximum likelihood estimate. The limits of complete data are exact (Student t and chi-square); equal observations give `sigma = 0` and one observation infinite limits.
- The second argument is the significance level `alpha` (default 0.05) or `{ alpha, censoring, frequency }`. The two rows of `parmci` hold the lower and upper limits, with columns ordered as `[mu, sigma]`.

## Examples

### Basic Examples

```ts
normfit([2, 4, 4, 4, 5, 5, 7, 9])[0]; // => [5, 2.138089935299395]
```

### Options

Read a 90% confidence interval for the mean from the first column of the two limit rows.

```ts
const [, [lower, upper]] = normfit([2, 4, 4, 4, 5, 5, 7, 9], 0.1);
[lower[0], upper[0]]; // => [3.5678331919051978, 6.432166808094802]
```

## See Also

[`normlike`](normlike.md) scores the fit; [`paramci`](paramci.md) re-reads the limits; [`mle`](../../likelihood-estimation/m-p/mle.md) is the custom-model form.
