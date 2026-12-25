# fourierUniform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-transform/fourier-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-transform/fourier-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
fourierUniform(input: NDImage, size: number | readonly number[], options?: FourierFilterOptions): NDImage
fourierUniform(input: ComplexNDImage, size: number | readonly number[], options?: FourierFilterOptions): ComplexNDImage
fourierUniform(input: NDImage | ComplexNDImage, size: number | readonly number[], options: FourierFilterOptions = {}): NDImage | ComplexNDImage
```

**See Also:** [`fourierEllipsoid`](fourierEllipsoid.md) · [`fourierGaussian`](fourierGaussian.md) · [`fourierShift`](fourierShift.md)
<!-- END GENERATED -->

Box (uniform) filter in the Fourier domain (`scipy.ndimage.fourier_uniform` parity).

## Details

- `fourierUniform(input, size, options?)` multiplies the spectrum by the sinc transfer `sinc(pi size k / N)` along every axis, the Fourier transform of a box average of the given `size`.
- Real input is treated as a real spectrum; complex `{ real, imag }` input returns the same shape; `options.size`/`options.axes` read a real transform.

## Examples

### Basic Examples

The DC component of a constant spectrum is untouched.

```ts
fourierUniform([4], 1); // => [4]
```

## See Also

[`fourierGaussian`](fourierGaussian.md) uses a Gaussian transfer, and [`uniformFilter`](../s-v/uniformFilter.md) runs in the spatial domain.
