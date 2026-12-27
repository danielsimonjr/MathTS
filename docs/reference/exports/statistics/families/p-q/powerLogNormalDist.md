# powerLogNormalDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/bell-shaped-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/bell-shaped-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
powerLogNormalDist(c: number, s: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`asymmetricLaplaceDist`](../a-b/asymmetricLaplaceDist.md) · [`hyperbolicSecantDist`](../h-j/hyperbolicSecantDist.md) · [`johnsonDist`](../h-j/johnsonDist.md) · [`jonesFaddySkewTDist`](../h-j/jonesFaddySkewTDist.md) · [`moyalDist`](../m/moyalDist.md) · [`powerNormalDist`](powerNormalDist.md) · [`tsallisQGaussianDist`](../t-v/tsallisQGaussianDist.md)
<!-- END GENERATED -->

Power-lognormal distribution on `[0, Infinity)`.

## Details

- The power `c > 0` and shape `s > 0` must be positive; `loc` finite and `scale` positive.
- The survival function is `Phi(-ln(x)/s)^c`.
- For `c = 1` it is the log-normal law with log-standard-deviation `s`.

## Examples

### Basic Examples

```ts
powerLogNormalDist(2, 0.5).sf(1); // => 0.25
```

## See Also

[`logNormalDist`](../k-l/logNormalDist.md), [`powerNormalDist`](../p-q/powerNormalDist.md), [`logGammaDist`](../k-l/logGammaDist.md), and [`logLogisticDist`](../k-l/logLogisticDist.md).
