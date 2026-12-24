# generalizedExponentialDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/actuarial-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/actuarial-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
generalizedExponentialDist(a: number, b: number, c: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`beniniDist`](../a-b/beniniDist.md) · [`benktanderGibratDist`](../a-b/benktanderGibratDist.md) · [`benktanderWeibullDist`](../a-b/benktanderWeibullDist.md) · [`hjorthDist`](../h-j/hjorthDist.md) · [`hotellingTSquareDist`](../h-j/hotellingTSquareDist.md) · [`hyperexponentialDist`](../h-j/hyperexponentialDist.md)
<!-- END GENERATED -->

Generalized exponential distribution with a rising hazard.

## Details

- The initial hazard `a > 0`, rise `b > 0` and speed `c > 0`.
- The hazard rises from `a` to `a + b` as `a + b(1 - exp(-c x))`.

## Examples

### Basic Examples

```ts
generalizedExponentialDist(1, 2, 3).sf(1); // => 0.09380616386849225
```

## See Also

[`exponentialDist`](../e-f/exponentialDist.md), [`gompertzMakehamDist`](../g/gompertzMakehamDist.md), [`weibullDist`](../w-z/weibullDist.md), and [`hjorthDist`](../h-j/hjorthDist.md).
