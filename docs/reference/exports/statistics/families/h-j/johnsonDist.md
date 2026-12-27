# johnsonDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/bell-shaped-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/bell-shaped-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
johnsonDist(type: JohnsonType, gamma: number, delta: number, mu?: number, sigma?: number): Distribution
```

**See Also:** [`asymmetricLaplaceDist`](../a-b/asymmetricLaplaceDist.md) · [`hyperbolicSecantDist`](hyperbolicSecantDist.md) · [`jonesFaddySkewTDist`](jonesFaddySkewTDist.md) · [`moyalDist`](../m/moyalDist.md) · [`powerLogNormalDist`](../p-q/powerLogNormalDist.md) · [`powerNormalDist`](../p-q/powerNormalDist.md) · [`tsallisQGaussianDist`](../t-v/tsallisQGaussianDist.md)
<!-- END GENERATED -->

Member of the Johnson system: a transform of a standard normal.

## Details

- The type is one of `'SB'` (bounded), `'SU'` (unbounded), `'SL'` (lognormal) or `'SN'` (normal).
- `gamma` is finite and `delta > 0`; `mu` finite and `sigma` positive.
- `x = mu + sigma g((Z - gamma)/delta)` for a standard normal `Z`, where `g` is the logistic, `sinh`, exponential or identity map.
- `'SN'` recovers `normalDist` and `'SL'` a log-normal law.

## Examples

### Basic Examples

```ts
johnsonDist('SU', 0, 1).cdf(Math.sinh(1)); // => 0.8413447460685428
```

## See Also

[`normalDist`](../n-o/normalDist.md), [`logNormalDist`](../k-l/logNormalDist.md), [`skewNormalDist`](../s/skewNormalDist.md), and [`logisticDist`](../k-l/logisticDist.md).
