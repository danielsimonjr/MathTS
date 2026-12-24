# truncate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/truncate-dist.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/truncate-dist.ts)

**Surfaces:** functions export

**Usage**

```ts
truncate(dist: Distribution, lb?: number, ub?: number): TruncatedDistribution
```

<!-- END GENERATED -->

Truncate a distribution object onto an interval (`scipy.stats.truncate` parity).

## Details

- Returns a full distribution whose density is `f(x)/(F(ub) − F(lb))` on `[lb, ub]`, with exact CDF/quantile transforms, inverse-CDF sampling, and quantile-guided adaptive Gauss-Legendre moments.
- The descriptor exposes `lb`, `ub`, `normalization` (the base mass on the interval), and `base`.

## Examples

### Basic Examples

```ts
truncate(normalDist(0, 1), -1, 1).cdf(0); // => 0.5
```

## See Also

[`truncatedNormalCDF`](truncatedNormalCDF.md) is the free-function form for the normal law.
