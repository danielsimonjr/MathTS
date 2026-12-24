# generalizedGammaDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/positive-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/positive-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
generalizedGammaDist(a: number, c: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`alphaDist`](../a-b/alphaDist.md) · [`betaPrimeDist`](../a-b/betaPrimeDist.md) · [`chiDist`](../c-d/chiDist.md) · [`dagumDist`](../c-d/dagumDist.md) · [`exponentiatedWeibullDist`](../e-f/exponentiatedWeibullDist.md) · [`foldedCauchyDist`](../e-f/foldedCauchyDist.md) · [`foldedNormalDist`](../e-f/foldedNormalDist.md) · [`frechetDist`](../e-f/frechetDist.md)
<!-- END GENERATED -->

Generalized gamma distribution: the law of `G^(1/c)` for a gamma variate `G`.

## Details

- The shape `a > 0` and the power `c` (not 0) are required; `loc` finite and `scale` positive.
- A negative `c` gives the inverse laws (`c = -1` is the inverse gamma law).
- `generalizedGammaDist(1, c)` is the Weibull law.

## Examples

### Basic Examples

```ts
generalizedGammaDist(1, 2).cdf(1); // => 0.6321205588285583
```

## See Also

[`gammaDist`](../g/gammaDist.md), [`weibullDist`](../w-z/weibullDist.md), [`inverseGammaDist`](../h-j/inverseGammaDist.md), and [`exponentiatedWeibullDist`](../e-f/exponentiatedWeibullDist.md).
