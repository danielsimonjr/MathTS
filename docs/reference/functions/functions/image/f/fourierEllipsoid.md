# fourierEllipsoid

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-transform/fourier-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-transform/fourier-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
fourierEllipsoid(input: NDImage, size: number | readonly number[], options?: FourierFilterOptions): NDImage
fourierEllipsoid(input: ComplexNDImage, size: number | readonly number[], options?: FourierFilterOptions): ComplexNDImage
fourierEllipsoid(input: NDImage | ComplexNDImage, size: number | readonly number[], options: FourierFilterOptions = {}): NDImage | ComplexNDImage
```

**See Also:** [`fourierGaussian`](fourierGaussian.md) · [`fourierShift`](fourierShift.md) · [`fourierUniform`](fourierUniform.md)
<!-- END GENERATED -->

Ellipsoid filter in the Fourier domain (`scipy.ndimage.fourier_ellipsoid` parity).

## Details

- `fourierEllipsoid(input, size, options?)` multiplies the spectrum by an analytic ellipsoid transfer in 1-D, 2-D, or 3-D (higher rank throws); `size` is the per-axis width.
- Real input is treated as a real spectrum; complex `{ real, imag }` input returns the same shape.

## Examples

### Basic Examples

The DC component of a constant spectrum is untouched.

```ts
fourierEllipsoid([4], 1); // => [4]
```

## See Also

[`fourierGaussian`](fourierGaussian.md) and [`fourierUniform`](fourierUniform.md) are the other analytic transfers.
