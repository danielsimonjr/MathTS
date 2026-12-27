# smoothKernelDistribution

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/derived/smooth-kernel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/derived/smooth-kernel.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
smoothKernelDistribution(data: ArrayLike<f64>, opts?: SmoothKernelOptions): SmoothKernelDistribution
```

<!-- END GENERATED -->

Smooth kernel density estimate from 1-D sample data.

## Details

- `data` is non-empty; `options.kernel` (default `'gaussian'`) and `bandwidth` (default Silverman's rule) are optional.
- Six kernels are supported; `interpolationPoints` switches on grid interpolation.
- The mean is the sample mean and the variance is the center variance plus `h^2 Var(K)`.

## Examples

### Basic Examples

```ts
smoothKernelDistribution([1, 2, 2, 4]).mean; // => 2.25
smoothKernelDistribution([1, 2, 2, 4]).cdf(2); // => 0.4940151523917317
```

## See Also

[`kernelMixtureDist`](../k-l/kernelMixtureDist.md), [`kernelDist`](../k-l/kernelDist.md), [`empiricalDist`](../e-f/empiricalDist.md), and [`histogramDist`](../h-j/histogramDist.md).
