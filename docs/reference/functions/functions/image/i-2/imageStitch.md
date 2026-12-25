# imageStitch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-features/feature-match.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-features/feature-match.ts)

**Surfaces:** functions export

**Usage**

```ts
imageStitch(images: readonly RasterImage[], options: ImageAlignOptions = {}): RasterImage
```

**See Also:** [`imageAlign`](../i-1/imageAlign.md) · [`imageCorrespondingPoints`](../i-1/imageCorrespondingPoints.md)
<!-- END GENERATED -->

Aligns and joins a list of images (Wolfram `ImageStitch`).

## Details

- `imageStitch(images, options?)` aligns each raster onto the first with the [`imageAlign`](../i-1/imageAlign.md) options, then composes the warped frames; every image must share the channel count.
- Non-empty lists only; a frame without enough matches throws.

## Examples

### Possible Issues

Tiny single-pixel frames have too little detail to register and throw.

## See Also

[`imageAlign`](../i-1/imageAlign.md) registers a pair.
