# cosineDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/bounded-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/bounded-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
cosineDist(loc?: number, scale?: number): Distribution
```

**See Also:** [`anglitDist`](../a-b/anglitDist.md) · [`arcsineDist`](../a-b/arcsineDist.md) · [`argusDist`](../a-b/argusDist.md) · [`bradfordDist`](../a-b/bradfordDist.md) · [`generalizedHalfLogisticDist`](../g/generalizedHalfLogisticDist.md)
<!-- END GENERATED -->

Cosine distribution with density `(1 + cos x)/(2 pi)` on `[-pi, pi]`.

## Details

- The location `loc` is finite and the scale positive.
- The variance is `pi^2/3 - 2`.

## Examples

### Basic Examples

```ts
cosineDist().variance; // => 1.2898681336964528
cosineDist().mean; // => 0
```

## See Also

[`anglitDist`](../a-b/anglitDist.md), [`arcsineDist`](../a-b/arcsineDist.md), [`wrappedCauchyDist`](../w-z/wrappedCauchyDist.md), and [`vonMisesDist`](../t-v/vonMisesDist.md).
