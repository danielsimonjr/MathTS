# fourierShift

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-transform/fourier-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-transform/fourier-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
fourierShift(input: NDImage | ComplexNDImage, shift: number | readonly number[], options: FourierFilterOptions = {}): ComplexNDImage
```

**See Also:** [`fourierEllipsoid`](fourierEllipsoid.md) · [`fourierGaussian`](fourierGaussian.md) · [`fourierUniform`](fourierUniform.md)
<!-- END GENERATED -->

Fourier-domain sub-pixel shift (`scipy.ndimage.fourier_shift` parity).

## Details

- `fourierShift(input, shift, options?)` multiplies by the phase ramp `exp(-2 pi i k shift / N)` per axis, shifting the inverse transform by a fractional number of samples; the result is always a `{ real, imag }` spectrum.
- `shift` is a scalar or one value per axis; `options.size`/`options.axes` read a real transform.

## Examples

### Basic Examples

The DC component carries no phase and stays.

```ts
fourierShift([4], 1); // => {"real":[4],"imag":[0]}
```

## See Also

[`ndShift`](../n-q/ndShift.md) shifts in the spatial domain instead.
