# walleniusHypergeometricDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/counting-families/compound-counts.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/counting-families/compound-counts.ts)

**Surfaces:** functions export

**Usage**

```ts
walleniusHypergeometricDist(population: number, successes: number, draws: number, odds: number, loc?: number): Distribution
```

**See Also:** [`negativeHypergeometricDist`](../n-o/negativeHypergeometricDist.md) · [`pascalDist`](../p-q/pascalDist.md) · [`planckDist`](../p-q/planckDist.md) · [`poissonBinomialDist`](../p-q/poissonBinomialDist.md) · [`poissonConsulDist`](../p-q/poissonConsulDist.md) · [`polyaAeppliDist`](../p-q/polyaAeppliDist.md) · [`skellamDist`](../s/skellamDist.md)
<!-- END GENERATED -->

Wallenius noncentral hypergeometric distribution.

## Details

- `population`, `successes` and `draws` are non-negative integers; the odds ratio `odds > 0`.
- Objects are drawn without replacement, each draw taking a success with the odds `odds` times its share.
- `odds = 1` gives the hypergeometric law.

## Examples

### Basic Examples

```ts
walleniusHypergeometricDist(5, 2, 1, 3).pmf(1); // => 0.6666666666666674
walleniusHypergeometricDist(5, 2, 1, 3).mean; // => 0.6666666666666674
```

## See Also

[`hypergeometricDist`](../h-j/hypergeometricDist.md), [`fisherHypergeometricDist`](../e-f/fisherHypergeometricDist.md), [`negativeHypergeometricDist`](../n-o/negativeHypergeometricDist.md), and [`binomialDist`](../a-b/binomialDist.md).
