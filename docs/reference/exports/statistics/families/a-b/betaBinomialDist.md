# betaBinomialDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/parametric-families/counting-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/parametric-families/counting-families.ts)

**Surfaces:** functions export

**Usage**

```ts
betaBinomialDist(n: number, alpha: number, beta: number): Distribution
```

**See Also:** [`bernoulliDist`](bernoulliDist.md) · [`geometricDist`](../g/geometricDist.md)
<!-- END GENERATED -->

Beta-binomial distribution: a binomial count whose success probability is beta-distributed.

## Details

- `n` is a non-negative integer (at most `10,000,000`); `alpha` and `beta` must be positive.
- The success probability has a `Beta(alpha, beta)` law.
- `betaBinomialDist(n, 1, 1)` is uniform on `0..n`.

## Examples

### Basic Examples

```ts
betaBinomialDist(4, 1, 1).pmf(2); // => 0.2
betaBinomialDist(4, 1, 1).mean; // => 2
```

## See Also

[`binomialDist`](../a-b/binomialDist.md), [`betaDist`](../a-b/betaDist.md), [`betaNegativeBinomialDist`](../a-b/betaNegativeBinomialDist.md), and [`dirichletMultinomialDist`](../c-d/dirichletMultinomialDist.md).
