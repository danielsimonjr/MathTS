# benktanderWeibullDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/actuarial-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/actuarial-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
benktanderWeibullDist(a: number, b: number): Distribution
```

**See Also:** [`beniniDist`](beniniDist.md) · [`benktanderGibratDist`](benktanderGibratDist.md) · [`generalizedExponentialDist`](../g/generalizedExponentialDist.md) · [`hjorthDist`](../h-j/hjorthDist.md) · [`hotellingTSquareDist`](../h-j/hotellingTSquareDist.md) · [`hyperexponentialDist`](../h-j/hyperexponentialDist.md)
<!-- END GENERATED -->

Benktander Weibull distribution (Benktander type II).

## Details

- The shape `a > 0` and `b` in `(0, 1]`.
- The survival function is `x^(b-1) exp((a/b)(1 - x^b))` for `x >= 1`.
- For `b = 1` it is a shifted exponential law.

## Examples

### Basic Examples

```ts
benktanderWeibullDist(2, 0.5).mean; // => 1.5
```

## See Also

[`benktanderGibratDist`](../a-b/benktanderGibratDist.md), [`weibullDist`](../w-z/weibullDist.md), [`shiftedWeibullDist`](../s/shiftedWeibullDist.md), and [`paretoDist`](../p-q/paretoDist.md).
