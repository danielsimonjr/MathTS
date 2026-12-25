# imflatfield

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/contrast.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/contrast.ts)

**Surfaces:** functions export

**Usage**

```ts
imflatfield(image: Image2D, sigma: number | readonly [number, number], mask?: Image2D, options?: ImflatfieldOptions): Image2D
imflatfield(image: Image3D, sigma: number | readonly [number, number], mask?: Image2D, options?: ImflatfieldOptions): Image3D
imflatfield(image: Image2D | Image3D, sigma: number | readonly [number, number], mask?: Image2D, options: ImflatfieldOptions = {}): Image2D | Image3D
```

**See Also:** [`decorrstretch`](../d-e/decorrstretch.md) · [`imadjust`](../i-1/imadjust.md) · [`imadjustn`](../i-1/imadjustn.md) · [`imsharpen`](../i-5/imsharpen.md) · [`stretchlim`](../s-v/stretchlim.md)
<!-- END GENERATED -->

Flat-field (shading) correction: divides out a slowly varying illumination field (MATLAB `imflatfield`).

## Details

- `imflatfield(image, sigma, mask?, options?)` estimates the illumination as `imgaussfilt(I, sigma)` (or the masked normalized convolution estimate when `mask` is given), divides by that field, and rescales by the image mean.
- `sigma` is a positive Gaussian standard deviation (scalar or `[sigmaY, sigmaX]`); the optional binary `mask` (1 = fit, 0 = exclude) must match the image size, and `options.filterSize` may pin the filter window.
- Pixels where the estimated field is at or below `1e-12` keep their input value.
- Works on 2-D grayscale and `H x W x C` color images; a mask size mismatch throws.

## Examples

### Basic Examples

Doubling the lower half lifts it toward the image mean.

```ts
imflatfield(
  [
    [1, 1],
    [2, 2],
  ],
  2
); // => [[1.0730241924003565,1.0730241924003565],[1.8725635088904995,1.8725635088904995]]
```

### Options

With a mask, excluded pixels do not contribute to the fitted field.

```ts
imflatfield(
  [
    [0.5, 1],
    [0.5, 1],
  ],
  10,
  [
    [1, 0],
    [0, 0],
  ]
); // => [[0.75,1.5],[0.75,1.5]]
```

## See Also

[`imgaussfilt`](imgaussfilt.md) is the smoother this function reuses, and [`imsharpen`](../i-5/imsharpen.md) also builds on the same Gaussian.
