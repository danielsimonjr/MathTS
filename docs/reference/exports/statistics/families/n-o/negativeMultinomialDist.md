# negativeMultinomialDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/joint-families/count-vectors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/joint-families/count-vectors.ts)

**Surfaces:** functions export

**Usage**

```ts
negativeMultinomialDist(n: number, p: ArrayLike<number>): JointDistribution
```

**See Also:** [`multivariateHypergeometricDist`](../m/multivariateHypergeometricDist.md) · [`multivariatePoissonDist`](../m/multivariatePoissonDist.md)
<!-- END GENERATED -->

Negative multinomial distribution.

## Details

- `n > 0` is the stopping count; `p` are positive probabilities with a sum below 1.
- The counts of outcomes `1..k` before outcome 0 has come `n` times.

## Examples

### Basic Examples

```ts
negativeMultinomialDist(5, [0.2, 0.3]).mean; // => [2, 3]
```

## See Also

[`multinomialDist`](../m/multinomialDist.md), [`negativeBinomialDist`](../n-o/negativeBinomialDist.md), [`multivariateHypergeometricDist`](../m/multivariateHypergeometricDist.md), and [`multivariatePoissonDist`](../m/multivariatePoissonDist.md).
