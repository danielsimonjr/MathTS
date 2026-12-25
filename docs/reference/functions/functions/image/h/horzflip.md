# horzflip

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathimage/plane-edit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathimage/plane-edit.ts)

**Surfaces:** functions export

**Usage**

```ts
horzflip(M: Image2D): number[][]
```

**See Also:** [`extractColorPlane`](../d-e/extractColorPlane.md) · [`grayToRgb`](../g/grayToRgb.md) · [`imageBinarize`](../i-1/imageBinarize.md) · [`imageScale`](../i-2/imageScale.md) · [`imageThreshold`](../i-3/imageThreshold.md) · [`imageTranslate`](../i-3/imageTranslate.md) · [`putregion`](../n-q/putregion.md) · [`rgbToGray`](../r/rgbToGray.md)
<!-- END GENERATED -->

Mirrors an image left to right (Mathcad `horzflip`, `fliplr`).

## Details

- `horzflip(M)` reverses the columns of each row.

## Examples

### Basic Examples

```ts
horzflip([
  [1, 2],
  [3, 4],
]); // => [[2,1],[4,3]]
```

## See Also

[`vertflip`](../s-v/vertflip.md) mirrors top to bottom, and [`imageReflect`](../i-2/imageReflect.md) is the Wolfram surface.
