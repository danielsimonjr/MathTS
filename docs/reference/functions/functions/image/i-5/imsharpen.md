# imsharpen

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/contrast.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/contrast.ts)

**Surfaces:** functions export

**Usage**

```ts
imsharpen(image: Image2D, options?: ImsharpenOptions): Image2D
imsharpen(image: Image3D, options?: ImsharpenOptions): Image3D
imsharpen(image: Image2D | Image3D, options: ImsharpenOptions = {}): Image2D | Image3D
```

**See Also:** [`decorrstretch`](../d-e/decorrstretch.md) · [`imadjust`](../i-1/imadjust.md) · [`imadjustn`](../i-1/imadjustn.md) · [`imflatfield`](../i-4/imflatfield.md) · [`stretchlim`](../s-v/stretchlim.md)
<!-- END GENERATED -->

Unsharp-mask sharpening with thresholding (MATLAB `imsharpen`).

## Details

- `imsharpen(image, options?)` computes `detail = image - imgaussfilt(image, radius)` and adds `amount * detail` where `|detail| >= threshold * (image range)`.
- Options: `radius` (Gaussian sigma, `> 0`, default `1`), `amount` (sharpening strength, `>= 0`, default `0.8`), `threshold` (edge-picking threshold in `[0, 1]`, default `0`: all pixels sharpen).
- `threshold` is compared against `threshold * (max - min)` of the image; a constant image keeps its value (`detail` is 0) whatever `amount` does.
- Works on 2-D grayscale and `H x W x C` color images.

## Examples

### Basic Examples

An edge gets overshoot under it.

```ts
imsharpen(
  [
    [0, 0],
    [1, 1],
  ],
  { radius: 0.5, amount: 1 }
); // => [[-0.10650697891920072,-0.10650697891920072],[1.1065069789192012,1.1065069789192012]]
```

### Possible Issues

Large `radius` values smear the lowpass over most of the image, so `detail` approaches 0 and sharpening weakens.

## See Also

[`imgaussfilt`](../i-4/imgaussfilt.md) is the lowpass inside the unsharp mask, and [`imadjust`](../i-1/imadjust.md) moves ranges instead of adding contrast.
