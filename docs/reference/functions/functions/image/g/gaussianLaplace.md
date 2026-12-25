# gaussianLaplace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/nd-derivatives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/nd-derivatives.ts)

**Surfaces:** functions export

**Usage**

```ts
gaussianLaplace(input: NDImage, sigma: number | readonly number[], options: GaussianDerivativeOptions = {}): NDImage
```

**See Also:** [`gaussianGradientMagnitude`](gaussianGradientMagnitude.md) · [`genericGradientMagnitude`](genericGradientMagnitude.md) · [`genericLaplace`](genericLaplace.md) · [`ndLaplace`](../n-q/ndLaplace.md) · [`prewitt`](../n-q/prewitt.md)
<!-- END GENERATED -->

Laplacian of Gaussian: the sum of second-order Gaussian derivatives (`scipy.ndimage.gaussian_laplace` parity).

## Details

- `gaussianLaplace(input, sigma, options?)` computes the axis-2 Gaussian derivative along each axis in `options.axes` (order 0 on the others) and sums.
- `sigma` is a positive standard deviation (or one per filtered axis); options `mode` (default `'reflect'`), `cval`, `truncate`, and `radius` follow [`gaussianFilter`](gaussianFilter.md).
- Zero-crossings of the output mark smooth edges at scale `sigma`.

## Examples

### Basic Examples

A delta gives the negative Mexican-hat kernel at the center.

```ts
gaussianLaplace(
  [
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
  ],
  0.6,
  { mode: 'nearest' }
); // => [[0.27060130535949106,0.2373912620932771,0.27060130535949106],[0.2373912620932771,-2.4480820801524894,0.2373912620932771],[0.27060130535949106,0.2373912620932771,0.27060130535949106]]
```

## See Also

[`gaussianGradientMagnitude`](gaussianGradientMagnitude.md) uses first derivatives instead, and [`ndLaplace`](../n-q/ndLaplace.md) is the unsmoothed form.
