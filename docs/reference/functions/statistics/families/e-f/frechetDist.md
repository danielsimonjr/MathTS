# frechetDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/positive-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/positive-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
frechetDist(alpha: number, beta?: number, mu?: number): Distribution
```

**See Also:** [`alphaDist`](../a-b/alphaDist.md) · [`betaPrimeDist`](../a-b/betaPrimeDist.md) · [`chiDist`](../c-d/chiDist.md) · [`dagumDist`](../c-d/dagumDist.md) · [`exponentiatedWeibullDist`](exponentiatedWeibullDist.md) · [`foldedCauchyDist`](foldedCauchyDist.md) · [`foldedNormalDist`](foldedNormalDist.md) · [`generalizedGammaDist`](../g/generalizedGammaDist.md)
<!-- END GENERATED -->

Frechet distribution (extreme value type II).

## Details

- The shape `alpha > 0` (the tail exponent) must be positive; `beta` the scale and `mu` the lower end.
- The CDF is `exp(-((x - mu)/beta)^(-alpha))`.
- The mean is `beta Gamma(1 - 1/alpha) + mu` for `alpha > 1`.

## Examples

### Basic Examples

```ts
frechetDist(2, 1).cdf(1); // => 0.36787944117144233
frechetDist(2, 1).mean; // => 1.772453850905515
```

## See Also

[`gumbelDist`](../g/gumbelDist.md), [`weibullDist`](../w-z/weibullDist.md), [`gevDist`](../g/gevDist.md), and [`extremeValueDist`](../e-f/extremeValueDist.md).
