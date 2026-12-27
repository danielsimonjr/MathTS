# beniniDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/actuarial-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/actuarial-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
beniniDist(alpha: number, beta: number, sigma?: number): Distribution
```

**See Also:** [`benktanderGibratDist`](benktanderGibratDist.md) · [`benktanderWeibullDist`](benktanderWeibullDist.md) · [`generalizedExponentialDist`](../g/generalizedExponentialDist.md) · [`hjorthDist`](../h-j/hjorthDist.md) · [`hotellingTSquareDist`](../h-j/hotellingTSquareDist.md) · [`hyperexponentialDist`](../h-j/hyperexponentialDist.md)
<!-- END GENERATED -->

Benini distribution.

## Details

- The shapes `alpha > 0` and `beta > 0`; `sigma` is the lower end of the support.
- The survival function is `exp(-alpha L - beta L^2)` with `L = ln(x/sigma)`.

## Examples

### Basic Examples

```ts
beniniDist(1, 1).sf(Math.E); // => 0.1353352832366127
```

## See Also

[`logNormalDist`](../k-l/logNormalDist.md), [`logGammaDist`](../k-l/logGammaDist.md), [`paretoDist`](../p-q/paretoDist.md), and [`benktanderGibratDist`](../a-b/benktanderGibratDist.md).
