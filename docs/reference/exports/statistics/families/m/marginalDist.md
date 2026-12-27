# marginalDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/joint-families/composed-vectors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/joint-families/composed-vectors.ts)

**Surfaces:** functions export

**Usage**

```ts
marginalDist(dist: MultivariateDistribution, which: number): Distribution
marginalDist(dist: MultivariateDistribution, which: readonly number[]): MultivariateDistribution
```

**See Also:** [`logMultinormalDist`](../k-l/logMultinormalDist.md) · [`normalInverseGammaDist`](../n-o/normalInverseGammaDist.md) · [`productDist`](../p-q/productDist.md) · [`uniformDirectionDist`](../t-v/uniformDirectionDist.md) · [`vonMisesFisherDist`](../t-v/vonMisesFisherDist.md)
<!-- END GENERATED -->

Marginal distribution of a joint distribution.

## Details

- `dist` is a joint distribution; `which` is an index (univariate) or an array of indices (joint).
- A law with its own `marginal` method gives an exact result; otherwise the rest is integrated numerically.

## Examples

### Basic Examples

```ts
marginalDist(
  multivariateNormal(
    [1, 2],
    [
      [1, 0.5],
      [0.5, 4],
    ]
  ),
  1
).std; // => 2
marginalDist(
  multivariateNormal(
    [1, 2],
    [
      [1, 0.5],
      [0.5, 4],
    ]
  ),
  1
).mean; // => 2
```

## See Also

[`multivariateNormal`](../m/multivariateNormal.md), [`productDist`](../p-q/productDist.md), [`dirichletDist`](../c-d/dirichletDist.md), and [`binormalDist`](../a-b/binormalDist.md).
