# imageSegmentationComponents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/segmentation-components.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/segmentation-components.ts)

**Surfaces:** functions export

**Usage**

```ts
imageSegmentationComponents(image: RasterImage, options: ImageSegmentationOptions = {}): Image2D
```

**See Also:** [`imageForestingComponents`](imageForestingComponents.md) · [`imageMesh`](imageMesh.md) · [`imageSegmentationFilter`](imageSegmentationFilter.md)
<!-- END GENERATED -->

Felzenszwalb-Huttenlocher graph segmentation to a label image (Wolfram `ImageSegmentationComponents`).

## Details

- `imageSegmentationComponents(image, options?)` builds the pixel-similarity graph and merges regions with the Felzenszwalb-Huttenlocher rule; `options.scale` (default `1`) sizes `k`, `options.sigma` (default `0.8`) smooths first, and `options.minSize` (default `20`) removes small regions.
- The output is a label image; non-finite values throw.

## Examples

### Basic Examples

Two halves split into two labels.

```ts
imageSegmentationComponents(
  [
    [0.1, 0.2],
    [0.85, 0.9],
  ],
  { minSize: 1 }
).length; // => 2
```

## See Also

[`imageSegmentationFilter`](imageSegmentationFilter.md) recolours instead of labelling.
