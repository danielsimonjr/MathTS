# procrustes

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/hulls-tessellation/point-sets.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/hulls-tessellation/point-sets.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
procrustes(AInput: NativeMatrixInput<number[][]>, BInput: NativeMatrixInput<number[][]>): ProcrustesResult
```

**See Also:** [`boundingBox`](boundingBox.md) · [`kdTreeKNN`](kdTreeKNN.md) · [`kdTreeRadius`](kdTreeRadius.md)
<!-- END GENERATED -->

Optimal Procrustes alignment of two point sets.

## Details

- `procrustes(A, B)` fits the rigid transform (rotation or reflection `R`, uniform `scale`) that best maps `A` onto `B`, minimizing the residual after centering and unit-normalizing each set.
- Returns `{ R, scale, disparity }`: `R` is an orthogonal `d × d` matrix, `disparity` the residual sum of squares after alignment (centered, unit-normalized inputs).
- `A` and `B` must have the same non-zero number of rows; both go through `NativeMatrixInput` conversion.
- The `disparity` is scale-free: two identical sets give a residual at the level of floating-point rounding.

## Examples

### Basic Examples

```ts
const pr = procrustes(
  [
    [0, 0],
    [1, 0],
    [0, 1],
  ],
  [
    [0, 0],
    [0, 1],
    [-1, 0],
  ]
);
pr.R; // => [[0, -0.9999999999999999], [1, -2.7755575615628914e-16]]
pr.scale; // => 0.9999999999999998
pr.disparity; // => 6.162975822039155e-32
```

The `B` set is `A` rotated by 90°, so the fit is exact.

## See Also

[`ReflectionTransform`](../../transforms/q-t/ReflectionTransform.md) (transforms) applies a fixed reflection instead of fitting one; [`rotateTensor`](../../transforms/q-t/rotateTensor.md) (transforms) applies a known rotation to a tensor.
