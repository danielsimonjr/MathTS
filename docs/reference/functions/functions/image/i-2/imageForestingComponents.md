# imageForestingComponents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/segmentation-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/segmentation-components.ts)

**Surfaces:** functions export

**Usage**

```ts
imageForestingComponents(image: RasterImage, markers?: Image2D): Image2D
```

**See Also:** [`imageMesh`](imageMesh.md) · [`imageSegmentationComponents`](imageSegmentationComponents.md) · [`imageSegmentationFilter`](imageSegmentationFilter.md)
<!-- END GENERATED -->

Image-foresting label propagation from markers (Wolfram `ImageForestingComponents`).

## Details

- `imageForestingComponents(image, markers?)` runs a cheapest-path forest over the pixel-similarity graph from the nonzero marker cells (all pixels mark themselves without `markers`) and numbers each reached region; the marker array must match the image size.

## Examples

### Basic Examples

One marker per half keeps the two halves apart.

```ts
imageForestingComponents([
  [0.1, 0.2],
  [0.85, 0.9],
]).length; // => 2
```

## See Also

[`watershedIft`](../w-y/watershedIft.md) follows terrain heights instead of similarity.
