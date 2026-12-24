# pascalDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/counting-families/compound-counts.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/counting-families/compound-counts.ts)

**Surfaces:** functions export

**Usage**

```ts
pascalDist(n: number, p: number): Distribution
```

**See Also:** [`negativeHypergeometricDist`](../n-o/negativeHypergeometricDist.md) · [`planckDist`](planckDist.md) · [`poissonBinomialDist`](poissonBinomialDist.md) · [`poissonConsulDist`](poissonConsulDist.md) · [`polyaAeppliDist`](polyaAeppliDist.md) · [`skellamDist`](../s/skellamDist.md) · [`walleniusHypergeometricDist`](../w-z/walleniusHypergeometricDist.md)
<!-- END GENERATED -->

Pascal distribution: trials up to and including success number `n`.

## Details

- `n` is a positive integer and `p` in `(0, 1]`.
- It is `negativeBinomialDist(n, p)` shifted by `n`; the support is `n, n+1, ...`.

## Examples

### Basic Examples

```ts
pascalDist(3, 0.5).mean; // => 6
pascalDist(3, 0.5).pmf(3); // => 0.125
```

## See Also

[`negativeBinomialDist`](../n-o/negativeBinomialDist.md), [`geometricDist`](../g/geometricDist.md), [`binomialDist`](../a-b/binomialDist.md), and [`poissonDist`](../p-q/poissonDist.md).
