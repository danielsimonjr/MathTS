# beckmannDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/radial-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/radial-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
beckmannDist(mu1: number, mu2: number, sigma1: number, sigma2: number, rho?: number): Distribution
```

**See Also:** [`hoytDist`](../h-j/hoytDist.md)
<!-- END GENERATED -->

Beckmann distribution: the length of a binormal vector.

## Details

- The means `mu1`, `mu2` are finite, the standard deviations `sigma1`, `sigma2` positive, and `rho` in `(-1, 1)`.
- It is the law of `sqrt(X^2 + Y^2)` for correlated normal coordinates.
- The Rayleigh, Rice and Hoyt laws are special cases.

## Examples

### Basic Examples

```ts
beckmannDist(0, 0, 1, 1).cdf(1); // => 0.39346934028736663
```

## See Also

[`hoytDist`](../h-j/hoytDist.md), [`riceDist`](../r/riceDist.md), [`rayleighDist`](../r/rayleighDist.md), and [`binormalDist`](../a-b/binormalDist.md).
