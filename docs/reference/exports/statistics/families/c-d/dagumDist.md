# dagumDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/positive-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/positive-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
dagumDist(p: number, a: number, b?: number): Distribution
```

**See Also:** [`alphaDist`](../a-b/alphaDist.md) · [`betaPrimeDist`](../a-b/betaPrimeDist.md) · [`chiDist`](chiDist.md) · [`exponentiatedWeibullDist`](../e-f/exponentiatedWeibullDist.md) · [`foldedCauchyDist`](../e-f/foldedCauchyDist.md) · [`foldedNormalDist`](../e-f/foldedNormalDist.md) · [`frechetDist`](../e-f/frechetDist.md) · [`generalizedGammaDist`](../g/generalizedGammaDist.md)
<!-- END GENERATED -->

Dagum distribution (Burr type III).

## Details

- The shapes `p > 0` and `a > 0` (the tail exponent) must be positive; `b` is the scale.
- The CDF is `(1 + (x/b)^(-a))^(-p)`.

## Examples

### Basic Examples

```ts
dagumDist(2, 3, 1).cdf(1); // => 0.25
```

## See Also

[`burrDist`](../a-b/burrDist.md), [`mielkeDist`](../m/mielkeDist.md), [`lomaxDist`](../k-l/lomaxDist.md), and [`betaPrimeDist`](../a-b/betaPrimeDist.md).
