# closing

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/wolfram-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/wolfram-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
closing<T extends RasterImage>(image: T, kernel: StructuringKernel = 1): T
```

**See Also:** [`bottomHatTransform`](../b-1/bottomHatTransform.md) · [`dilation`](../d-e/dilation.md) · [`erosion`](../d-e/erosion.md) · [`fillingTransform`](../f/fillingTransform.md) · [`hitMissTransform`](../h/hitMissTransform.md) · [`morphologicalTransform`](../m/morphologicalTransform.md) · [`opening`](../n-q/opening.md) · [`topHatTransform`](../s-v/topHatTransform.md)
<!-- END GENERATED -->

Morphological closing of a gray, binary or colour image (Wolfram `Closing`).

## Details

- `closing(image, kernel?)` dilates then erodes with the same element, filling dark details smaller than the structuring element; the result never decreases the image.
- `kernel` is a box radius (default `1`) or a structuring matrix; colour images process per plane.

## Examples

### Basic Examples

A single dark pixel fills to the neighbours' level.

```ts
closing(
  [
    [1, 1, 1],
    [1, 0, 1],
    [1, 1, 1],
  ],
  1
); // => [[1,1,1],[1,1,1],[1,1,1]]
```

## See Also

[`opening`](../n-q/opening.md) is the dual, and [`imclose`](../i-3/imclose.md) is the MATLAB surface.
