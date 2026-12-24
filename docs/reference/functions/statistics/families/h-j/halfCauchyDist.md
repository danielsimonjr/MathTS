# halfCauchyDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/positive-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/positive-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
halfCauchyDist(loc?: number, scale?: number): Distribution
```

**See Also:** [`alphaDist`](../a-b/alphaDist.md) · [`betaPrimeDist`](../a-b/betaPrimeDist.md) · [`chiDist`](../c-d/chiDist.md) · [`dagumDist`](../c-d/dagumDist.md) · [`exponentiatedWeibullDist`](../e-f/exponentiatedWeibullDist.md) · [`foldedCauchyDist`](../e-f/foldedCauchyDist.md) · [`foldedNormalDist`](../e-f/foldedNormalDist.md) · [`frechetDist`](../e-f/frechetDist.md)
<!-- END GENERATED -->

Half-Cauchy distribution: the law of `|C|` for a standard Cauchy `C`.

## Details

- The location `loc` is finite and the scale positive; the scale is the median for `loc = 0`.
- It is `foldedCauchyDist(0)`; the mean and variance are infinite.

## Examples

### Basic Examples

```ts
halfCauchyDist().cdf(1); // => 0.5
```

## See Also

[`cauchyDist`](../c-d/cauchyDist.md), [`foldedCauchyDist`](../e-f/foldedCauchyDist.md), [`halfNormalDist`](../h-j/halfNormalDist.md), and [`halfLogisticDist`](../h-j/halfLogisticDist.md).
