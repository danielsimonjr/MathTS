# fillingTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-regions/wolfram-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-regions/wolfram-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
fillingTransform<T extends RasterImage>(image: T, depthOrMarker?: number | Image2D, options: CornerNeighborsOptions = {}): T
```

**See Also:** [`bottomHatTransform`](../b-1/bottomHatTransform.md) · [`closing`](../c/closing.md) · [`dilation`](../d-e/dilation.md) · [`erosion`](../d-e/erosion.md) · [`hitMissTransform`](../h/hitMissTransform.md) · [`morphologicalTransform`](../m/morphologicalTransform.md) · [`opening`](../n-q/opening.md) · [`topHatTransform`](../s-v/topHatTransform.md)
<!-- END GENERATED -->

Fills holes and dark basins (Wolfram `FillingTransform`).

## Details

- `fillingTransform(image, depthOrMarker?)` raises every basin that does not touch the image frame to the level where it would overflow (binary holes fill); a number `h` fills only basins of depth at most `h`, and a marker image fills only the filled basins that hold a nonzero marker pixel.
- `options.cornerNeighbors` (default false) selects the dark-pixel adjacency (`false` matches `binaryFillHoles`/`imfill`).
- A `NaN` pixel throws.

## Examples

### Basic Examples

The one-pixel hole of a filled square fills.

```ts
fillingTransform([
  [1, 1, 1],
  [1, 0, 1],
  [1, 1, 1],
]); // => [[1,1,1],[1,1,1],[1,1,1]]
```

### Options

With a marker, only the basin holding the marker fills.

```ts
fillingTransform(
  [
    [1, 1, 1],
    [1, 0, 1],
    [1, 1, 1],
  ],
  [
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
  ]
); // => [[1,1,1],[1,1,1],[1,1,1]]
```

## See Also

[`imfill`](../i-4/imfill.md) is the MATLAB surface, and [`binaryFillHoles`](../b-1/binaryFillHoles.md) is the SciPy binary form.
