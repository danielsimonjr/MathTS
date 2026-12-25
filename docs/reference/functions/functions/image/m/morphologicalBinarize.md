# morphologicalBinarize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/binarize-methods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/binarize-methods.ts)

**Surfaces:** functions export

**Usage**

```ts
morphologicalBinarize(image: RasterImage, thresholds?: number | readonly [number, number], options: CornerNeighborsOptions = {}): Image2D
```

**See Also:** [`chanVeseBinarize`](../c/chanVeseBinarize.md) · [`findThreshold`](../f/findThreshold.md) · [`localAdaptiveBinarize`](../k-l/localAdaptiveBinarize.md) · [`regionBinarize`](../r/regionBinarize.md)
<!-- END GENERATED -->

Hysteresis binarization with two thresholds (Wolfram `MorphologicalBinarize`).

## Details

- `morphologicalBinarize(image, thresholds?, options?)` marks every pixel above `high` and every pixel above `low` CONNECTED to one of them through pixels above `low`; a single number sets `high` and halves it to `low`, and the default `high` is Otsu's threshold.
- `options.cornerNeighbors` (default true) selects the 8- or 4-connected walk.

## Examples

### Basic Examples

The `0.6` pixels between the thresholds survive through the strong `0.9` pixel; isolated weak pixels do not.

```ts
morphologicalBinarize(
  [
    [1, 0.6, 0.2],
    [0.6, 0.9, 0.2],
    [0.2, 0.2, 0.2],
  ],
  [0.5, 0.8]
); // => [[1,1,0],[1,1,0],[0,0,0]]
```

## See Also

[`binarize`](../b-1/binarize.md) is the plain threshold, and [`findThreshold`](../f/findThreshold.md) finds the pair.
