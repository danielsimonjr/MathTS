# benktanderGibratDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/actuarial-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/actuarial-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
benktanderGibratDist(a: number, b: number): Distribution
```

**See Also:** [`beniniDist`](beniniDist.md) · [`benktanderWeibullDist`](benktanderWeibullDist.md) · [`generalizedExponentialDist`](../g/generalizedExponentialDist.md) · [`hjorthDist`](../h-j/hjorthDist.md) · [`hotellingTSquareDist`](../h-j/hotellingTSquareDist.md) · [`hyperexponentialDist`](../h-j/hyperexponentialDist.md)
<!-- END GENERATED -->

Benktander Gibrat distribution (Benktander type I).

## Details

- The shapes `a > 0` and `b > 0` must satisfy `2b <= a(a+1)`.
- The survival function is `(1 + 2b L/a) exp(-(a+1) L - b L^2)` with `L = ln x`.

## Examples

### Basic Examples

```ts
benktanderGibratDist(2, 1).mean; // => 1.5
```

## See Also

[`beniniDist`](../a-b/beniniDist.md), [`benktanderWeibullDist`](../a-b/benktanderWeibullDist.md), [`logNormalDist`](../k-l/logNormalDist.md), and [`paretoDist`](../p-q/paretoDist.md).
