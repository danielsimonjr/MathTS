# bernoulliDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/parametric-families/counting-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/parametric-families/counting-families.ts)

**Surfaces:** functions export

**Usage**

```ts
bernoulliDist(p: number): Distribution
```

**See Also:** [`betaBinomialDist`](betaBinomialDist.md) · [`geometricDist`](../g/geometricDist.md)
<!-- END GENERATED -->

Bernoulli distribution: `P(X = 1) = p`, `P(X = 0) = 1 - p`.

## Details

- The success probability `p` must lie in `[0, 1]`.
- The mean is `p` and the variance is `p(1-p)`.
- It is the special case `binomialDist(1, p)`.

## Examples

### Basic Examples

```ts
bernoulliDist(0.3).pmf(1); // => 0.3
bernoulliDist(0.3).mean; // => 0.3
```

## See Also

[`binomialDist`](../a-b/binomialDist.md), [`geometricDist`](../g/geometricDist.md), [`categoricalDist`](../c-d/categoricalDist.md), and [`betaBinomialDist`](../a-b/betaBinomialDist.md).
