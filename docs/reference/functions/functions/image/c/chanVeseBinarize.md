# chanVeseBinarize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/binarize-methods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/binarize-methods.ts)

**Surfaces:** functions export

**Usage**

```ts
chanVeseBinarize(image: RasterImage, options: ChanVeseOptions = {}): Image2D
```

**See Also:** [`findThreshold`](../f/findThreshold.md) · [`localAdaptiveBinarize`](../k-l/localAdaptiveBinarize.md) · [`morphologicalBinarize`](../m/morphologicalBinarize.md) · [`regionBinarize`](../r/regionBinarize.md)
<!-- END GENERATED -->

Chan-Vese active-contour binarization (Wolfram `chanVeseBinarize`).

## Details

- `chanVeseBinarize(image, options?)` evolves a level set toward the piecewise-constant split by region mean, with the perimeter weight `mu` (default `0.25`), the area weight `nu` (default `0`), and region weights `lambda1`/`lambda2` (default `1` each).
- `options.maxIterations` (default `500`) and `options.tolerance` (default `0.001`) end the loop.
- The output is a `0`/`1` mask; the input may be an `H x W` gray or color raster.

## Examples

### Basic Examples

A bright right half splits off from the dark left half.

```ts
chanVeseBinarize([[0.1, 0.1, 0.9, 0.9]], { maxIterations: 20 }); // => [[1,1,0,0]]
```

## See Also

[`binarize`](../b-1/binarize.md) thresholds globally instead of by regions.
