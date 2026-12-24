# dirichletMultinomialDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/multivariate-families/dirichlet-multinomial.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/multivariate-families/dirichlet-multinomial.ts)

**Surfaces:** functions export

**Usage**

```ts
dirichletMultinomialDist(alpha: ArrayLike<number>, n: number): DirichletMultinomialDistribution
```

<!-- END GENERATED -->

Dirichlet-multinomial distribution: counts of `n` trials with Dirichlet-distributed probabilities.

## Details

- `alpha` has at least one positive concentration parameter; `n` is a non-negative integer.
- `marginal(i)` is a beta-binomial law.

## Examples

### Basic Examples

```ts
dirichletMultinomialDist([1, 1], 3).pmf([1, 2]); // => 0.25
dirichletMultinomialDist([1, 1], 3).mean; // => [1.5, 1.5]
```

## See Also

[`dirichletDist`](../c-d/dirichletDist.md), [`multinomialDist`](../m/multinomialDist.md), [`betaBinomialDist`](../a-b/betaBinomialDist.md), and [`multivariateHypergeometricDist`](../m/multivariateHypergeometricDist.md).
