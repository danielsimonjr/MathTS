# putregion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathimage/plane-edit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathimage/plane-edit.ts)

**Surfaces:** functions export

**Usage**

```ts
putregion(M: Image2D, N: Image2D, row: number, col: number): number[][]
```

**See Also:** [`extractColorPlane`](../d-e/extractColorPlane.md) · [`grayToRgb`](../g/grayToRgb.md) · [`horzflip`](../h/horzflip.md) · [`imageBinarize`](../i-1/imageBinarize.md) · [`imageScale`](../i-2/imageScale.md) · [`imageThreshold`](../i-3/imageThreshold.md) · [`imageTranslate`](../i-3/imageTranslate.md) · [`rgbToGray`](../r/rgbToGray.md)
<!-- END GENERATED -->

Puts one image into another (Mathcad `putregion`).

## Details

- `putregion(M, N, row, col)` copies `N` into `M` starting at `[row][col]`; the insertion must lie inside `M`, otherwise the call throws.

## Examples

### Basic Examples

```ts
putregion(
  [
    [0, 0],
    [0, 0],
  ],
  [[7, 8]],
  1,
  0
); // => [[0,0],[7,8]]
```

## See Also

[`imageTranslate`](../i-3/imageTranslate.md) moves content, and [`mask`](../m/mask.md) zeroes it instead.
