# exponentiatedWeibullDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/positive-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/positive-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
exponentiatedWeibullDist(a: number, c: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`alphaDist`](../a-b/alphaDist.md) · [`betaPrimeDist`](../a-b/betaPrimeDist.md) · [`chiDist`](../c-d/chiDist.md) · [`dagumDist`](../c-d/dagumDist.md) · [`foldedCauchyDist`](foldedCauchyDist.md) · [`foldedNormalDist`](foldedNormalDist.md) · [`frechetDist`](frechetDist.md) · [`generalizedGammaDist`](../g/generalizedGammaDist.md)
<!-- END GENERATED -->

Exponentiated Weibull distribution.

## Details

- The shapes `a > 0` and `c > 0` must be positive; `loc` finite and `scale` positive.
- The CDF is `(1 - exp(-x^c))^a`.

## Examples

### Basic Examples

```ts
exponentiatedWeibullDist(1, 1).cdf(1); // => 0.6321205588285577
```

## See Also

[`weibullDist`](../w-z/weibullDist.md), [`generalizedGammaDist`](../g/generalizedGammaDist.md), [`exponentialDist`](../e-f/exponentialDist.md), and [`gammaDist`](../g/gammaDist.md).
