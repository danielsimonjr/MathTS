# binomialDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/binomial.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/binomial.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
binomialDist(n: number, p: f64): Distribution
```

<!-- END GENERATED -->

Discrete binomial distribution: the number of successes in `n` independent trials.

## Details

- `n` must be a non-negative integer and `p` must lie in `[0, 1]`; otherwise the constructor throws.
- The PMF is `C(n,k) p^k (1-p)^(n-k)`; the CDF is a regularized incomplete beta function.
- The mean is `n*p` and the variance is `n*p*(1-p)`; the skewness is `(1-2p)/sqrt(n p (1-p))`.
- The mode is `floor((n+1)p)`.

## Examples

### Basic Examples

```ts
binomialDist(10, 0.5).mean; // => 5
binomialDist(10, 0.5).pmf(5); // => 0.24609374999999936
binomialDist(10, 0.5).cdf(5); // => 0.6230468749999991
```

### Scope

```ts
binomialDist(10, 0.5).variance; // => 2.5
binomialDist(10, 0.5).skewness; // => 0
binomialDist(10, 0.5).mode; // => 5
```

## See Also

[`bernoulliDist`](../a-b/bernoulliDist.md), [`poissonDist`](../p-q/poissonDist.md), [`negativeBinomialDist`](../n-o/negativeBinomialDist.md), and [`betaBinomialDist`](../a-b/betaBinomialDist.md).
