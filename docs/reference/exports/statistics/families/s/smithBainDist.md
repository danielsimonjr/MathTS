# smithBainDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/positive-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/positive-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
smithBainDist(b: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`alphaDist`](../a-b/alphaDist.md) · [`betaPrimeDist`](../a-b/betaPrimeDist.md) · [`chiDist`](../c-d/chiDist.md) · [`dagumDist`](../c-d/dagumDist.md) · [`exponentiatedWeibullDist`](../e-f/exponentiatedWeibullDist.md) · [`foldedCauchyDist`](../e-f/foldedCauchyDist.md) · [`foldedNormalDist`](../e-f/foldedNormalDist.md) · [`frechetDist`](../e-f/frechetDist.md)
<!-- END GENERATED -->

Smith–Bain exponential power distribution of lifetimes.

## Details

- The shape `b > 0` must be positive; `loc` finite and `scale` positive.
- The survival function is `exp(1 - exp(x^b))`.

## Examples

### Basic Examples

```ts
smithBainDist(1).sf(1); // => 0.17937407873401723
```

## See Also

[`exponentialPowerDist`](../e-f/exponentialPowerDist.md), [`weibullDist`](../w-z/weibullDist.md), [`gompertzMakehamDist`](../g/gompertzMakehamDist.md), and [`exponentialDist`](../e-f/exponentialDist.md).
