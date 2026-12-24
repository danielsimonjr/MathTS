# hypergeometricDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/counting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/counting.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
hypergeometricDist(population: number, successes: number, draws: number): Distribution
```

**See Also:** [`negativeBinomialDist`](../n-o/negativeBinomialDist.md)
<!-- END GENERATED -->

Hypergeometric distribution: successes in `draws` draws without replacement.

## Details

- `population`, `successes` and `draws` must be non-negative integers; the latter two cannot exceed `population`.
- It matches `scipy.stats.hypergeom(M=population, n=successes, N=draws)`.
- The mean is `draws * successes / population`.

## Examples

### Basic Examples

```ts
hypergeometricDist(50, 5, 10).pmf(1); // => 0.43133719722856767
hypergeometricDist(50, 5, 10).mean; // => 1
```

## See Also

[`binomialDist`](../a-b/binomialDist.md), [`multivariateHypergeometricDist`](../m/multivariateHypergeometricDist.md), [`negativeHypergeometricDist`](../n-o/negativeHypergeometricDist.md), and [`fisherHypergeometricDist`](../e-f/fisherHypergeometricDist.md).
