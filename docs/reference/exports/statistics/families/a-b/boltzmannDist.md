# boltzmannDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/integer-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/integer-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
boltzmannDist(lambda: number, N: number): Distribution
```

**See Also:** [`benfordDist`](benfordDist.md) · [`betaNegativeBinomialDist`](betaNegativeBinomialDist.md) · [`borelTannerDist`](borelTannerDist.md) · [`discreteLaplaceDist`](../c-d/discreteLaplaceDist.md) · [`fisherHypergeometricDist`](../e-f/fisherHypergeometricDist.md)
<!-- END GENERATED -->

Boltzmann distribution: a geometric law truncated to `0, 1, ..., N-1`.

## Details

- The decay rate `lambda > 0` and the number of states `N` a positive integer.
- The mass at `k` is proportional to `exp(-lambda k)`.

## Examples

### Basic Examples

```ts
boltzmannDist(Math.LN2, 2).pmf(0); // => 0.6666666666666666
boltzmannDist(Math.LN2, 2).mean; // => 0.3333333333333333
```

## See Also

[`geometricDist`](../g/geometricDist.md), [`planckDist`](../p-q/planckDist.md), [`discreteUniformDist`](../c-d/discreteUniformDist.md), and [`categoricalDist`](../c-d/categoricalDist.md).
