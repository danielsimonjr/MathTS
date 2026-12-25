# regionBinarize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/binarize-methods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/binarize-methods.ts)

**Surfaces:** functions export

**Usage**

```ts
regionBinarize(image: RasterImage, marker: Image2D, d: number, options: CornerNeighborsOptions = {}): Image2D
```

**See Also:** [`chanVeseBinarize`](../c/chanVeseBinarize.md) · [`findThreshold`](../f/findThreshold.md) · [`localAdaptiveBinarize`](../k-l/localAdaptiveBinarize.md) · [`morphologicalBinarize`](../m/morphologicalBinarize.md)
<!-- END GENERATED -->

Grows a binary region from marker pixels within a distance `d` (Wolfram `regionBinarize`).

## Details

- `regionBinarize(image, marker, d, options?)` floods from the nonzero cells of `marker` into pixels whose intensity stays within `d` of the marked region's value; the marker must match the image's height and width.
- `options.cornerNeighbors` (default true) selects the 4- or 8-connected flood.

## Examples

### Basic Examples

The marked `0.9` region grows over pixels within 0.4 of it.

```ts
regionBinarize(
  [
    [0.9, 0.9, 0.1],
    [0.9, 0.5, 0.1],
    [0.1, 0.1, 0.1],
  ],
  [
    [1, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ],
  0.4
); // => [[1,1,0],[1,1,0],[0,0,0]]
```

## See Also

[`regGrow`](regGrow.md) returns the same flood with region statistics, and [`findThreshold`](../f/findThreshold.md) picks global thresholds instead.
