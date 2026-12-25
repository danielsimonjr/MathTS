# imageReflect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-frames.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-frames.ts)

**Surfaces:** functions export

**Usage**

```ts
imageReflect<T extends RasterImage>(image: T, reflection: 'topBottom' | 'leftRight' | 'topLeft' | 'topRight' = 'topBottom'): T
```

**See Also:** [`borderDimensions`](../b-1/borderDimensions.md) · [`imageAssemble`](../i-1/imageAssemble.md) · [`imageCompose`](../i-1/imageCompose.md) · [`imageCrop`](../i-1/imageCrop.md) · [`imagePad`](imagePad.md) · [`imagePartition`](imagePartition.md) · [`imageResize`](imageResize.md) · [`imageTake`](../i-3/imageTake.md)
<!-- END GENERATED -->

Mirrors an image (Wolfram `ImageReflect`).

## Details

- `imageReflect(image, reflection?)` flips along `'topBottom'` (default), `'leftRight'`, `'topLeft'` ( transpose), or `'topRight'` (the other diagonal).

## Examples

### Basic Examples

Left-right mirror.

```ts
imageReflect(
  [
    [1, 2],
    [3, 4],
  ],
  'leftRight'
); // => [[2,1],[4,3]]
```

## See Also

[`horzflip`](../h/horzflip.md) and [`vertflip`](../s-v/vertflip.md) are the Mathcad one-axis forms.
