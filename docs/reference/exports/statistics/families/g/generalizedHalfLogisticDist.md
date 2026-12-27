# generalizedHalfLogisticDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/bounded-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/bounded-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
generalizedHalfLogisticDist(c: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`anglitDist`](../a-b/anglitDist.md) · [`arcsineDist`](../a-b/arcsineDist.md) · [`argusDist`](../a-b/argusDist.md) · [`bradfordDist`](../a-b/bradfordDist.md) · [`cosineDist`](../c-d/cosineDist.md)
<!-- END GENERATED -->

Generalized half-logistic distribution on `[0, 1/c]`.

## Details

- The shape `c > 0` must be positive; `loc` finite and `scale` positive.
- The CDF is `(1 - w)/(1 + w)` with `w = (1 - c x)^(1/c)`.

## Examples

### Basic Examples

```ts
generalizedHalfLogisticDist(1).cdf(0.5); // => 0.3333333333333333
```

## See Also

[`halfLogisticDist`](../h-j/halfLogisticDist.md), [`logisticDist`](../k-l/logisticDist.md), [`logLogisticDist`](../k-l/logLogisticDist.md), and [`halfNormalDist`](../h-j/halfNormalDist.md).
