# imagePad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-frames.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-frames.ts)

**Surfaces:** functions export

**Usage**

```ts
imagePad<T extends RasterImage>(image: T, widths: number | readonly [readonly [number, number], readonly [number, number]], padding: ImagePadding = 0): T
```

**See Also:** [`borderDimensions`](../b-1/borderDimensions.md) · [`imageAssemble`](../i-1/imageAssemble.md) · [`imageCompose`](../i-1/imageCompose.md) · [`imageCrop`](../i-1/imageCrop.md) · [`imagePartition`](imagePartition.md) · [`imageReflect`](imageReflect.md) · [`imageResize`](imageResize.md) · [`imageTake`](../i-3/imageTake.md)
<!-- END GENERATED -->

Adds or removes border lines (Wolfram `ImagePad`).

## Details

- `imagePad(image, widths, padding?)` extends (or with negative widths removes) the borders by `[[top, bottom], [left, right]]` or one integer; `padding` is a constant or a boundary mode name (default `0`).

## Examples

### Basic Examples

One row added below, one column on the left.

```ts
imagePad(
  [[1, 2]],
  [
    [0, 1],
    [1, 0],
  ]
); // => [[0,1,2],[0,0,0]]
```

## See Also

[`padarray`](../n-q/padarray.md) is the MATLAB N-D form.
