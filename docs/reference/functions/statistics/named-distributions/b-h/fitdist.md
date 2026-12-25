# fitdist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/fitdist.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/fitdist.ts)

**Surfaces:** functions export

**Usage**

```ts
fitdist(data: ArrayLike<number>, name: string, options?: FitdistOptions): FittedDistribution
```

<!-- END GENERATED -->

Maximum-likelihood fit of a named family, returning the distribution object with the estimates.

## Details

- `fitdist(data, name, options?)` returns the distribution object itself, carrying `parameterValues`, `parameterNames`, the covariance, `paramci`, `negloglik`, `truncate`, `iqr` and `random`; the `sigma` of a complete normal or lognormal sample is the square root of the unbiased variance.
- Families: Beta, Binomial, BirnbaumSaunders, Burr, Exponential, ExtremeValue, F, Gamma, GeneralizedExtremeValue, GeneralizedPareto, Geometric, HalfNormal, InverseGaussian, Kernel, Logistic, Loglogistic, Lognormal, Nakagami, NegativeBinomial, Normal, Poisson, Rayleigh, Rician, Stable, tLocationScale and Weibull. Options carry censoring, frequencies and known parameters.

## Examples

### Basic Examples

```ts
const d = fitdist([1, 2, 3, 4, 5], 'Normal');
d.parameterValues; // => [3, 1.5811388300841898]
```

## See Also

[`paramci`](../../matlab-fitting/b-w/paramci.md) widens the limits; [`mle`](../../likelihood-estimation/m-p/mle.md) fits a custom model.
