# powerNormalDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/bell-shaped-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/bell-shaped-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
powerNormalDist(c: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`asymmetricLaplaceDist`](../a-b/asymmetricLaplaceDist.md) · [`hyperbolicSecantDist`](../h-j/hyperbolicSecantDist.md) · [`johnsonDist`](../h-j/johnsonDist.md) · [`jonesFaddySkewTDist`](../h-j/jonesFaddySkewTDist.md) · [`moyalDist`](../m/moyalDist.md) · [`powerLogNormalDist`](powerLogNormalDist.md) · [`tsallisQGaussianDist`](../t-v/tsallisQGaussianDist.md)
<!-- END GENERATED -->

Power-normal distribution: the smallest of `c` independent standard normals.

## Details

- The power `c > 0` must be positive; `loc` finite and `scale` positive.
- The survival function is `Phi(-x)^c`.
- For an integer `c`, it is the law of the minimum of `c` independent standard normal variables.

## Examples

### Basic Examples

```ts
powerNormalDist(2).sf(0); // => 0.25
powerNormalDist(2).cdf(0); // => 0.75
```

## See Also

[`normalDist`](../n-o/normalDist.md), [`powerLogNormalDist`](../p-q/powerLogNormalDist.md), [`extremeValueDist`](../e-f/extremeValueDist.md), and [`gumbelDist`](../g/gumbelDist.md).
