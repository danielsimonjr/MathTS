# imageType

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-values.ts)

**Surfaces:** functions export

**Usage**

```ts
imageType(img: ImageObject | RasterImage): ImageStorageType
```

**See Also:** [`arrayComponents`](../a/arrayComponents.md) · [`colorRules`](../c/colorRules.md) · [`darker`](../d-e/darker.md) · [`image`](../i-1/image.md) · [`imageAdd`](../i-1/imageAdd.md) · [`imageApply`](../i-1/imageApply.md) · [`imageApplyIndexed`](../i-1/imageApplyIndexed.md) · [`imageClip`](../i-1/imageClip.md)
<!-- END GENERATED -->

Reads the storage type of an image (Wolfram `ImageType`).

## Details

- `imageType(img)` returns `'bit'`, `'byte'`, `'bit16'`, `'real32'`, or `'real'`; a plain raster reads `'real'`.

## Examples

### Basic Examples

```ts
imageType(image([[1, 2]])); // => 'real'
```

## See Also

[`image`](../i-1/image.md) sets the type at construction.
