# planckDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/counting-families/compound-counts.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/counting-families/compound-counts.ts)

**Surfaces:** functions export

**Usage**

```ts
planckDist(lambda: number, loc?: number): Distribution
```

**See Also:** [`negativeHypergeometricDist`](../n-o/negativeHypergeometricDist.md) · [`pascalDist`](pascalDist.md) · [`poissonBinomialDist`](poissonBinomialDist.md) · [`poissonConsulDist`](poissonConsulDist.md) · [`polyaAeppliDist`](polyaAeppliDist.md) · [`skellamDist`](../s/skellamDist.md) · [`walleniusHypergeometricDist`](../w-z/walleniusHypergeometricDist.md)
<!-- END GENERATED -->

Planck (discrete exponential) distribution.

## Details

- The rate `lambda > 0` must be positive; `loc` is an integer shift.
- The mass is `(1 - e^-lambda) e^(-lambda k)` at `k = 0, 1, ...`.

## Examples

### Basic Examples

```ts
planckDist(Math.LN2).pmf(0); // => 0.5
planckDist(Math.LN2).mean; // => 1
```

## See Also

[`geometricDist`](../g/geometricDist.md), [`exponentialDist`](../e-f/exponentialDist.md), [`poissonDist`](../p-q/poissonDist.md), and [`logSeriesDist`](../k-l/logSeriesDist.md).
