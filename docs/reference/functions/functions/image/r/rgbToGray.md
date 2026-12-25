# rgbToGray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathimage/plane-edit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathimage/plane-edit.ts)

**Surfaces:** functions export

**Usage**

```ts
rgbToGray(M: ColorPlanes): number[][]
```

**See Also:** [`extractColorPlane`](../d-e/extractColorPlane.md) · [`grayToRgb`](../g/grayToRgb.md) · [`horzflip`](../h/horzflip.md) · [`imageBinarize`](../i-1/imageBinarize.md) · [`imageScale`](../i-2/imageScale.md) · [`imageThreshold`](../i-3/imageThreshold.md) · [`imageTranslate`](../i-3/imageTranslate.md) · [`putregion`](../n-q/putregion.md)
<!-- END GENERATED -->

Converts a colour image to grayscale luma (Mathcad `rgb_to_gray`).

## Details

- `rgbToGray(M)` computes `0.299 R + 0.587 G + 0.114 B` (ITU-R BT.601) for every `H x W x 3` pixel; the image must hold three channels.

## Examples

### Basic Examples

White and black.

```ts
rgbToGray([[[255, 255, 255]], [[0, 0, 0]]]); // => [[255],[0]]
```

## See Also

[`rgbToYiq`](../r/rgbToYiq.md) shares the luma row, and [`grayToRgb`](../g/grayToRgb.md) reverses toward colour.
