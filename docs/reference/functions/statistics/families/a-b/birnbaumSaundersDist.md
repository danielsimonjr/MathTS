# birnbaumSaundersDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/parametric-families/lifetime-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/parametric-families/lifetime-families.ts)

**Surfaces:** functions export

**Usage**

```ts
birnbaumSaundersDist(beta: number, gamma: number): Distribution
```

**See Also:** [`burrDist`](burrDist.md) · [`erlangDist`](../e-f/erlangDist.md) · [`gompertzMakehamDist`](../g/gompertzMakehamDist.md) · [`inverseGammaDist`](../h-j/inverseGammaDist.md)
<!-- END GENERATED -->

Birnbaum–Saunders (fatigue life) distribution.

## Details

- The scale `beta > 0` is the median and the shape `gamma > 0`.
- `X = beta (gamma Z/2 + sqrt((gamma Z/2)^2 + 1))^2` for a standard normal `Z`.
- The mean is `beta (1 + gamma^2/2)`.

## Examples

### Basic Examples

```ts
birnbaumSaundersDist(2, 0.5).cdf(2); // => 0.5
birnbaumSaundersDist(2, 0.5).mean; // => 2.25
```

## See Also

[`normalDist`](../n-o/normalDist.md), [`inverseGaussianDist`](../h-j/invGaussDist.md), [`weibullDist`](../w-z/weibullDist.md), and [`gammaDist`](../g/gammaDist.md).
