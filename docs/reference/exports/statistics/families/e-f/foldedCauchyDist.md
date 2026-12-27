# foldedCauchyDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/positive-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/positive-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
foldedCauchyDist(c: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`alphaDist`](../a-b/alphaDist.md) · [`betaPrimeDist`](../a-b/betaPrimeDist.md) · [`chiDist`](../c-d/chiDist.md) · [`dagumDist`](../c-d/dagumDist.md) · [`exponentiatedWeibullDist`](exponentiatedWeibullDist.md) · [`foldedNormalDist`](foldedNormalDist.md) · [`frechetDist`](frechetDist.md) · [`generalizedGammaDist`](../g/generalizedGammaDist.md)
<!-- END GENERATED -->

Folded Cauchy distribution: the law of `|C + c|` for a standard Cauchy `C`.

## Details

- The shape `c >= 0` is the location before the fold; `loc` finite and `scale` positive.
- The mean and variance are infinite.

## Examples

### Basic Examples

```ts
foldedCauchyDist(1).quantile(0.5); // => 1.4142135623730951
```

## See Also

[`cauchyDist`](../c-d/cauchyDist.md), [`halfCauchyDist`](../h-j/halfCauchyDist.md), [`foldedNormalDist`](../e-f/foldedNormalDist.md), and [`skewCauchyDist`](../s/skewCauchyDist.md).
