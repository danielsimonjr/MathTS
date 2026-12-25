# alphaChannel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-wolfram/wolfram-image.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-wolfram/wolfram-image.ts)

**Surfaces:** functions export

**Usage**

```ts
alphaChannel(image: Image2D | Image3D): Image2D
```

**See Also:** [`binarize`](../b-1/binarize.md) · [`edgeDetect`](../d-e/edgeDetect.md) · [`imageAdjust`](../i-1/imageAdjust.md) · [`imagePeriodogram`](../i-2/imagePeriodogram.md) · [`imageRotate`](../i-2/imageRotate.md) · [`threshold`](../s-v/threshold.md)
<!-- END GENERATED -->

Extracts the alpha plane of an image (Wolfram `AlphaChannel`).

## Details

- `alphaChannel(image)` returns the last channel when the image holds 4 channels (or the second of 2); a 3-channel or 1-channel image returns an all-ones plane, and a plain grayscale image returns all ones.
- The output is a 2-D plane of the image's height and width.

## Examples

### Basic Examples

A 4-channel pixel keeps only its alpha.

```ts
alphaChannel([[[1, 2, 3, 0.5]]]); // => [[0.5]]
```

### Scope

Without alpha the plane is ones.

```ts
alphaChannel([[[1, 2, 3]]]); // => [[1]]
alphaChannel([[1, 2]]); // => [[1,1]]
```

## See Also

[`setAlphaChannel`](../s-v/setAlphaChannel.md) writes the plane, and [`removeAlphaChannel`](../r/removeAlphaChannel.md) drops it.
