# mle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/likelihood-estimation/custom-likelihood.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/likelihood-estimation/custom-likelihood.ts)

**Surfaces:** functions export

**Usage**

```ts
mle(data: ArrayLike<number>, options?: MleOptions): MleResult
```

**See Also:** [`mlecov`](mlecov.md)
<!-- END GENERATED -->

Maximum likelihood estimates of a named family or of a model given by its likelihood.

## Details

- Named families are those of `fitdist` except Kernel, plus Laplace, SkewNormal, T and VonMises.
- The normal and lognormal `sigma` is the maximum likelihood sigma (divisor `n`), while `fitdist` has the unbiased one. The `pci` limits are exact where the law of the estimate is known, and otherwise normal limits: on the log scale for a positive parameter of a named family, and on the plain scale for a custom model.
- Options: `distribution`, `pdf`, `logpdf`, `nloglf`, `censoring`, `frequency`, `start`, `lowerBound`, `upperBound`, `truncationBounds`, `alpha`; custom models need `start` and `lowerBound` where a parameter must stay positive.

## Examples

### Basic Examples

```ts
mle([1, 2, 3, 4, 5]).phat; // => [3, 1.4142135623730951]
mle([1, 2, 6], { logpdf: (x, rate) => Math.log(rate) - rate * x, start: 1, lowerBound: 0 }).phat; // => [0.3333333333333315]
```

## See Also

{mlecov@likelihood-estimation} gives the Hessian covariance, {negloglik@likelihood-estimation} the fitted nll, and {proflik@likelihood-estimation} the profile likelihood.
