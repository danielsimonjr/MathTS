# discreteLaplaceDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/integer-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/integer-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
discreteLaplaceDist(a: number, loc?: number): Distribution
```

**See Also:** [`benfordDist`](../a-b/benfordDist.md) · [`betaNegativeBinomialDist`](../a-b/betaNegativeBinomialDist.md) · [`boltzmannDist`](../a-b/boltzmannDist.md) · [`borelTannerDist`](../a-b/borelTannerDist.md) · [`fisherHypergeometricDist`](../e-f/fisherHypergeometricDist.md)
<!-- END GENERATED -->

Discrete Laplace distribution.

## Details

- The decay rate `a > 0` and `loc` an integer shift.
- The mass at integer `k` is proportional to `exp(-a |k|)`.
- The mean is `0` and the variance is `1/(2 sinh(a/2)^2)`.

## Examples

### Basic Examples

```ts
discreteLaplaceDist(Math.LN2).pmf(0); // => 0.3333333333333333
discreteLaplaceDist(Math.LN2).mean; // => 0
```

## See Also

[`laplaceDist`](../k-l/laplaceDist.md), [`geometricDist`](../g/geometricDist.md), [`planckDist`](../p-q/planckDist.md), and [`skellamDist`](../s/skellamDist.md).
