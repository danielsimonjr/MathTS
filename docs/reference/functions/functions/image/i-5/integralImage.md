# integralImage

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-core/integral.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-core/integral.ts)

**Surfaces:** functions export

**Usage**

```ts
integralImage(image: Image2D, orientation: IntegralImageOrientation = 'upright'): Image2D
```

**See Also:** [`integralBoxFilter`](integralBoxFilter.md) · [`integralBoxFilter3`](integralBoxFilter3.md) · [`integralImage3`](integralImage3.md)
<!-- END GENERATED -->

Integral image (summed-area table) with a leading row and column of zeros (MATLAB `integralImage`).

## Details

- `integralImage(image, orientation?)` returns an `(M + 1) x (N + 1)` array with `J[r][c] = sum of I over rows 0..r-1 and columns 0..c-1`, so the running sum of any axis-aligned rectangle is three subtractions away.
- `orientation = 'rotated'` computes the 45-degree rotated SAT instead, of size `(M + 1) x (N + 2)`, in the Lienhart–Maydt layout used by Haar-like features.
- Any rectangle sum `I[r0..r1-, c0..c1-]` equals `J[r1][c1] - J[r0][c1] - J[r1][c0] + J[r0][c0]` on the upright integral image.

## Examples

### Basic Examples

```ts
integralImage([
  [1, 2],
  [3, 4],
]); // => [[0,0,0],[0,1,3],[0,4,10]]
```

### Scope

```ts
integralImage(
  [
    [1, 0],
    [2, 1],
  ],
  'rotated'
); // => [[0,0,0,0],[0,1,0,0],[0,3,2,0]]
```

### Properties & Relations

The last corner of the integral image is the total sum of the input.

```ts
integralImage([
  [1, 2],
  [3, 4],
])[2][2]; // => 10
```

## See Also

[`integralImage3`](integralImage3.md) does the same for volumes, and [`integralBoxFilter`](integralBoxFilter.md) turns a precomputed integral image into an O(1)-per-pixel box filter.
