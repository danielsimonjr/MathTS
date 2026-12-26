# gmdistribution

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-procedures/mixture-and-clusters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-procedures/mixture-and-clusters.ts)

**Surfaces:** functions export

**Usage**

```ts
gmdistribution(mu: Rows, sigma: GmmCovariance | { components: readonly GmmCovariance[]; }, p?: ArrayLike<number>): GaussianMixtureDistribution
```

**See Also:** [`cluster`](cluster.md)
<!-- END GENERATED -->

Gaussian mixture distribution built from its parameters.

## Details

- `gmdistribution(mu, sigma, p?)`: `mu` holds one mean per row, `p` the mixing proportions (scaled to sum 1, default equal), and `sigma` is one shared covariance (a matrix or a variance vector) or `{ components: [...] }` with one per component.
- To estimate a mixture from data use a `fitgmdist` fit.

## Examples

### Basic Examples

```ts
const gm = gmdistribution([[0], [4]], [[1]], [0.5, 0.5]);
gm.cdf([[2]]); // => [0.5]
gm.pdf([[0]]); // => [0.19953805531359878]
```

## See Also

[`cluster`](cluster.md) labels the data of a mixture; [`fitgmdist`](../../spatial-clustering/a-h/fitgmdist.md) (not in the public index) estimates one from data.
