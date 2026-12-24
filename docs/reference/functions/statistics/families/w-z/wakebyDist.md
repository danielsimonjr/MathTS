# wakebyDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/numeric-families/lambda-kappa-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/numeric-families/lambda-kappa-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
wakebyDist(alpha: number, beta: number, gamma?: number, delta?: number, mu?: number): Distribution
```

**See Also:** [`kappa4Dist`](../k-l/kappa4Dist.md) · [`tukeyLambdaDist`](../t-v/tukeyLambdaDist.md)
<!-- END GENERATED -->

Wakeby distribution, given by its quantile function.

## Details

- The parameters must give an increasing quantile function; `wakebyDist(1, 1)` is the uniform law.

## Examples

### Basic Examples

```ts
wakebyDist(1, 1).cdf(0.25); // => 0.25
wakebyDist(1, 1).mean; // => 0.5
```

## See Also

[`tukeyLambdaDist`](../t-v/tukeyLambdaDist.md), [`kappa4Dist`](../k-l/kappa4Dist.md), [`uniformDist`](../t-v/uniformDist.md), and [`generalizedParetoDist`](../g/generalizedParetoDist.md).
