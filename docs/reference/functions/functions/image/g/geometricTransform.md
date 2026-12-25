# geometricTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-geom/nd-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-geom/nd-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
geometricTransform(input: NDImage, mapping: (outputIndex: number[]) => readonly number[], options: NDTransformOptions = {}): NDImage
```

**See Also:** [`mapCoordinates`](../m/mapCoordinates.md) · [`ndAffineTransform`](../n-q/ndAffineTransform.md) · [`ndRotate`](../n-q/ndRotate.md) · [`ndShift`](../n-q/ndShift.md) · [`ndZoom`](../n-q/ndZoom.md) · [`splineFilter`](../s-v/splineFilter.md) · [`splineFilter1d`](../s-v/splineFilter1d.md)
<!-- END GENERATED -->

Warps an array through a coordinate callback (`scipy.ndimage.geometric_transform` parity).

## Details

- `geometricTransform(input, mapping, options?)` calls `mapping(outputIndex)` for every output cell and interpolates the input there; the output shape defaults to the input's, with `options.outputShape` to change it.
- Options: `mode`, `cval`, `order` (linear by default), and `outputShape`; a non-function `mapping` throws.

## Examples

### Basic Examples

The identity mapping reproduces the input.

```ts
geometricTransform(
  [
    [1, 2],
    [3, 4],
  ],
  function (out) {
    return out;
  },
  { mode: 'nearest', order: 1 }
); // => [[1,2],[3,4]]
```

## See Also

[`mapCoordinates`](../m/mapCoordinates.md) takes explicit coordinates, and [`ndAffineTransform`](../n-q/ndAffineTransform.md) is the affine special case.
