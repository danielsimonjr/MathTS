# opening

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/wolfram-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/wolfram-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
opening<T extends RasterImage>(image: T, kernel: StructuringKernel = 1): T
```

**See Also:** [`bottomHatTransform`](../b-1/bottomHatTransform.md) · [`closing`](../c/closing.md) · [`dilation`](../d-e/dilation.md) · [`erosion`](../d-e/erosion.md) · [`fillingTransform`](../f/fillingTransform.md) · [`hitMissTransform`](../h/hitMissTransform.md) · [`morphologicalTransform`](../m/morphologicalTransform.md) · [`topHatTransform`](../s-v/topHatTransform.md)
<!-- END GENERATED -->

Morphological opening of a gray, binary or colour image (Wolfram `Opening`).

## Details

- `opening(image, kernel?)` erodes then dilates with the same element, removing bright details smaller than the structuring element; the result never increases the image.
- `kernel` is a box radius (default `1`) or a structuring matrix; colour images process per plane.

## Examples

### Basic Examples

A single bright pixel on this small image drops (the frame reads `-Infinity`, so every window meets it).

```ts
opening(
  [
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
  ],
  1
); // => [[0,0,0],[0,0,0],[0,0,0]]
```

## See Also

[`closing`](../c/closing.md) is the dual, and [`imopen`](../i-4/imopen.md) is the MATLAB surface.
