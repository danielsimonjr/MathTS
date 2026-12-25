# watershedIft

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-label/watershed.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-label/watershed.ts)

**Surfaces:** functions export

**Usage**

```ts
watershedIft(input: NDImage, markers: NDImage, structure?: NDImage): NDImage
```

<!-- END GENERATED -->

Watershed segmentation by image-foresting transform (SciPy `watershed_ift`).

## Details

- `watershedIft(input, markers, structure?)` floods from the nonzero markers over an integer height map (`[0, 65535]`), assigning each pixel the marker reachable through the lowest terrain; ties and unreached areas follow the walk order.
- The `structure` element (default the plus cross) selects the connectivity; both arrays must be integer arrays of equal shape.

## Examples

### Basic Examples

Two markers split the gradient field.

```ts
watershedIft(
  [
    [0, 1, 2],
    [1, 2, 3],
    [2, 3, 4],
  ],
  [
    [1, 0, 0],
    [0, 0, 0],
    [0, 0, 2],
  ]
); // => [[1,1,1],[1,1,2],[1,2,2]]
```

## See Also

[`imageSegmentationComponents`](../i-2/imageSegmentationComponents.md) and [`morphologicalComponents`](../m/morphologicalComponents.md) label by connectivity instead of terrain.
