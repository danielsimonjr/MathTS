# betaNegativeBinomialDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/integer-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/integer-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
betaNegativeBinomialDist(n: number, alpha: number, beta: number): Distribution
```

**See Also:** [`benfordDist`](benfordDist.md) · [`boltzmannDist`](boltzmannDist.md) · [`borelTannerDist`](borelTannerDist.md) · [`discreteLaplaceDist`](../c-d/discreteLaplaceDist.md) · [`fisherHypergeometricDist`](../e-f/fisherHypergeometricDist.md)
<!-- END GENERATED -->

Beta negative binomial (Waring) distribution.

## Details

- `n > 0` (need not be an integer), `alpha > 0` and `beta > 0`.
- The success probability has a `Beta(alpha, beta)` law; the moment of order `r` exists for `alpha > r`.

## Examples

### Basic Examples

```ts
betaNegativeBinomialDist(3, 5, 2).mean; // => 1.5
```

## See Also

[`negativeBinomialDist`](../n-o/negativeBinomialDist.md), [`betaBinomialDist`](../a-b/betaBinomialDist.md), [`waringYuleDist`](../w-z/waringYuleDist.md), and [`betaDist`](../a-b/betaDist.md).
