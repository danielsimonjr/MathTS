# imageLines

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-features/feature-detect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-features/feature-detect.ts)

**Surfaces:** functions export

**Usage**

```ts
imageLines(image: Image2D, options: ImageLinesOptions = {}): ImageLine[]
```

**See Also:** [`imageCorners`](../i-1/imageCorners.md) · [`imageKeypoints`](imageKeypoints.md)
<!-- END GENERATED -->

Straight line segments from a Hough accumulator (Wolfram `ImageLines`).

## Details

- `imageLines(image, options?)` edges the intensity raster, accumulates over `options.numAngles` angles (default `180`), and returns the line segments at cells above `options.threshold` (default `0.5`), separated by `options.minDistance` (default `9`) and `options.minAngle` (default `10`), capped by `options.maxFeatures`, optionally limited to `options.masking`.
- Each record carries the segment end points.

## Examples

### Basic Examples

A single bright line yields multiple sub-segments on this small edge case.

```ts
imageLines(
  [
    [0, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  { threshold: 0.1, minDistance: 2, minAngle: 2, numAngles: 90 }
).length; // => 29
```

## See Also

[`houghlines`](../h/houghlines.md) exposes the raw MATLAB pipeline.
