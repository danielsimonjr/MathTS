# imgaborfilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-kernels/gabor.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-kernels/gabor.ts)

**Surfaces:** functions export

**Usage**

```ts
imgaborfilt(image: Image2D, filterOrWavelength: GaborFilter | number, orientation?: number, options?: GaborOptions): ImgaborfiltResult
```

**See Also:** [`gabor`](../g/gabor.md)
<!-- END GENERATED -->

Filters an image with one or more Gabor filters (MATLAB `imgaborfilt`).

## Details

- `imgaborfilt(image, filterOrWavelength, orientation?, options?)` takes a [`gabor`](../g/gabor.md) filter object directly, or builds one from a wavelength plus an orientation (then required), and returns `{ magnitude, phase }` convolution images.
- An array of filters extends to magnitude/phase arrays.

## Examples

### Basic Examples

Filtering through a built filter returns magnitude and phase.

```ts
imgaborfilt([[1]], gabor(2, 0)).magnitude.length; // => 1
```

## See Also

[`gabor`](../g/gabor.md) builds the filters.
