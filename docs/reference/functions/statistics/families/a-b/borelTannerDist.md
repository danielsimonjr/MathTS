# borelTannerDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/integer-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/integer-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
borelTannerDist(alpha: number, n?: number): Distribution
```

**See Also:** [`benfordDist`](benfordDist.md) · [`betaNegativeBinomialDist`](betaNegativeBinomialDist.md) · [`boltzmannDist`](boltzmannDist.md) · [`discreteLaplaceDist`](../c-d/discreteLaplaceDist.md) · [`fisherHypergeometricDist`](../e-f/fisherHypergeometricDist.md)
<!-- END GENERATED -->

Borel–Tanner distribution: total progeny of a branching process.

## Details

- The mean number of children `alpha` lies in `(0, 1)`; `n` is a positive integer (default 1).
- The mean is `n/(1-alpha)` and the variance is `n alpha/(1-alpha)^3`.
- `n = 1` is the Borel law.

## Examples

### Basic Examples

```ts
borelTannerDist(0.5, 2).mean; // => 4
borelTannerDist(0.5, 2).variance; // => 8
```

## See Also

[`poissonDist`](../p-q/poissonDist.md), [`poissonConsulDist`](../p-q/poissonConsulDist.md), [`geometricDist`](../g/geometricDist.md), and [`negativeBinomialDist`](../n-o/negativeBinomialDist.md).
