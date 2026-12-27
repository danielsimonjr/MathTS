# extremeValueDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/parametric-families/extreme-value-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/parametric-families/extreme-value-families.ts)

**Surfaces:** functions export

**Usage**

```ts
extremeValueDist(mu?: number, sigma?: number): Distribution
```

**See Also:** [`generalizedParetoDist`](../g/generalizedParetoDist.md) · [`gevDist`](../g/gevDist.md) · [`gevQuantile`](../g/gevQuantile.md)
<!-- END GENERATED -->

Type I smallest extreme-value distribution (the minimum form of the Gumbel law).

## Details

- The location `mu` is the mode and the scale `sigma` must be positive.
- The CDF is `1 - exp(-exp((x - mu)/sigma))`.
- The mean is `mu - sigma gamma` (Euler's constant) and the variance is `pi^2 sigma^2/6`.

## Examples

### Basic Examples

```ts
extremeValueDist(0, 1).cdf(0); // => 0.6321205588285577
extremeValueDist(0, 1).mean; // => -0.5772156649015329
```

## See Also

[`gumbelDist`](../g/gumbelDist.md), [`gevDist`](../g/gevDist.md), [`weibullDist`](../w-z/weibullDist.md), and [`frechetDist`](../e-f/frechetDist.md).
