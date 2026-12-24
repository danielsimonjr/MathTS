# splicedDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/composed-families/order-and-splice.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/composed-families/order-and-splice.ts)

**Surfaces:** functions export

**Usage**

```ts
splicedDist(weights: ArrayLike<number>, boundaries: ArrayLike<number>, dists: readonly Distribution[]): Distribution
```

**See Also:** [`orderDist`](../n-o/orderDist.md)
<!-- END GENERATED -->

Spliced distribution: laws cut to intervals with weights.

## Details

- `weights` are non-negative and scaled to sum 1; `boundaries` increase with one more entry than there are laws.
- `dists[i]` is cut to `[boundaries[i], boundaries[i+1]]` with probability `weights[i]`.
- The first and last boundaries may be infinite.

## Examples

### Basic Examples

```ts
splicedDist([9, 1], [-Infinity, 1, Infinity], [normalDist(0, 1), exponentialDist(2)]).cdf(1); // => 0.9
```

## See Also

[`mixtureDist`](../m/mixtureDist.md), [`truncatedDist`](../t-v/truncatedDist.md), [`orderDist`](../n-o/orderDist.md), and [`parameterMixtureDist`](../p-q/parameterMixtureDist.md).
