# binormalDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/multivariate-families/binormal.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/multivariate-families/binormal.ts)

**Surfaces:** functions export

**Usage**

```ts
binormalDist(mu: ArrayLike<number>, sigma: ArrayLike<number>, rho: number): BinormalDistribution
```

<!-- END GENERATED -->

Bivariate normal distribution.

## Details

- `mu` are the two means, `sigma` the two standard deviations (positive), and `rho` in `(-1, 1)`.
- `marginal(i)` and `conditional(i, given)` give the univariate laws.

## Examples

### Basic Examples

```ts
binormalDist([0, 0], [1, 1], 0.5).cdf([0, 0]); // => 0.3333333333333333
binormalDist([0, 0], [1, 1], 0.5).rho; // => 0.5
```

## See Also

[`multivariateNormal`](../m/multivariateNormal.md), [`beckmannDist`](../a-b/beckmannDist.md), [`logMultinormalDist`](../k-l/logMultinormalDist.md), and [`marginalDist`](../m/marginalDist.md).
