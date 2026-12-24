# weibullDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/weibull.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/weibull.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
weibullDist(k: f64, lambda?: f64): Distribution
```

<!-- END GENERATED -->

Continuous Weibull distribution with shape `k` and scale `lambda`.

## Details

- The shape `k` and scale `lambda` must both be positive.
- The CDF is `1 - exp(-(x/lambda)^k)` on `[0, Infinity)`.
- The mean is `lambda Gamma(1 + 1/k)`; the variance is `lambda^2 (Gamma(1+2/k) - Gamma(1+1/k)^2)`.
- `weibullDist(1, lambda)` equals `exponentialDist(1/lambda)`, and `weibullDist(2, sigma)` equals `rayleighDist(sigma)`.
- The hazard is `(k/lambda)(x/lambda)^(k-1)`: decreasing for `k < 1`, constant for `k = 1`, increasing for `k > 1`.

## Examples

### Basic Examples

```ts
weibullDist(2, 1).mean; // => 0.8862269254527583
weibullDist(2, 1).pdf(1); // => 0.7357588823428847
weibullDist(2, 1).cdf(1); // => 0.6321205588285577
```

### Scope

```ts
weibullDist(2, 1).variance; // => 0.21460183660255128
weibullDist(2, 1).mode; // => 0.7071067811865476
weibullDist(2, 1).median(); // => 0.8325546111576977
```

## See Also

[`exponentialDist`](../e-f/exponentialDist.md), [`rayleighDist`](../r/rayleighDist.md), [`frechetDist`](../e-f/frechetDist.md), and [`shiftedWeibullDist`](../s/shiftedWeibullDist.md).
