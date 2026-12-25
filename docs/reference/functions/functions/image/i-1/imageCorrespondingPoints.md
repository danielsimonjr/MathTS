# imageCorrespondingPoints

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-features/feature-match.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-features/feature-match.ts)

**Surfaces:** functions export

**Usage**

```ts
imageCorrespondingPoints(first: RasterImage, second: RasterImage, options: CorrespondingPointsOptions = {}): [[number, number][], [number, number][]]
```

**See Also:** [`imageAlign`](imageAlign.md) · [`imageStitch`](../i-2/imageStitch.md)
<!-- END GENERATED -->

Matches corresponding points of two images (Wolfram `ImageCorrespondingPoints`).

## Details

- `imageCorrespondingPoints(first, second, options?)` detects keypoints in both images, matches them by descriptor with the `options.ratio` (default `0.8`) test, fits `options.transformation` (default `'perspective'`) with RANSAC at `options.tolerance` (default `3`), and returns `[pointsInFirst, pointsInSecond]`.
- Identical images match fully; too few matches degrade the fit.

## Examples

### Basic Examples

Two lists, one per image.

```ts
imageCorrespondingPoints(
  [
    [0, 0],
    [1, 1],
  ],
  [
    [0, 0],
    [1, 1],
  ]
).length; // => 2
```

## See Also

[`imageAlign`](../i-1/imageAlign.md) fits the transform from these pairs, and [`imageFeatureTrack`](../i-2/imageFeatureTrack.md) follows points over time.
