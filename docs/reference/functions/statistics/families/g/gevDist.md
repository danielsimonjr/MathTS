# gevDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/parametric-families/extreme-value-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/parametric-families/extreme-value-families.ts)

**Surfaces:** functions export

**Usage**

```ts
gevDist(xi: number, mu?: number, sigma?: number): Distribution
```

**See Also:** [`extremeValueDist`](../e-f/extremeValueDist.md) · [`generalizedParetoDist`](generalizedParetoDist.md) · [`gevQuantile`](gevQuantile.md)
<!-- END GENERATED -->

Generalized extreme value (GEV) distribution.

## Details

- The shape `xi` and location `mu` must be finite; the scale `sigma` positive.
- With `z = (x - mu)/sigma`, `F(x) = exp(-(1 + xi z)^(-1/xi))` where `1 + xi z > 0`.
- `xi = 0` is the Gumbel limit, `xi > 0` the Frechet, and `xi < 0` the reversed Weibull.

## Examples

### Basic Examples

```ts
gevDist(0.5).cdf(1); // => 0.6411803884299546
```

## See Also

[`gumbelDist`](../g/gumbelDist.md), [`frechetDist`](../e-f/frechetDist.md), [`extremeValueDist`](../e-f/extremeValueDist.md), and [`generalizedParetoDist`](../g/generalizedParetoDist.md).
