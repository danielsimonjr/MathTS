# otf2psf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-core/fft-nd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-core/fft-nd.ts)

**Surfaces:** functions export

**Usage**

```ts
otf2psf(otf: ComplexImage2D | Image2D, outSize?: readonly number[]): Image2D
otf2psf(otf: ComplexNDImage | NDImage, outSize?: readonly number[]): NDImage
otf2psf(otf: ComplexNDImage | NDImage, outSize?: readonly number[]): NDImage
```

**See Also:** [`psf2otf`](psf2otf.md)
<!-- END GENERATED -->

Converts an optical transfer function (OTF) back into a spatial point-spread function (PSF) (MATLAB `otf2psf`).

## Details

- `otf2psf(otf, outSize?)` takes the N-D inverse DFT of the OTF, circularly shifts index `(0, 0, ...)` back to the center `floor(size / 2)`, and crops to `outSize` (default: the OTF shape).
- `otf` is a `{ real, imag }` object from [`psf2otf`](psf2otf.md) or a purely real nested array; a real array is treated as an all-real OTF.
- `outSize` must have the same axis count as the OTF, with each entry in the range `[1, otfSize]` of that axis: the output is cropped from the top-left corner after the recentring shift.
- Mismatched `real`/`imag` shapes, an empty OTF, or a non-object input throw.

## Examples

### Basic Examples

The all-ones OTF is the spectrum of a centered unit impulse.

```ts
otf2psf([[1, 1, 1]]); // => [[0,1,0]]
```

### Properties & Relations

The round trip through [`psf2otf`](psf2otf.md) is exact.

```ts
otf2psf(
  psf2otf([
    [1, 2],
    [3, 4],
  ])
); // => [[1,2],[3,4]]
```

## See Also

[`psf2otf`](psf2otf.md) is the forward transform, and [`deconvwnr`](../d-e/deconvwnr.md) plus the other deconvolution entry points take these OTFs.
