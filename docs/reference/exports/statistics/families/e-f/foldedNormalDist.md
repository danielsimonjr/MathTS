# foldedNormalDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/positive-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/positive-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
foldedNormalDist(c: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`alphaDist`](../a-b/alphaDist.md) · [`betaPrimeDist`](../a-b/betaPrimeDist.md) · [`chiDist`](../c-d/chiDist.md) · [`dagumDist`](../c-d/dagumDist.md) · [`exponentiatedWeibullDist`](exponentiatedWeibullDist.md) · [`foldedCauchyDist`](foldedCauchyDist.md) · [`frechetDist`](frechetDist.md) · [`generalizedGammaDist`](../g/generalizedGammaDist.md)
<!-- END GENERATED -->

Folded normal distribution: the law of `|Z + c|` for a standard normal `Z`.

## Details

- The shape `c >= 0` is the location before the fold; `loc` finite and `scale` positive.
- `foldedNormalDist(0)` is the half-normal law.

## Examples

### Basic Examples

```ts
foldedNormalDist(0).mean; // => 0.7978845608028652
```

## See Also

[`normalDist`](../n-o/normalDist.md), [`halfNormalDist`](../h-j/halfNormalDist.md), [`foldedCauchyDist`](../e-f/foldedCauchyDist.md), and [`truncatedNormalDist`](../t-v/truncatedNormalDist.md).
