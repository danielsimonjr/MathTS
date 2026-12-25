# localAdaptiveBinarize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/binarize-methods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/binarize-methods.ts)

**Surfaces:** functions export

**Usage**

```ts
localAdaptiveBinarize(image: RasterImage, radius: number, coefficients: readonly [number, number, number] = [1, 0, 0]): Image2D
```

**See Also:** [`chanVeseBinarize`](../c/chanVeseBinarize.md) · [`findThreshold`](../f/findThreshold.md) · [`morphologicalBinarize`](../m/morphologicalBinarize.md) · [`regionBinarize`](../r/regionBinarize.md)
<!-- END GENERATED -->

Local adaptative thresholding over a truncated box window (Wolfram `localAdaptiveBinarize`).

## Details

- `localAdaptiveBinarize(image, radius, coefficients?)` writes 1 where `pixel > alpha * localMean + beta * localDeviation + gamma`, evaluated in the truncated box of pixel radius `radius` (default coefficients `[1, 0, 0]`).
- `radius` must be positive; the mean is the window average and the deviation the sample standard deviation.

## Examples

### Basic Examples

A bright and a dark pixel classify around each other.

```ts
localAdaptiveBinarize(
  [
    [0.2, 0.9],
    [0.9, 0.2],
  ],
  1
); // => [[0,1],[1,0]]
```

## See Also

[`binarize`](../b-1/binarize.md) is the global form, and [`threshold`](../s-v/threshold.md) is the Wolfram surface for one image.
