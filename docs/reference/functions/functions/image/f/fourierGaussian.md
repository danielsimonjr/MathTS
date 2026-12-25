# fourierGaussian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-transform/fourier-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-transform/fourier-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
fourierGaussian(input: NDImage, sigma: number | readonly number[], options?: FourierFilterOptions): NDImage
fourierGaussian(input: ComplexNDImage, sigma: number | readonly number[], options?: FourierFilterOptions): ComplexNDImage
fourierGaussian(input: NDImage | ComplexNDImage, sigma: number | readonly number[], options: FourierFilterOptions = {}): NDImage | ComplexNDImage
```

**See Also:** [`fourierEllipsoid`](fourierEllipsoid.md) · [`fourierShift`](fourierShift.md) · [`fourierUniform`](fourierUniform.md)
<!-- END GENERATED -->

Gaussian smoothing in the Fourier domain (`scipy.ndimage.fourier_gaussian` parity).

## Details

- `fourierGaussian(input, sigma, options?)` multiplies the spectrum by `exp(-2 (pi sigma k / N)^2)` per axis; real input is treated as a real spectrum (imaginary part 0), and complex `{ real, imag }` input returns the same shape.
- `options.size` and `options.axes` read the real transform's length and axes (default: infer from the input).

## Examples

### Basic Examples

The DC component of a constant spectrum is untouched.

```ts
fourierGaussian([4], 1); // => [4]
```

## See Also

[`fourierUniform`](fourierUniform.md) and [`fourierEllipsoid`](fourierEllipsoid.md) are the box and ellipsoid transfer functions, and [`gaussianFilter`](../g/gaussianFilter.md) smooths in the spatial domain.
