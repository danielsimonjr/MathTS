# fisherHypergeometricDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/integer-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/integer-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
fisherHypergeometricDist(n: number, nSucc: number, nTot: number, omega: number): Distribution
```

**See Also:** [`benfordDist`](../a-b/benfordDist.md) · [`betaNegativeBinomialDist`](../a-b/betaNegativeBinomialDist.md) · [`boltzmannDist`](../a-b/boltzmannDist.md) · [`borelTannerDist`](../a-b/borelTannerDist.md) · [`discreteLaplaceDist`](../c-d/discreteLaplaceDist.md)
<!-- END GENERATED -->

Fisher noncentral hypergeometric distribution.

## Details

- `nTot`, `n` and `nSucc` are non-negative integers; the odds ratio `omega > 0`.
- The mass is proportional to `C(nSucc, k) C(nTot - nSucc, n - k) omega^k`.

## Examples

### Basic Examples

```ts
fisherHypergeometricDist(2, 2, 4, 1).pmf(1); // => 0.6666666666666666
```

## See Also

[`hypergeometricDist`](../h-j/hypergeometricDist.md), [`walleniusHypergeometricDist`](../w-z/walleniusHypergeometricDist.md), [`negativeHypergeometricDist`](../n-o/negativeHypergeometricDist.md), and [`binomialDist`](../a-b/binomialDist.md).
