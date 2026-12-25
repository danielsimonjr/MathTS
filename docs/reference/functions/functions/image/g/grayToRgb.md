# grayToRgb

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathimage/plane-edit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathimage/plane-edit.ts)

**Surfaces:** functions export

**Usage**

```ts
grayToRgb(M: Image2D, colormap: Image2D, options?: GrayToRgbOptions & { packed?: false }): Image3D
grayToRgb(M: Image2D, colormap: Image2D, options: GrayToRgbOptions & { packed: true }): Image2D
grayToRgb(M: Image2D, colormap: Image2D, options: GrayToRgbOptions = {}): ColorPlanes
```

**See Also:** [`extractColorPlane`](../d-e/extractColorPlane.md) · [`horzflip`](../h/horzflip.md) · [`imageBinarize`](../i-1/imageBinarize.md) · [`imageScale`](../i-2/imageScale.md) · [`imageThreshold`](../i-3/imageThreshold.md) · [`imageTranslate`](../i-3/imageTranslate.md) · [`putregion`](../n-q/putregion.md) · [`rgbToGray`](../r/rgbToGray.md)
<!-- END GENERATED -->

Maps gray levels through a colour map (Mathcad `gray_to_rgb`).

## Details

- `grayToRgb(M, colormap, options?)` reads each map row as `[level, r, g, b]` (levels must strictly increase) and linearly interpolates the RGB triple in the level interval that a pixel falls into; the example below shows the `t = 1/5` blend between the two rows.
- `options.packed: true` returns Mathcad's `rows x 3 cols` matrix instead of an `H x W x 3` image.

## Examples

### Basic Examples

A value one fifth between the two levels.

```ts
grayToRgb(
  [[1]],
  [
    [0, 255, 0, 0],
    [5, 0, 0, 255],
  ]
); // => [[[204,0,51]]]
```

## See Also

[`rgbToGray`](../r/rgbToGray.md) converts the other way, and [`imapplymatrix`](../i-3/imapplymatrix.md) is a fixed linear channel map.
