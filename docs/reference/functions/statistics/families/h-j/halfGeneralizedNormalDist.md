# halfGeneralizedNormalDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/positive-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/positive-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
halfGeneralizedNormalDist(beta: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`alphaDist`](../a-b/alphaDist.md) · [`betaPrimeDist`](../a-b/betaPrimeDist.md) · [`chiDist`](../c-d/chiDist.md) · [`dagumDist`](../c-d/dagumDist.md) · [`exponentiatedWeibullDist`](../e-f/exponentiatedWeibullDist.md) · [`foldedCauchyDist`](../e-f/foldedCauchyDist.md) · [`foldedNormalDist`](../e-f/foldedNormalDist.md) · [`frechetDist`](../e-f/frechetDist.md)
<!-- END GENERATED -->

Upper half of a generalized normal distribution.

## Details

- The shape `beta > 0` must be positive; `loc` finite and `scale` positive.
- The density is proportional to `exp(-x^beta)` for `x >= 0`.
- `halfGeneralizedNormalDist(1)` is the exponential law and `beta = 2` the half-normal.

## Examples

### Basic Examples

```ts
halfGeneralizedNormalDist(1).cdf(1); // => 0.6321205588285583
```

## See Also

[`generalizedNormalDist`](../g/generalizedNormalDist.md), [`halfNormalDist`](../h-j/halfNormalDist.md), [`exponentialDist`](../e-f/exponentialDist.md), and [`exponentialPowerDist`](../e-f/exponentialPowerDist.md).
