# negativeHypergeometricDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/counting-families/compound-counts.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/counting-families/compound-counts.ts)

**Surfaces:** functions export

**Usage**

```ts
negativeHypergeometricDist(population: number, successes: number, failures: number, loc?: number): Distribution
```

**See Also:** [`pascalDist`](../p-q/pascalDist.md) · [`planckDist`](../p-q/planckDist.md) · [`poissonBinomialDist`](../p-q/poissonBinomialDist.md) · [`poissonConsulDist`](../p-q/poissonConsulDist.md) · [`polyaAeppliDist`](../p-q/polyaAeppliDist.md) · [`skellamDist`](../s/skellamDist.md) · [`walleniusHypergeometricDist`](../w-z/walleniusHypergeometricDist.md)
<!-- END GENERATED -->

Negative hypergeometric distribution: successes before the failure number `failures`.

## Details

- `population`, `successes` and `failures` are non-negative integers; `failures` at most `population - successes`.
- It matches `scipy.stats.nhypergeom(M, n, r, loc)`.

## Examples

### Basic Examples

```ts
negativeHypergeometricDist(20, 7, 12).mean; // => 6
```

## See Also

[`hypergeometricDist`](../h-j/hypergeometricDist.md), [`negativeBinomialDist`](../n-o/negativeBinomialDist.md), [`fisherHypergeometricDist`](../e-f/fisherHypergeometricDist.md), and [`walleniusHypergeometricDist`](../w-z/walleniusHypergeometricDist.md).
