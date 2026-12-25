# imagePeriodogram

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-wolfram/wolfram-image.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-wolfram/wolfram-image.ts)

**Surfaces:** functions export

**Usage**

```ts
imagePeriodogram(image: Image2D, options: ImagePeriodogramOptions = {}): Image2D
```

**See Also:** [`alphaChannel`](../a/alphaChannel.md) · [`binarize`](../b-1/binarize.md) · [`edgeDetect`](../d-e/edgeDetect.md) · [`imageAdjust`](../i-1/imageAdjust.md) · [`imageRotate`](imageRotate.md) · [`threshold`](../s-v/threshold.md)
<!-- END GENERATED -->

Power spectrum of an image, log-compressed for display (Wolfram `ImagePeriodogram`).

## Details

- `imagePeriodogram(image, options?)` computes the squared magnitude of the 2-D FFT; `options.logScale` (default true) applies `log(1 + |F|^2)` and normalizes to `[0, 1]`, and `options.removeMean` (default false) subtracts the mean first.
- The output is a 2-D image of the same size.

## Examples

### Basic Examples

The spectrum image keeps the input's size.

```ts
imagePeriodogram([[0.3, 0.5, 0.3]]).length; // => 1
```

## See Also

[`psf2otf`](../n-q/psf2otf.md) computes the complex spectrum instead of the power image.
