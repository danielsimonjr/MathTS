# generalizedParetoDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/parametric-families/extreme-value-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/parametric-families/extreme-value-families.ts)

**Surfaces:** functions export

**Usage**

```ts
generalizedParetoDist(xi: number, mu?: number, sigma?: number): Distribution
```

**See Also:** [`extremeValueDist`](../e-f/extremeValueDist.md) · [`gevDist`](gevDist.md) · [`gevQuantile`](gevQuantile.md)
<!-- END GENERATED -->

Generalized Pareto distribution of exceedances over a threshold.

## Details

- The shape `xi` and threshold `mu` must be finite; the scale `sigma` positive.
- With `z = (x - mu)/sigma >= 0`, `F(x) = 1 - (1 + xi z)^(-1/xi)`.
- `xi = 0` is the exponential law; `xi < 0` has the upper end point `mu - sigma/xi`.

## Examples

### Basic Examples

```ts
generalizedParetoDist(0.5).cdf(2); // => 0.75
generalizedParetoDist(0.5).mean; // => 2
```

## See Also

[`exponentialDist`](../e-f/exponentialDist.md), [`lomaxDist`](../k-l/lomaxDist.md), [`gevDist`](../g/gevDist.md), and [`paretoDist`](../p-q/paretoDist.md).
