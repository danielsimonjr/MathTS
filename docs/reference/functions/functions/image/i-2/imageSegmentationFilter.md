# imageSegmentationFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/segmentation-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/segmentation-components.ts)

**Surfaces:** functions export

**Usage**

```ts
imageSegmentationFilter<T extends RasterImage>(image: T, marker: Image2D, options: ImageSegmentationOptions & { labels?: Image2D; background?: number } = {}): T
```

**See Also:** [`imageForestingComponents`](imageForestingComponents.md) · [`imageMesh`](imageMesh.md) · [`imageSegmentationComponents`](imageSegmentationComponents.md)
<!-- END GENERATED -->

Marks the pixels of a segmentation region (Wolfram `ImageSegmentationFilter`).

## Details

- `imageSegmentationFilter(image, marker, options?)` returns the base image with the marker's segment (from `options.labels`, or freshly computed with the [`imageSegmentationComponents`](imageSegmentationComponents.md) options) written at the marker's region, or `options.background` outside.

## Examples

### Basic Examples

The raster keeps its size; the marker pins one segment.

```ts
imageSegmentationFilter(
  [
    [0.1, 0.2],
    [0.85, 0.9],
  ],
  [
    [1, 0],
    [0, 0],
  ],
  { minSize: 1 }
).length; // => 2
```

## See Also

[`imageSegmentationComponents`](imageSegmentationComponents.md) labels every region.
