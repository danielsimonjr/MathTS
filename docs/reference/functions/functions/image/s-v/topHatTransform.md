# topHatTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/wolfram-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/wolfram-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
topHatTransform<T extends RasterImage>(image: T, kernel: StructuringKernel = 1): T
```

**See Also:** [`bottomHatTransform`](../b-1/bottomHatTransform.md) · [`closing`](../c/closing.md) · [`dilation`](../d-e/dilation.md) · [`erosion`](../d-e/erosion.md) · [`fillingTransform`](../f/fillingTransform.md) · [`hitMissTransform`](../h/hitMissTransform.md) · [`morphologicalTransform`](../m/morphologicalTransform.md) · [`opening`](../n-q/opening.md)
<!-- END GENERATED -->

Top-hat transform: the image minus its opening (Wolfram `TopHatTransform`).

## Details

- `topHatTransform(image, kernel?)` returns `image - opening(image, kernel)`, keeping bright details thinner than the structuring element (a box radius, default `1`, or a structuring matrix).
- Colour images process per plane.

## Examples

### Basic Examples

A single bright pixel of height 1 stands out over the flat field.

```ts
topHatTransform(
  [
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
  ],
  1
); // => [[0,0,0],[0,1,0],[0,0,0]]
```

## See Also

[`bottomHatTransform`](../b-1/bottomHatTransform.md) keeps dark details, and [`opening`](../n-q/opening.md) is the opening inside.
