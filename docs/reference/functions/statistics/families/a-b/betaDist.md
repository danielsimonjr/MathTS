# betaDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/beta.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/beta.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
betaDist(alpha: f64, beta_: f64): Distribution
```

<!-- END GENERATED -->

Continuous beta distribution on the unit interval `[0, 1]`.

## Details

- Shape parameters `alpha > 0` and `beta > 0`; both must be positive, otherwise the constructor throws.
- The mean is `alpha/(alpha+beta)` and the variance is `alpha*beta/((alpha+beta)^2 (alpha+beta+1))`.
- `betaDist(1, 1)` is the uniform distribution on `[0, 1]`.
- The mode is `(alpha-1)/(alpha+beta-2)` when both parameters exceed 1.
- The CDF is the regularized incomplete beta function.

## Examples

### Basic Examples

```ts
betaDist(2, 5).mean; // => 0.2857142857142857
betaDist(2, 5).pdf(0.3); // => 2.1609000000000074
betaDist(2, 5).cdf(0.3); // => 0.5798250000000017
```

### Scope

```ts
betaDist(2, 5).variance; // => 0.025510204081632654
betaDist(2, 5).quantile(0.5); // => 0.26444998329565905
```

## See Also

[`uniformDist`](../t-v/uniformDist.md), [`betaBinomialDist`](../a-b/betaBinomialDist.md), [`betaPrimeDist`](../a-b/betaPrimeDist.md), and [`dirichletDist`](../c-d/dirichletDist.md).
