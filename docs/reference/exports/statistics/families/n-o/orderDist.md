# orderDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/composed-families/order-and-splice.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/composed-families/order-and-splice.ts)

**Surfaces:** functions export

**Usage**

```ts
orderDist(sample: readonly [Distribution, number] | readonly Distribution[], k: number): Distribution
```

**See Also:** [`splicedDist`](../s/splicedDist.md)
<!-- END GENERATED -->

Distribution of an order statistic: the `k`-th smallest of independent variables.

## Details

- `sample` is `[dist, n]` for `n` draws from one law, or an array of laws (all continuous or all discrete).
- `k` is the rank from 1 (the minimum) to `n` (the maximum).

## Examples

### Basic Examples

```ts
orderDist([uniformDist(0, 1), 5], 2).mean; // => 0.3333333333333342
orderDist([uniformDist(0, 1), 5], 2).cdf(0.5); // => 0.8125
```

## See Also

[`uniformDist`](../t-v/uniformDist.md), [`betaDist`](../a-b/betaDist.md), [`transformedDist`](../t-v/transformedDist.md), and [`mixtureDist`](../m/mixtureDist.md).
