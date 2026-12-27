# VarianceGammaPointProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/variance-gamma.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/variance-gamma.ts)

**Surfaces:** functions export

**Usage**

```ts
VarianceGammaPointProcess(mu: number, lambda: number, alpha: number, beta: number, d?: number): VarianceGammaPointProcessSpec
```

<!-- END GENERATED -->

Variance-gamma cluster point process in R^d (Neyman-Scott).

## Details

- `VarianceGammaPointProcess(mu, lambda, alpha, beta, d?)` builds a Wolfram-style cluster process: cluster centers lie on a Poisson process of density `mu`, each center carries a Poisson number of points with mean `lambda`, and a point's displacement from its center is isotropic with the variance-gamma law `sqrt(G) Z` (`G` of gamma shape `alpha` and rate `beta^2 / 2`, `Z` standard normal in R^d, default `d = 2`).
- All four parameters must be positive and `d` a positive integer.
- The spec exposes `intensity()` (`mu * lambda`) and `ripleyK(r)`, the Ripley K function `v_d * r^d + F(r) / mu` where `F` is the distance distribution function of two points of one cluster.

## Examples

### Basic Examples

```ts
const p = VarianceGammaPointProcess(1, 3, 0.5, 1);
p.intensity(); // => 3
p.ripleyK(0.01); // => 0.0005752180823965037
```

## See Also

[`ThomasPointProcess`](ThomasPointProcess.md) is the normal-displacement cluster process of the same family.
