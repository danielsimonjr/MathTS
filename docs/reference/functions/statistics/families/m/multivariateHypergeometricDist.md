# multivariateHypergeometricDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/joint-families/count-vectors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/joint-families/count-vectors.ts)

**Surfaces:** functions export

**Usage**

```ts
multivariateHypergeometricDist(counts: ArrayLike<number>, draws: number): JointDistribution
```

**See Also:** [`multivariatePoissonDist`](multivariatePoissonDist.md) · [`negativeMultinomialDist`](../n-o/negativeMultinomialDist.md)
<!-- END GENERATED -->

Multivariate hypergeometric distribution: counts of each type drawn without replacement.

## Details

- `counts` are non-negative integers per type; `draws` at most the population size.

## Examples

### Basic Examples

```ts
multivariateHypergeometricDist([10, 20], 12).pdf([8, 4]); // => 0.002520717663146475
multivariateHypergeometricDist([10, 20], 12).mean; // => [4, 8]
```

## See Also

[`hypergeometricDist`](../h-j/hypergeometricDist.md), [`multinomialDist`](../m/multinomialDist.md), [`multivariatePoissonDist`](../m/multivariatePoissonDist.md), and [`negativeMultinomialDist`](../n-o/negativeMultinomialDist.md).
