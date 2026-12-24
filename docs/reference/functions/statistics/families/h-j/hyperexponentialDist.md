# hyperexponentialDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/actuarial-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/actuarial-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
hyperexponentialDist(probs: ArrayLike<number>, rates: ArrayLike<number>): Distribution
```

**See Also:** [`beniniDist`](../a-b/beniniDist.md) · [`benktanderGibratDist`](../a-b/benktanderGibratDist.md) · [`benktanderWeibullDist`](../a-b/benktanderWeibullDist.md) · [`generalizedExponentialDist`](../g/generalizedExponentialDist.md) · [`hjorthDist`](hjorthDist.md) · [`hotellingTSquareDist`](hotellingTSquareDist.md)
<!-- END GENERATED -->

Hyperexponential distribution: a mixture of exponential laws.

## Details

- `probs` (summing to 1) and `rates` (positive) must have the same length.
- The mean is the mixture of the component means `1/rate`.

## Examples

### Basic Examples

```ts
hyperexponentialDist([0.5, 0.5], [1, 2]).mean; // => 0.75
hyperexponentialDist([0.5, 0.5], [1, 2]).variance; // => 0.6875
```

## See Also

[`exponentialDist`](../e-f/exponentialDist.md), [`mixtureDist`](../m/mixtureDist.md), [`hypoexponentialDist`](../h-j/hypoexponentialDist.md), and [`erlangDist`](../e-f/erlangDist.md).
