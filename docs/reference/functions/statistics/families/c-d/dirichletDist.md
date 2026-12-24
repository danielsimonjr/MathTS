# dirichletDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/multivariate-families/dirichlet.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/multivariate-families/dirichlet.ts)

**Surfaces:** functions export

**Usage**

```ts
dirichletDist(alpha: ArrayLike<number>): DirichletDistribution
```

<!-- END GENERATED -->

Dirichlet distribution on the probability simplex.

## Details

- `alpha` has at least two positive concentration parameters.
- The mean of component `i` is `alpha_i/sum(alpha)`; `marginal(i)` is a beta law.

## Examples

### Basic Examples

```ts
dirichletDist([2, 3, 5]).mean; // => [0.2, 0.3, 0.5]
dirichletDist([2, 3, 5]).variance; // => [0.014545454545454545, 0.019090909090909092, 0.022727272727272728]
```

## See Also

[`betaDist`](../a-b/betaDist.md), [`dirichletMultinomialDist`](../c-d/dirichletMultinomialDist.md), [`multinomialDist`](../m/multinomialDist.md), and [`marginalDist`](../m/marginalDist.md).
