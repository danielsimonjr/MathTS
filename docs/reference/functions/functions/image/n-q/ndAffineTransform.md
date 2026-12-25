# ndAffineTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-geom/nd-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-geom/nd-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
ndAffineTransform(input: NDImage, matrix: readonly number[] | readonly (readonly number[])[], options: NDAffineOptions = {}): NDImage
```

**See Also:** [`geometricTransform`](../g/geometricTransform.md) · [`mapCoordinates`](../m/mapCoordinates.md) · [`ndRotate`](ndRotate.md) · [`ndShift`](ndShift.md) · [`ndZoom`](ndZoom.md) · [`splineFilter`](../s-v/splineFilter.md) · [`splineFilter1d`](../s-v/splineFilter1d.md)
<!-- END GENERATED -->

Warps an N-D array through an affine matrix (`scipy.ndimage.affine_transform` parity).

## Details

- `ndAffineTransform(input, matrix, options?)` samples the input at `matrix @ outIndex + offset` for every output cell; `matrix` is a flat length-`(n + 1)` vector or an `n x (n + 1)`/`n x n` matrix.
- Options: `offset` (default 0), `outputShape`, `mode`, `cval`, `order`, and `gridMode`; the identity matrix reproduces the input.

## Examples

### Basic Examples

The identity affine reproduces the input.

```ts
ndAffineTransform(
  [
    [1, 2],
    [3, 4],
  ],
  [
    [1, 0, 0],
    [0, 1, 0],
  ],
  { mode: 'constant', cval: 0, order: 1 }
); // => [[1,2],[3,4]]
```

## See Also

[`geometricTransform`](../g/geometricTransform.md) takes an arbitrary mapping, and [`ndRotate`](ndRotate.md) is the rotation special case.
