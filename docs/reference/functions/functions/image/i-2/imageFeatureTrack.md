# imageFeatureTrack

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-features/optical-flow.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-features/optical-flow.ts)

**Surfaces:** functions export

**Usage**

```ts
imageFeatureTrack(images: readonly RasterImage[], options: ImageFeatureTrackOptions = {}): ([number, number] | null)[][]
```

**See Also:** [`imageDisplacements`](../i-1/imageDisplacements.md)
<!-- END GENERATED -->

Tracks points across frames (Wolfram `ImageFeatureTrack`).

## Details

- `imageFeatureTrack(images, options?)` seeds from `options.points` (default: the corners of the first frame) and follows each by the optical flow over `options.radius` (default `7`), `options.iterations` (default `30`), `options.levels` (default `3`); the result holds one list per tracked point with a `{[row, column]}`-position per frame or `null` where the track drops.

## Examples

### Basic Examples

A flat image has no seed corners, so nothing tracks.

```ts
imageFeatureTrack([[[1, 1]], [[1, 1]]], { radius: 3, iterations: 2 }).length; // => 0
```

## See Also

[`imageCorners`](../i-1/imageCorners.md) seeds the default points, and [`imageDisplacements`](../i-1/imageDisplacements.md) gives the whole field.
