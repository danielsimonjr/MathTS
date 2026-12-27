# poissonBinomialDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/counting-families/compound-counts.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/counting-families/compound-counts.ts)

**Surfaces:** functions export

**Usage**

```ts
poissonBinomialDist(p: ArrayLike<number>, loc?: number): Distribution
```

**See Also:** [`negativeHypergeometricDist`](../n-o/negativeHypergeometricDist.md) · [`pascalDist`](pascalDist.md) · [`planckDist`](planckDist.md) · [`poissonConsulDist`](poissonConsulDist.md) · [`polyaAeppliDist`](polyaAeppliDist.md) · [`skellamDist`](../s/skellamDist.md) · [`walleniusHypergeometricDist`](../w-z/walleniusHypergeometricDist.md)
<!-- END GENERATED -->

Poisson binomial distribution: successes in trials with their own probabilities.

## Details

- `p` is a non-empty array of probabilities in `[0, 1]`; `loc` an integer shift.
- The mean is the sum of the probabilities and the variance the sum of `p_i (1 - p_i)`.

## Examples

### Basic Examples

```ts
poissonBinomialDist([0.5, 0.25]).pmf(0); // => 0.375
poissonBinomialDist([0.5, 0.25]).mean; // => 0.75
```

## See Also

[`binomialDist`](../a-b/binomialDist.md), [`skellamDist`](../s/skellamDist.md), [`poissonDist`](../p-q/poissonDist.md), and [`poissonConsulDist`](../p-q/poissonConsulDist.md).
