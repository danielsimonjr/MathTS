# multinomialDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/multivariate-families/multinomial.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/multivariate-families/multinomial.ts)

**Surfaces:** functions export

**Usage**

```ts
multinomialDist(n: number, p: ArrayLike<number>): MultinomialDistribution
```

<!-- END GENERATED -->

Multinomial distribution: the counts of `n` trials with outcome probabilities `p`.

## Details

- `n` is a non-negative integer and `p` sums to 1.
- The mean of count `i` is `n p_i`; `marginal(i)` is a binomial law.

## Examples

### Basic Examples

```ts
multinomialDist(8, [0.3, 0.2, 0.5]).pmf([1, 3, 4]); // => 0.042
multinomialDist(8, [0.3, 0.2, 0.5]).mean; // => [2.4, 1.6, 4]
```

## See Also

[`binomialDist`](../a-b/binomialDist.md), [`dirichletMultinomialDist`](../c-d/dirichletMultinomialDist.md), [`multivariateHypergeometricDist`](../m/multivariateHypergeometricDist.md), and [`categoricalDist`](../c-d/categoricalDist.md).
