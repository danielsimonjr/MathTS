# kappa4Dist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/numeric-families/lambda-kappa-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/numeric-families/lambda-kappa-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
kappa4Dist(h: number, k: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`tukeyLambdaDist`](../t-v/tukeyLambdaDist.md) · [`wakebyDist`](../w-z/wakebyDist.md)
<!-- END GENERATED -->

Four-parameter kappa distribution.

## Details

- The shapes `h` and `k` are finite; the CDF is `(1 - h (1 - k x)^(1/k))^(1/h)`.
- `h = 0` is the GEV law, `h = 1` the generalized Pareto, and `h = -1` the generalized logistic.

## Examples

### Basic Examples

```ts
kappa4Dist(1, 1).cdf(0.25); // => 0.25
```

## See Also

[`kappa3Dist`](../k-l/kappa3Dist.md), [`gevDist`](../g/gevDist.md), [`generalizedParetoDist`](../g/generalizedParetoDist.md), and [`wakebyDist`](../w-z/wakebyDist.md).
