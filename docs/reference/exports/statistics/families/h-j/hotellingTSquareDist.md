# hotellingTSquareDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/actuarial-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/actuarial-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
hotellingTSquareDist(p: number, m: number): Distribution
```

**See Also:** [`beniniDist`](../a-b/beniniDist.md) · [`benktanderGibratDist`](../a-b/benktanderGibratDist.md) · [`benktanderWeibullDist`](../a-b/benktanderWeibullDist.md) · [`generalizedExponentialDist`](../g/generalizedExponentialDist.md) · [`hjorthDist`](hjorthDist.md) · [`hyperexponentialDist`](hyperexponentialDist.md)
<!-- END GENERATED -->

Hotelling's T-squared distribution.

## Details

- The dimension `p > 0` and degrees of freedom `m > p - 1`.
- It is `p m/(m - p + 1) F(p, m - p + 1)`; the mean is `p m/(m - p - 1)` for `m > p + 1`.

## Examples

### Basic Examples

```ts
hotellingTSquareDist(2, 5).mean; // => 5
```

## See Also

[`fDist`](../e-f/fDist.md), [`betaPrimeDist`](../a-b/betaPrimeDist.md), [`wishartDist`](../w-z/wishartDist.md), and [`multivariateNormal`](../m/multivariateNormal.md).
