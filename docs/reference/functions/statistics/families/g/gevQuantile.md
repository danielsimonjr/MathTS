# gevQuantile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/parametric-families/extreme-value-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/parametric-families/extreme-value-families.ts)

**Surfaces:** functions export

**Usage**

```ts
gevQuantile(p: number, xi: number, mu?: number, sigma?: number): number
```

**See Also:** [`extremeValueDist`](../e-f/extremeValueDist.md) · [`generalizedParetoDist`](generalizedParetoDist.md) · [`gevDist`](gevDist.md)
<!-- END GENERATED -->

Quantile of the generalized extreme value distribution.

## Details

- It is the inverse of `gevCDF`: `mu + sigma ((-ln p)^(-xi) - 1)/xi`, with the Gumbel limit at `xi = 0`.
- `p` must lie in `[0, 1]`; a value outside returns `NaN`.

## Examples

### Basic Examples

```ts
gevQuantile(Math.exp(-1), 0.5, 3); // => 3
```

## See Also

[`gevDist`](../g/gevDist.md), [`gumbelDist`](../g/gumbelDist.md), [`extremeValueDist`](../e-f/extremeValueDist.md), and [`frechetDist`](../e-f/frechetDist.md).
