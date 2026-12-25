# ndZoom

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-geom/nd-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-geom/nd-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
ndZoom(input: NDImage, zoom: number | readonly number[], options: NDZoomOptions = {}): NDImage
```

**See Also:** [`geometricTransform`](../g/geometricTransform.md) · [`mapCoordinates`](../m/mapCoordinates.md) · [`ndAffineTransform`](ndAffineTransform.md) · [`ndRotate`](ndRotate.md) · [`ndShift`](ndShift.md) · [`splineFilter`](../s-v/splineFilter.md) · [`splineFilter1d`](../s-v/splineFilter1d.md)
<!-- END GENERATED -->

Zooms an N-D array with interpolation (`scipy.ndimage.zoom` parity).

## Details

- `ndZoom(input, zoom, options?)` resamples the array with each axis scaled by `zoom` (scalar or per-axis); the output shape is the rounded `factor * size` per axis.
- Options: `mode` (default `'constant'`, `cval`), `order`, and `gridMode`; factor 1 in an axis leaves its size.

## Examples

### Basic Examples

Halving a 4-element line interpolates to 2 samples.

```ts
ndZoom([1, 2, 3, 4], 0.5); // => [1,3.999999999999999]
```

## See Also

[`ndShift`](ndShift.md) and [`ndRotate`](ndRotate.md) are the sibling transforms, and [`imresize`](../i-5/imresize.md) is the MATLAB surface.
