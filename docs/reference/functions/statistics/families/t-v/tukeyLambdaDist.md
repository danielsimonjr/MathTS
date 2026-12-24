# tukeyLambdaDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/numeric-families/lambda-kappa-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/numeric-families/lambda-kappa-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
tukeyLambdaDist(lambda: number | readonly [number, number], mu?: number, sigma?: number | readonly [number, number]): Distribution
```

**See Also:** [`kappa4Dist`](../k-l/kappa4Dist.md) · [`wakebyDist`](../w-z/wakebyDist.md)
<!-- END GENERATED -->

Tukey lambda distribution, given by its quantile function.

## Details

- `lambda` (or a `[lower, upper]` pair) is the shape; `mu` the location and `sigma` the scale.
- The support is bounded where `lambda` is positive.

## Examples

### Basic Examples

```ts
tukeyLambdaDist(2).support(); // => [-0.5, 0.5]
tukeyLambdaDist(2).mean; // => 0
```

## See Also

[`wakebyDist`](../w-z/wakebyDist.md), [`kappa4Dist`](../k-l/kappa4Dist.md), [`logisticDist`](../k-l/logisticDist.md), and [`uniformDist`](../t-v/uniformDist.md).
