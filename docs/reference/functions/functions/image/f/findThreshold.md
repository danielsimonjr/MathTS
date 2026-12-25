# findThreshold

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/binarize-methods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/binarize-methods.ts)

**Surfaces:** functions export

**Usage**

```ts
findThreshold(image: RasterImage, method: FindThresholdMethod = 'cluster'): number
```

**See Also:** [`chanVeseBinarize`](../c/chanVeseBinarize.md) · [`localAdaptiveBinarize`](../k-l/localAdaptiveBinarize.md) · [`morphologicalBinarize`](../m/morphologicalBinarize.md) · [`regionBinarize`](../r/regionBinarize.md)
<!-- END GENERATED -->

Finds a binarization threshold by a global method (Wolfram `findThreshold`).

## Details

- `findThreshold(image, method?)` reads the image on `[0, 1]` (an `H x W` gray or `H x W x C` color raster) and returns one threshold; `'cluster'` (default) is Otsu clustering, `'median'` and `'mean'` are the plain statistics, and a `{blackFraction}` object picks the quantile that leaves that black fraction.
- Non-finite values throw.

## Examples

### Basic Examples

Otsu on a two-cluster strip.

```ts
findThreshold(
  [
    [0, 0.05, 0.05, 0.1],
    [0.9, 0.95, 0.95, 0.9],
  ],
  'cluster'
); // => 0.10245098039215686
```

### Options

```ts
findThreshold(
  [
    [0, 0.2],
    [0.4, 0.9],
  ],
  'median'
); // => 0.30000000000000004
findThreshold(
  [
    [0, 0.2],
    [0.4, 0.9],
  ],
  'mean'
); // => 0.375
```

## See Also

[`binarize`](../b-1/binarize.md) applies a threshold directly, and [`regionBinarize`](../r/regionBinarize.md) grows from markers instead.
