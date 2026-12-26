# ksdensity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/smoothed-densities/matlab-kernel-density.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/smoothed-densities/matlab-kernel-density.ts)

**Surfaces:** functions export

**Usage**

```ts
ksdensity(x: ArrayLike<number> | VectorMatrix, pts?: ArrayLike<number> | null, options?: KsdensityOptions): KsdensityResult
```

**See Also:** [`mvksdensity`](mvksdensity.md)
<!-- END GENERATED -->

Kernel smoothing estimate of a density or another function of a univariate sample.

## Details

- `ksdensity(x)` evaluates the estimate at 100 equally spaced points that cover the data and three bandwidths more (fewer for a kernel with shorter support), and returns `{ f, xi, bandwidth }`.
- The default bandwidth follows the MATLAB rule `MAD/0.6745 * (4/(3n))^(1/5)`, with the median absolute deviation `MAD`; `bandwidth` sets it.
- `function` selects the estimate: `'pdf'` (default), `'cdf'`, `'icdf'`, `'survivor'` or `'cumhazard'`; for `'icdf'` the points `pts` are probabilities.
- `kernel` names the kernel, `support` is `'unbounded'` (default), `'positive'` or `[lower, upper]`, `boundaryCorrection` is `'log'` (default) or `'reflection'`, and `weights` takes one weight per observation.

## Examples

### Basic Examples

```ts
const r = ksdensity([1, 2, 3, 4, 5, 9], [1, 5, 9]);
r.f; // => [0.10307092951437724, 0.10517992028637073, 0.042959515314653154]
const r0 = ksdensity([1, 2, 5, 6, 9]);
r0.xi.length; // => 100
```

### Options

Evaluate the smoothed CDF at the center of a symmetric sample. With a fixed bandwidth, the density contributions on either side of 2 balance.

```ts
const center = ksdensity([1, 2, 3], [2], { function: 'cdf', bandwidth: 0.5 });
center.xi; // => [2]
center.f; // => [0.5]
```

## See Also

[`mvksdensity`](mvksdensity.md) is the multivariate form; [`icdf`](../../named-distributions/i-q/icdf.md) inverts a fitted distribution; [`expectation`](../../distribution-api/b-i/expectation.md) integrates one.
