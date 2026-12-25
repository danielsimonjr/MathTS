# imageTranslate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathimage/plane-edit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathimage/plane-edit.ts)

**Surfaces:** functions export

**Usage**

```ts
imageTranslate(M: Image2D, rows: number, cols: number, pad: number = 0): number[][]
```

**See Also:** [`extractColorPlane`](../d-e/extractColorPlane.md) · [`grayToRgb`](../g/grayToRgb.md) · [`horzflip`](../h/horzflip.md) · [`imageBinarize`](../i-1/imageBinarize.md) · [`imageScale`](../i-2/imageScale.md) · [`imageThreshold`](imageThreshold.md) · [`putregion`](../n-q/putregion.md) · [`rgbToGray`](../r/rgbToGray.md)
<!-- END GENERATED -->

Moves an image by whole pixels (Mathcad `translate`).

## Details

- `imageTranslate(M, rows, cols, pad?)` shifts the content `rows` down and `cols` right (negative values the other way), keeping the size and filling the exposed area with `pad` (default `0`).
- Both offsets must be integers.

## Examples

### Basic Examples

```ts
imageTranslate(
  [
    [1, 2],
    [3, 4],
  ],
  1,
  0,
  9
); // => [[9,9],[1,2]]
```

## See Also

[`imtranslate`](../i-5/imtranslate.md) allows interpolated shifts, and [`putregion`](../n-q/putregion.md) places content instead.
