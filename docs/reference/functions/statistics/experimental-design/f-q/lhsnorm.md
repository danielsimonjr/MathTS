# lhsnorm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/sampling-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/sampling-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
lhsnorm(mu: readonly number[] | Float64Array, sigma: readonly (readonly number[])[], n: number, opts?: LhsNormOptions): number[][]
```

**See Also:** [`LogNormal`](LogNormal.md) · [`Normal`](Normal.md) · [`Uniform`](../r-w/Uniform.md) · [`Weibull`](../r-w/Weibull.md) · [`lhsdesign`](lhsdesign.md) · [`montecarlo`](montecarlo.md)
<!-- END GENERATED -->

Latin hypercube sample from a multivariate normal `N(mu, sigma)`.

## Details

- `lhsnorm(mu, sigma, n, opts?)` uses the Iman-Conover rank correlation: every marginal column lands one sample in each normal stratum and the covariance stays close to `sigma`.

## Examples

### Basic Examples

```ts
lhsnorm(
  [0, 0],
  [
    [1, 0],
    [0, 1],
  ],
  3,
  { seed: 2 }
).length; // => 3
```

## See Also

{lhsdesign@experimental-design} is the unit-cube form; {montecarlo@experimental-design} propagates the draws.
