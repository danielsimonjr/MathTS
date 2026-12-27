# poissonDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/poisson.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/poisson.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
poissonDist(lambda: f64): Distribution
```

<!-- END GENERATED -->

Discrete Poisson distribution with rate `lambda`.

## Details

- The rate `lambda` must be positive.
- The PMF is `lambda^k e^-lambda / k!`; the CDF is the regularized upper incomplete gamma `Q(k+1, lambda)`.
- The mean and variance are both `lambda`; the skewness is `1/sqrt(lambda)` and the excess kurtosis is `1/lambda`.
- Every cumulant equals `lambda`.

## Examples

### Basic Examples

```ts
poissonDist(5).mean; // => 5
poissonDist(5).pmf(3); // => 0.1403738958142805
poissonDist(5).cdf(3); // => 0.26502591529736164
```

### Scope

```ts
poissonDist(5).variance; // => 5
poissonDist(5).skewness; // => 0.4472135954999579
poissonDist(5).kurtosis; // => 0.2
```

## See Also

[`binomialDist`](../a-b/binomialDist.md), [`compoundPoissonDist`](../c-d/compoundPoissonDist.md), [`geometricDist`](../g/geometricDist.md), and [`poissonBinomialDist`](../p-q/poissonBinomialDist.md).
