# ndRotate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-geom/nd-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-geom/nd-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
ndRotate(input: NDImage, angle: number, options: NDRotateOptions = {}): NDImage
```

**See Also:** [`geometricTransform`](../g/geometricTransform.md) · [`mapCoordinates`](../m/mapCoordinates.md) · [`ndAffineTransform`](ndAffineTransform.md) · [`ndShift`](ndShift.md) · [`ndZoom`](ndZoom.md) · [`splineFilter`](../s-v/splineFilter.md) · [`splineFilter1d`](../s-v/splineFilter1d.md)
<!-- END GENERATED -->

Rotates an N-D array in a plane (`scipy.ndimage.rotate` parity).

## Details

- `ndRotate(input, angle, options?)` rotates the plane spanned by `options.axes` (default `[1, 0]`) by `angle` degrees about that plane's centre and interpolates; inputs with fewer than 2 axes throw.
- Options: `axes`, `reshape` (default true, output canvas grows), `mode`, `cval`, and `order`.

## Examples

### Basic Examples

A 90-degree rotation of a 2x2 array (zero fill).

```ts
ndRotate(
  [
    [1, 2],
    [3, 4],
  ],
  90,
  { mode: 'constant', cval: 0, order: 1 }
); // => [[2,4],[1,3]]
```

## See Also

[`ndAffineTransform`](ndAffineTransform.md) generalizes the transform, and [`imrotate`](../i-5/imrotate.md) is the MATLAB surface.
