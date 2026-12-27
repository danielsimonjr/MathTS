# horzflip

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`image/src/img-mathimage/plane-edit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/image/src/img-mathimage/plane-edit.ts)

**Surfaces:** functions export

**Usage**

```ts
horzflip(M: Image2D): number[][]
```

**See Also:** [`extractColorPlane`](../d-e/extractColorPlane.md) · [`grayToRgb`](../g/grayToRgb.md) · [`imageBinarize`](../i-1/imageBinarize.md) · [`imageScale`](../i-2/imageScale.md) · [`imageThreshold`](../i-3/imageThreshold.md) · [`imageTranslate`](../i-3/imageTranslate.md) · [`putregion`](../n-q/putregion.md) · [`rgbToGray`](../r/rgbToGray.md)
<!-- END GENERATED -->

Mirrors an image left to right (Mathcad `horzflip`, `fliplr`).

## Details

- `horzflip(M)` reverses the columns within each row. The original rows keep their order and contents.

## Examples

### Basic Examples

```ts
horzflip([
  [1, 2],
  [3, 4],
]); // => [[2,1],[4,3]]
```

### Scope

A flipped copy can be edited without changing the source pixels.

```ts
const image = [[1, 2, 3]];
const copy = horzflip(image);
copy[0][0] = 0;
image; // => [[1, 2, 3]]
```

## See Also

[`vertflip`](../s-v/vertflip.md) mirrors top to bottom, and [`imageReflect`](../i-2/imageReflect.md) is the Wolfram surface.
