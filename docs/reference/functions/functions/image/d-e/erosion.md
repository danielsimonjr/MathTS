# erosion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/wolfram-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/wolfram-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
erosion<T extends RasterImage>(image: T, kernel: StructuringKernel = 1): T
```

**See Also:** [`bottomHatTransform`](../b-1/bottomHatTransform.md) · [`closing`](../c/closing.md) · [`dilation`](dilation.md) · [`fillingTransform`](../f/fillingTransform.md) · [`hitMissTransform`](../h/hitMissTransform.md) · [`morphologicalTransform`](../m/morphologicalTransform.md) · [`opening`](../n-q/opening.md) · [`topHatTransform`](../s-v/topHatTransform.md)
<!-- END GENERATED -->

Morphological erosion of a gray, binary or colour image (Wolfram `Erosion`).

## Details

- `erosion(image, kernel?)` takes the minimum of the structuring element window; `kernel` is a box radius (default `1`) or a structuring matrix, and the element window reads `+Infinity` outside the image.
- Colour images erode per plane.

## Examples

### Basic Examples

An all-ones strip survives the 1x2 element, because the outside of the frame reads `+Infinity`.

```ts
erosion(
  [
    [1, 1, 1, 1],
    [1, 1, 1, 1],
  ],
  [[1, 1]]
); // => [[1,1,1,1],[1,1,1,1]]
```

## See Also

[`dilation`](dilation.md) is the paired maximum, and [`imerode`](../i-3/imerode.md) is the MATLAB surface.
