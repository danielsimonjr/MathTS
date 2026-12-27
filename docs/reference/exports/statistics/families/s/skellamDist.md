# skellamDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/counting-families/compound-counts.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/counting-families/compound-counts.ts)

**Surfaces:** functions export

**Usage**

```ts
skellamDist(mu1: number, mu2: number, loc?: number): Distribution
```

**See Also:** [`negativeHypergeometricDist`](../n-o/negativeHypergeometricDist.md) · [`pascalDist`](../p-q/pascalDist.md) · [`planckDist`](../p-q/planckDist.md) · [`poissonBinomialDist`](../p-q/poissonBinomialDist.md) · [`poissonConsulDist`](../p-q/poissonConsulDist.md) · [`polyaAeppliDist`](../p-q/polyaAeppliDist.md) · [`walleniusHypergeometricDist`](../w-z/walleniusHypergeometricDist.md)
<!-- END GENERATED -->

Skellam distribution: the difference of two independent Poisson variables.

## Details

- The means `mu1` and `mu2` must be positive; `loc` is an integer shift.
- The mean is `mu1 - mu2` and the variance is `mu1 + mu2`.

## Examples

### Basic Examples

```ts
skellamDist(3, 1).mean; // => 2
skellamDist(3, 1).variance; // => 4
skellamDist(3, 1).pmf(0); // => 0.1311215953738076
```

## See Also

[`poissonDist`](../p-q/poissonDist.md), [`poissonBinomialDist`](../p-q/poissonBinomialDist.md), [`poissonConsulDist`](../p-q/poissonConsulDist.md), and [`negativeBinomialDist`](../n-o/negativeBinomialDist.md).
