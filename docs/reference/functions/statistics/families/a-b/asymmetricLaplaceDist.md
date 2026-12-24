# asymmetricLaplaceDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/bell-shaped-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/bell-shaped-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
asymmetricLaplaceDist(kappa: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`hyperbolicSecantDist`](../h-j/hyperbolicSecantDist.md) · [`johnsonDist`](../h-j/johnsonDist.md) · [`jonesFaddySkewTDist`](../h-j/jonesFaddySkewTDist.md) · [`moyalDist`](../m/moyalDist.md) · [`powerLogNormalDist`](../p-q/powerLogNormalDist.md) · [`powerNormalDist`](../p-q/powerNormalDist.md) · [`tsallisQGaussianDist`](../t-v/tsallisQGaussianDist.md)
<!-- END GENERATED -->

Asymmetric Laplace distribution with asymmetry `kappa`.

## Details

- The asymmetry `kappa > 0` must be positive; `kappa = 1` gives the symmetric Laplace law.
- The density is proportional to `exp(-kappa x)` for `x >= 0` and `exp(x/kappa)` for `x < 0`.
- The mean is `1/kappa - kappa` and the variance is `1/kappa^2 + kappa^2`.
- The mass left of the mode is `kappa^2/(1 + kappa^2)`.

## Examples

### Basic Examples

```ts
asymmetricLaplaceDist(2).cdf(0); // => 0.8
asymmetricLaplaceDist(2).pdf(0); // => 0.4
asymmetricLaplaceDist(2).mean; // => -1.5
```

## See Also

[`laplaceDist`](../k-l/laplaceDist.md), [`exponentialDist`](../e-f/exponentialDist.md), [`logLaplaceDist`](../k-l/logLaplaceDist.md), and [`doubleGammaDist`](../c-d/doubleGammaDist.md).
