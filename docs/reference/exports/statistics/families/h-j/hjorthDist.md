# hjorthDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/actuarial-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/actuarial-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
hjorthDist(m: number, s: number, f: number): Distribution
```

**See Also:** [`beniniDist`](../a-b/beniniDist.md) · [`benktanderGibratDist`](../a-b/benktanderGibratDist.md) · [`benktanderWeibullDist`](../a-b/benktanderWeibullDist.md) · [`generalizedExponentialDist`](../g/generalizedExponentialDist.md) · [`hotellingTSquareDist`](hotellingTSquareDist.md) · [`hyperexponentialDist`](hyperexponentialDist.md)
<!-- END GENERATED -->

Hjorth distribution with a bathtub-capable hazard.

## Details

- The Rayleigh scale `m > 0`, scale `s > 0` and shape `f >= 0`.
- The hazard is `x/m^2 + f/(x + s)`.
- `f = 0` is the Rayleigh law with scale `m`.

## Examples

### Basic Examples

```ts
hjorthDist(1, 1, 0).sf(1); // => 0.6065306597126334
```

## See Also

[`rayleighDist`](../r/rayleighDist.md), [`weibullDist`](../w-z/weibullDist.md), [`generalizedExponentialDist`](../g/generalizedExponentialDist.md), and [`gompertzMakehamDist`](../g/gompertzMakehamDist.md).
