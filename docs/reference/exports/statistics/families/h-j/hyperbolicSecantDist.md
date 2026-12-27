# hyperbolicSecantDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/bell-shaped-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/bell-shaped-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
hyperbolicSecantDist(mu?: number, sigma?: number): Distribution
```

**See Also:** [`asymmetricLaplaceDist`](../a-b/asymmetricLaplaceDist.md) · [`johnsonDist`](johnsonDist.md) · [`jonesFaddySkewTDist`](jonesFaddySkewTDist.md) · [`moyalDist`](../m/moyalDist.md) · [`powerLogNormalDist`](../p-q/powerLogNormalDist.md) · [`powerNormalDist`](../p-q/powerNormalDist.md) · [`tsallisQGaussianDist`](../t-v/tsallisQGaussianDist.md)
<!-- END GENERATED -->

Hyperbolic secant distribution with mean `mu` and standard deviation `sigma`.

## Details

- The mean `mu` must be finite and the standard deviation `sigma` positive.
- The density is `sech(pi (x - mu)/(2 sigma))/(2 sigma)`.
- The variance is `sigma^2`, the skewness `0`, and the excess kurtosis `2`.
- SciPy `hypsecant(loc, scale)` has density `sech(z)/pi`, so it is `hyperbolicSecantDist(loc, scale*pi/2)`.

## Examples

### Basic Examples

```ts
hyperbolicSecantDist().pdf(0); // => 0.5
hyperbolicSecantDist().mean; // => 0
hyperbolicSecantDist().variance; // => 1
```

## See Also

[`normalDist`](../n-o/normalDist.md), [`logisticDist`](../k-l/logisticDist.md), [`cauchyDist`](../c-d/cauchyDist.md), and [`tDist`](../t-v/tDist.md).
