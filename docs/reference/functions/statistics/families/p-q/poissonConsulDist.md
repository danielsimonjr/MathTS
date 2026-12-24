# poissonConsulDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/counting-families/compound-counts.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/counting-families/compound-counts.ts)

**Surfaces:** functions export

**Usage**

```ts
poissonConsulDist(mu: number, lambda: number): Distribution
```

**See Also:** [`negativeHypergeometricDist`](../n-o/negativeHypergeometricDist.md) · [`pascalDist`](pascalDist.md) · [`planckDist`](planckDist.md) · [`poissonBinomialDist`](poissonBinomialDist.md) · [`polyaAeppliDist`](polyaAeppliDist.md) · [`skellamDist`](../s/skellamDist.md) · [`walleniusHypergeometricDist`](../w-z/walleniusHypergeometricDist.md)
<!-- END GENERATED -->

Poisson–Consul (generalized Poisson) distribution.

## Details

- The rate `mu > 0` and the dispersion `lambda` in `[0, 1)`; `lambda = 0` gives the Poisson law.
- The mass is `mu (mu + k lambda)^(k-1) e^(-mu - k lambda)/k!`.
- The mean is `mu/(1-lambda)` and the variance is `mu/(1-lambda)^3`.

## Examples

### Basic Examples

```ts
poissonConsulDist(2, 0.5).mean; // => 4
poissonConsulDist(2, 0.5).variance; // => 16
```

## See Also

[`poissonDist`](../p-q/poissonDist.md), [`polyaAeppliDist`](../p-q/polyaAeppliDist.md), [`negativeBinomialDist`](../n-o/negativeBinomialDist.md), and [`compoundPoissonDist`](../c-d/compoundPoissonDist.md).
