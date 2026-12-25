# ndShift

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-geom/nd-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-geom/nd-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
ndShift(input: NDImage, shift: number | readonly number[], options: NDInterpolationOptions = {}): NDImage
```

**See Also:** [`geometricTransform`](../g/geometricTransform.md) · [`mapCoordinates`](../m/mapCoordinates.md) · [`ndAffineTransform`](ndAffineTransform.md) · [`ndRotate`](ndRotate.md) · [`ndZoom`](ndZoom.md) · [`splineFilter`](../s-v/splineFilter.md) · [`splineFilter1d`](../s-v/splineFilter1d.md)
<!-- END GENERATED -->

Shifts an N-D array with interpolation (`scipy.ndimage.shift` parity).

## Details

- `ndShift(input, shift, options?)` samples each output element from `input` at `index - shift` (positive values shift content toward larger indices); `shift` is a scalar or per-axis array.
- Options: `mode` (default `'constant'`, `cval`), and `order` for the interpolation.

## Examples

### Basic Examples

A half-element shift interpolates between neighbours.

```ts
ndShift([1, 2, 3], 0.5, { order: 1 }); // => [0,1.5,2.5]
```

## See Also

[`ndZoom`](ndZoom.md) and [`ndRotate`](ndRotate.md) are the sibling transforms, and [`imtranslate`](../i-5/imtranslate.md) is the integer MATLAB surface.
