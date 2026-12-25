# mapCoordinates

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-geom/nd-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-geom/nd-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
mapCoordinates(input: NDImage, coordinates: readonly NDImage[], options: NDInterpolationOptions = {}): NDImage
```

**See Also:** [`geometricTransform`](../g/geometricTransform.md) · [`ndAffineTransform`](../n-q/ndAffineTransform.md) · [`ndRotate`](../n-q/ndRotate.md) · [`ndShift`](../n-q/ndShift.md) · [`ndZoom`](../n-q/ndZoom.md) · [`splineFilter`](../s-v/splineFilter.md) · [`splineFilter1d`](../s-v/splineFilter1d.md)
<!-- END GENERATED -->

Samples an N-D array at arbitrary coordinates (`scipy.ndimage.map_coordinates` parity).

## Details

- `mapCoordinates(input, coordinates, options?)` treats `coordinates` as one array per axis (`coordinates[0]` holds the axis-0 coordinate of each sample) and interpolates (default `'linear'`; `'constant'` nearest, and spline orders after the prefilter); `options.mode` selects the boundary.
- Out-of-bounds samples read `options.cval` (default 0).

## Examples

### Basic Examples

Sample the 2x2 array at its own coordinates, with one diagonal swap.

```ts
mapCoordinates(
  [
    [1, 2],
    [3, 4],
  ],
  [
    [
      [0, 0],
      [1, 1],
    ],
    [
      [0, 1],
      [1, 0],
    ],
  ],
  { order: 1 }
); // => [[1,2],[4,3]]
```

## See Also

[`geometricTransform`](../g/geometricTransform.md) maps output indices through a callback, and [`ndAffineTransform`](../n-q/ndAffineTransform.md) is the affine special case.
