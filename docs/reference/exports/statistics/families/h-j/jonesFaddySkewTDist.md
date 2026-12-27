# jonesFaddySkewTDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/bell-shaped-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/bell-shaped-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
jonesFaddySkewTDist(a: number, b: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`asymmetricLaplaceDist`](../a-b/asymmetricLaplaceDist.md) · [`hyperbolicSecantDist`](hyperbolicSecantDist.md) · [`johnsonDist`](johnsonDist.md) · [`moyalDist`](../m/moyalDist.md) · [`powerLogNormalDist`](../p-q/powerLogNormalDist.md) · [`powerNormalDist`](../p-q/powerNormalDist.md) · [`tsallisQGaussianDist`](../t-v/tsallisQGaussianDist.md)
<!-- END GENERATED -->

Skew-t distribution of Jones and Faddy, built from a beta variable.

## Details

- The upper-tail shape `a` and lower-tail shape `b` must both be positive.
- It is the law of `(2B - 1) sqrt(a+b)/(2 sqrt(B(1-B)))` for a beta variable `B` of shapes `a` and `b`.
- `a = b` gives Student's t with `2a` degrees of freedom.
- Moments of order `n` exist only for `n < 2 min(a, b)`.

## Examples

### Basic Examples

```ts
jonesFaddySkewTDist(2, 2).cdf(0); // => 0.5
jonesFaddySkewTDist(2, 2).variance; // => 2
```

## See Also

[`tDist`](../t-v/tDist.md), [`skewNormalDist`](../s/skewNormalDist.md), [`skewCauchyDist`](../s/skewCauchyDist.md), and [`betaDist`](../a-b/betaDist.md).
