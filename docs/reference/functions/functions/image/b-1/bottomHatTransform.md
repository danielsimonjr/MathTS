# bottomHatTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/wolfram-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/wolfram-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
bottomHatTransform<T extends RasterImage>(image: T, kernel: StructuringKernel = 1): T
```

**See Also:** [`closing`](../c/closing.md) · [`dilation`](../d-e/dilation.md) · [`erosion`](../d-e/erosion.md) · [`fillingTransform`](../f/fillingTransform.md) · [`hitMissTransform`](../h/hitMissTransform.md) · [`morphologicalTransform`](../m/morphologicalTransform.md) · [`opening`](../n-q/opening.md) · [`topHatTransform`](../s-v/topHatTransform.md)
<!-- END GENERATED -->

Bottom-hat transform: the closing minus the image (Wolfram `BottomHatTransform`).

## Details

- `bottomHatTransform(image, kernel?)` returns `closing(image, kernel) - image`, keeping dark details thinner than the structuring element (a box radius, default `1`, or a structuring matrix).
- Colour images process per plane.

## Examples

### Basic Examples

The single-pixel pit that the closing fills reads 1.

```ts
bottomHatTransform(
  [
    [1, 1, 1],
    [1, 0, 1],
    [1, 1, 1],
  ],
  1
); // => [[0,0,0],[0,1,0],[0,0,0]]
```

## See Also

[`topHatTransform`](../s-v/topHatTransform.md) keeps bright details, and [`closing`](../c/closing.md) is the closing inside.
