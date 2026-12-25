# hitMissTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/wolfram-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/wolfram-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
hitMissTransform(image: Image2D, kernel: Image2D): Image2D
```

**See Also:** [`bottomHatTransform`](../b-1/bottomHatTransform.md) · [`closing`](../c/closing.md) · [`dilation`](../d-e/dilation.md) · [`erosion`](../d-e/erosion.md) · [`fillingTransform`](../f/fillingTransform.md) · [`morphologicalTransform`](../m/morphologicalTransform.md) · [`opening`](../n-q/opening.md) · [`topHatTransform`](../s-v/topHatTransform.md)
<!-- END GENERATED -->

Hit-or-miss transform of a binary image (Wolfram `HitMissTransform`).

## Details

- `hitMissTransform(image, kernel)` keeps the pixels whose neighborhood matches the kernel: `1` cells must be foreground, `-1` cells background, `0` cells free; entries outside `{1, 0, -1}` throw.
- Pattern cells outside the image read background.

## Examples

### Basic Examples

The single-cell kernel `[[1]]` matches every foreground pixel.

```ts
hitMissTransform(
  [
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
  ],
  [[1]]
); // => [[0,0,0],[0,1,0],[0,0,0]]
```

## See Also

[`bwhitmiss`](../b-1/bwhitmiss.md) separates the two patterns, and [`binaryHitOrMiss`](../b-1/binaryHitOrMiss.md) is the SciPy form.
