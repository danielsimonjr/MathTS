# imageRotate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-wolfram/wolfram-image.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-wolfram/wolfram-image.ts)

**Surfaces:** functions export

**Usage**

```ts
imageRotate(image: Image2D, theta?: number, options?: ImageRotateOptions): Image2D
imageRotate(image: Image3D, theta?: number, options?: ImageRotateOptions): Image3D
imageRotate(image: Image2D | Image3D, theta: number = Math.PI / 2, options: ImageRotateOptions = {}): Image2D | Image3D
```

**See Also:** [`alphaChannel`](../a/alphaChannel.md) · [`binarize`](../b-1/binarize.md) · [`edgeDetect`](../d-e/edgeDetect.md) · [`imageAdjust`](../i-1/imageAdjust.md) · [`imagePeriodogram`](imagePeriodogram.md) · [`threshold`](../s-v/threshold.md)
<!-- END GENERATED -->

Rotates an image by radians about its centre (Wolfram `ImageRotate`).

## Details

- `imageRotate(image, theta?, options?)` rotates counter-clockwise by `theta` radians (default `pi / 2`); `options.resampling` is `'bilinear'` (default), `'nearest'`, or `'bicubic'`, `options.size` is `'fit'` (default) or `'crop'`, and `options.background` fills outside pixels (default `0`).
- Works on 2-D images and 3-D volumes.

## Examples

### Basic Examples

A quarter turn.

```ts
imageRotate(
  [
    [1, 2],
    [3, 4],
  ],
  Math.PI / 2
); // => [[2,4],[1,3]]
```

### Scope

Angle 0 is the identity.

```ts
imageRotate(
  [
    [1, 2],
    [3, 4],
  ],
  0
); // => [[1,2],[3,4]]
```

## See Also

[`imrotate`](../i-5/imrotate.md) takes degrees instead, and [`ndRotate`](../n-q/ndRotate.md) is the SciPy surface.
