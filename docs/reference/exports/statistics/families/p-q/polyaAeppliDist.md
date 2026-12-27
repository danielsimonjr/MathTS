# polyaAeppliDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/counting-families/compound-counts.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/counting-families/compound-counts.ts)

**Surfaces:** functions export

**Usage**

```ts
polyaAeppliDist(theta: number, p: number): Distribution
```

**See Also:** [`negativeHypergeometricDist`](../n-o/negativeHypergeometricDist.md) · [`pascalDist`](pascalDist.md) · [`planckDist`](planckDist.md) · [`poissonBinomialDist`](poissonBinomialDist.md) · [`poissonConsulDist`](poissonConsulDist.md) · [`skellamDist`](../s/skellamDist.md) · [`walleniusHypergeometricDist`](../w-z/walleniusHypergeometricDist.md)
<!-- END GENERATED -->

Polya–Aeppli (geometric Poisson) distribution.

## Details

- The cluster mean `theta > 0` and continuation probability `p` in `[0, 1)`; `p = 0` gives the Poisson law.
- It is the sum of a `Poisson(theta)` number of geometric variables on `1, 2, ...`.
- The mean is `theta/(1-p)`.

## Examples

### Basic Examples

```ts
polyaAeppliDist(2, 0.5).mean; // => 4
polyaAeppliDist(2, 0.5).variance; // => 12
```

## See Also

[`poissonDist`](../p-q/poissonDist.md), [`poissonConsulDist`](../p-q/poissonConsulDist.md), [`geometricDist`](../g/geometricDist.md), and [`compoundPoissonDist`](../c-d/compoundPoissonDist.md).
