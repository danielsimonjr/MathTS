# image

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-values.ts)

**Surfaces:** functions export

**Usage**

```ts
image(data: RasterImage, type: ImageStorageType = 'real'): ImageObject
```

**See Also:** [`arrayComponents`](../a/arrayComponents.md) · [`colorRules`](../c/colorRules.md) · [`darker`](../d-e/darker.md) · [`imageAdd`](imageAdd.md) · [`imageApply`](imageApply.md) · [`imageApplyIndexed`](imageApplyIndexed.md) · [`imageClip`](imageClip.md) · [`imageMultiply`](../i-2/imageMultiply.md)
<!-- END GENERATED -->

Builds an image object from a raster (Wolfram `Image`).

## Details

- `image(data, type?)` wraps an `H x W` or `H x W x C` array as `{ type, width, height, channels, data, values }`; `type` is `'bit'`, `'byte'`, `'bit16'`, `'real32'`, or `'real'` (default).
- Integer types clamp and round into the type range and divide `values` by the type maximum; real types keep the values.

## Examples

### Basic Examples

A real image keeps its raster.

```ts
image([[0, 128]]).width; // => 2
```

### Options

A byte image saturates at 255 and reports `values` on `[0, 1]`.

```ts
imageType(image([[0, 300]], 'byte')); // => 'byte'
image([[0, 300]], 'byte').values; // => [[0,1]]
```

## See Also

[`imageType`](../i-3/imageType.md) reads the type back, and [`thumbnail`](../s-v/thumbnail.md) resizes an image object.
