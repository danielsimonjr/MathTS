# splineFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-geom/nd-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-geom/nd-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
splineFilter(input: NDImage, order: number = 3, options: SplineFilterOptions = {}): NDImage
```

**See Also:** [`geometricTransform`](../g/geometricTransform.md) · [`mapCoordinates`](../m/mapCoordinates.md) · [`ndAffineTransform`](../n-q/ndAffineTransform.md) · [`ndRotate`](../n-q/ndRotate.md) · [`ndShift`](../n-q/ndShift.md) · [`ndZoom`](../n-q/ndZoom.md) · [`splineFilter1d`](splineFilter1d.md)
<!-- END GENERATED -->

B-spline smoothing filter per axis (`scipy.ndimage.spline_filter` parity).

## Details

- `splineFilter(input, order?, options?)` applies the B-spline prefilter of the given `order` (default 3) along every axis; `options.mode` is `'mirror'` (default), `'nearest'`, `'wrap'`, `'reflect'`, or `'constant'`.
- This is the prefilter that [`mapCoordinates`](../m/mapCoordinates.md)'s spline interpolation evaluates with.

## Examples

### Basic Examples

Order 2 smoothing with the nearest boundary.

```ts
splineFilter(
  [
    [1, 2],
    [3, 4],
  ],
  2,
  { mode: 'nearest' }
); // => [[0.5000000000000004,1.8333333333333341],[3.166666666666667,4.500000000000001]]
```

## See Also

[`splineFilter1d`](splineFilter1d.md) filters one axis, and [`gaussianFilter`](../g/gaussianFilter.md) smooths with a Gaussian instead.
