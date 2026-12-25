# splineFilter1d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-geom/nd-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-geom/nd-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
splineFilter1d(input: NDImage, order: number = 3, axis: number = -1, options: SplineFilterOptions = {}): NDImage
```

**See Also:** [`geometricTransform`](../g/geometricTransform.md) · [`mapCoordinates`](../m/mapCoordinates.md) · [`ndAffineTransform`](../n-q/ndAffineTransform.md) · [`ndRotate`](../n-q/ndRotate.md) · [`ndShift`](../n-q/ndShift.md) · [`ndZoom`](../n-q/ndZoom.md) · [`splineFilter`](splineFilter.md)
<!-- END GENERATED -->

B-spline smoothing filter along one axis (`scipy.ndimage.spline_filter1d` parity).

## Details

- `splineFilter1d(input, order?, axis?, options?)` applies the B-spline prefilter of `order` (default 3) along `axis` (default `-1`); `options.mode` is `'mirror'` (default), `'nearest'`, `'wrap'`, `'reflect'`, or `'constant'`.

## Examples

### Basic Examples

Order 3 along the last axis.

```ts
splineFilter1d([1, 2, 3], 3, -1, { mode: 'mirror' }); // => [0.4999999999999994,2.0000000000000004,3.4999999999999987]
```

## See Also

[`splineFilter`](splineFilter.md) covers every axis, and [`gaussianFilter1d`](../g/gaussianFilter1d.md) smooths with a Gaussian.
