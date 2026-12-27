# fitgmdist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/vq-partition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/vq-partition.ts)

**Surfaces:** functions export

**Usage**

```ts
fitgmdist(X: readonly (readonly number[])[], k: number, opts?: FitGmDistOptions): GaussianMixtureModel
```

**See Also:** [`kmeans2`](../i-p/kmeans2.md) · [`kmedoids`](../i-p/kmedoids.md) · [`pyVq`](../i-p/pyVq.md) · [`vq`](../r-y/vq.md) · [`whiten`](../r-y/whiten.md)
<!-- END GENERATED -->

Fits a k-component Gaussian mixture model with Expectation-Maximization.

## Details

- `fitgmdist(X, k, opts?)` matches MATLAB `fitgmdist(X, k, ...)` over the `n x d` observation matrix `X` (`1 <= k <= n`).
- `opts` carries `covarianceType` (`'full'` default or `'diagonal'`), `sharedCovariance` (one pooled covariance, default `false`), `regularizationValue` (diagonal ridge, default `0`; increase it when the covariance is ill-conditioned), `replicates`, `maxIter` (`100`), `tol` (`1e-6` relative log-likelihood), `start` (`'plus'` default, `'randSample'`, or explicit `{ means, covariances, weights }`) and `seed`.
- The result exposes the MATLAB model methods `pdf(points)`, `posterior(points)`, `mahalanobis(points)` and `cluster(points)`, the last returning `{ labels, negativeLogLikelihood, posterior, logPdf, mahalanobis }` with 0-based component labels.

## Examples

### Basic Examples

```ts
const g = fitgmdist(
  [
    [0, 0],
    [0, 1],
    [4, 4],
    [6, 5],
  ],
  2,
  { seed: 1, regularizationValue: 1e-4 }
);
g.cluster([
  [1, 0],
  [5, 5],
]).labels; // => [0, 1]
g.pdf([[0, 0]])[0]; // => 9.653234877081827
```

## See Also

[`kmeans2`](../i-p/kmeans2.md) is the hard-assignment partitioner this soft model generalizes.
