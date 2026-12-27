# moyalDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/bell-shaped-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/bell-shaped-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
moyalDist(mu?: number, sigma?: number): Distribution
```

**See Also:** [`asymmetricLaplaceDist`](../a-b/asymmetricLaplaceDist.md) · [`hyperbolicSecantDist`](../h-j/hyperbolicSecantDist.md) · [`johnsonDist`](../h-j/johnsonDist.md) · [`jonesFaddySkewTDist`](../h-j/jonesFaddySkewTDist.md) · [`powerLogNormalDist`](../p-q/powerLogNormalDist.md) · [`powerNormalDist`](../p-q/powerNormalDist.md) · [`tsallisQGaussianDist`](../t-v/tsallisQGaussianDist.md)
<!-- END GENERATED -->

Moyal distribution: `e^-z` is a chi-squared variable with one degree of freedom.

## Details

- The mode `mu` must be finite and the scale `sigma` positive.
- The density is `exp(-(z + e^-z)/2)/sqrt(2 pi)` with `z = (x - mu)/sigma`.
- The mean is `ln(2) + gamma` (Euler's constant) and the variance is `pi^2/2` (before scaling).
- The excess kurtosis is `4`.

## Examples

### Basic Examples

```ts
moyalDist().cdf(0); // => 0.31731050786291415
moyalDist().mean; // => 1.2703628454614782
```

## See Also

[`gumbelDist`](../g/gumbelDist.md), [`chiSquaredDist`](../c-d/chiSquaredDist.md), [`extremeValueDist`](../e-f/extremeValueDist.md), and [`normalDist`](../n-o/normalDist.md).
