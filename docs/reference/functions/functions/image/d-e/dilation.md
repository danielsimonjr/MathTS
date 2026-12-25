# dilation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/wolfram-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/wolfram-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
dilation<T extends RasterImage>(image: T, kernel: StructuringKernel = 1): T
```

**See Also:** [`bottomHatTransform`](../b-1/bottomHatTransform.md) · [`closing`](../c/closing.md) · [`erosion`](erosion.md) · [`fillingTransform`](../f/fillingTransform.md) · [`hitMissTransform`](../h/hitMissTransform.md) · [`morphologicalTransform`](../m/morphologicalTransform.md) · [`opening`](../n-q/opening.md) · [`topHatTransform`](../s-v/topHatTransform.md)
<!-- END GENERATED -->

Morphological dilation of a gray, binary or colour image (Wolfram `Dilation`).

## Details

- `dilation(image, kernel?)` takes the maximum of the structuring element window, reflected about its centre; `kernel` is a box radius (default `1`) or a structuring matrix.
- Colour images dilate per plane; the element window reads `-Infinity` outside the image.

## Examples

### Basic Examples

A 1x2 element shifts a pixel left (the reflection of the kernel).

```ts
dilation(
  [
    [0, 0, 0, 0],
    [0, 1, 0, 0],
    [0, 0, 0, 0],
  ],
  [[1, 1]]
); // => [[0,0,0,0],[1,1,0,0],[0,0,0,0]]
```

## See Also

[`erosion`](erosion.md) is the paired minimum, and [`imdilate`](../i-3/imdilate.md) is the MATLAB surface.
