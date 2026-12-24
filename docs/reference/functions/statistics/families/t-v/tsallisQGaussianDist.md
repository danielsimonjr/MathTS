# tsallisQGaussianDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/bell-shaped-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/bell-shaped-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
tsallisQGaussianDist(mu?: number, beta?: number, q?: number): Distribution
```

**See Also:** [`asymmetricLaplaceDist`](../a-b/asymmetricLaplaceDist.md) · [`hyperbolicSecantDist`](../h-j/hyperbolicSecantDist.md) · [`johnsonDist`](../h-j/johnsonDist.md) · [`jonesFaddySkewTDist`](../h-j/jonesFaddySkewTDist.md) · [`moyalDist`](../m/moyalDist.md) · [`powerLogNormalDist`](../p-q/powerLogNormalDist.md) · [`powerNormalDist`](../p-q/powerNormalDist.md)
<!-- END GENERATED -->

Tsallis q-Gaussian distribution, a deformation of the normal law.

## Details

- The scale `beta > 0` must be positive and the deformation `q` below `3`; `q` defaults to `1`.
- `q = 1` is the normal law with standard deviation `beta`, and `q = 2` the Cauchy law with scale `beta`.
- For `1 < q < 3` it is a scaled Student t law with `(3-q)/(q-1)` degrees of freedom; for `q < 1` it is a symmetric beta law.

## Examples

### Basic Examples

```ts
tsallisQGaussianDist(0, 1, 2).pdf(0); // => 0.31830988618379064
```

## See Also

[`normalDist`](../n-o/normalDist.md), [`cauchyDist`](../c-d/cauchyDist.md), [`tDist`](../t-v/tDist.md), and [`tsallisQExponentialDist`](../t-v/tsallisQExponentialDist.md).
