# halfLogisticDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/positive-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/positive-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
halfLogisticDist(loc?: number, scale?: number): Distribution
```

**See Also:** [`alphaDist`](../a-b/alphaDist.md) · [`betaPrimeDist`](../a-b/betaPrimeDist.md) · [`chiDist`](../c-d/chiDist.md) · [`dagumDist`](../c-d/dagumDist.md) · [`exponentiatedWeibullDist`](../e-f/exponentiatedWeibullDist.md) · [`foldedCauchyDist`](../e-f/foldedCauchyDist.md) · [`foldedNormalDist`](../e-f/foldedNormalDist.md) · [`frechetDist`](../e-f/frechetDist.md)
<!-- END GENERATED -->

Half-logistic distribution: the law of `|L|` for a standard logistic `L`.

## Details

- The location `loc` is finite and the scale positive.
- The CDF is `tanh(x/2)`; the mean is `2 ln(2)`.

## Examples

### Basic Examples

```ts
halfLogisticDist().mean; // => 1.3862943611198906
```

## See Also

[`logisticDist`](../k-l/logisticDist.md), [`generalizedHalfLogisticDist`](../g/generalizedHalfLogisticDist.md), [`halfNormalDist`](../h-j/halfNormalDist.md), and [`halfCauchyDist`](../h-j/halfCauchyDist.md).
