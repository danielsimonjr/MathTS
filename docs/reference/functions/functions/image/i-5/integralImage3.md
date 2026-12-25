# integralImage3

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-core/integral.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-core/integral.ts)

**Surfaces:** functions export

**Usage**

```ts
integralImage3(volume: Image3D): Image3D
```

**See Also:** [`integralBoxFilter`](integralBoxFilter.md) · [`integralBoxFilter3`](integralBoxFilter3.md) · [`integralImage`](integralImage.md)
<!-- END GENERATED -->

3-D integral volume (summed-area table) with leading zero slices along every axis (MATLAB `integralImage3`).

## Details

- `integralImage3(volume)` returns a `(D + 1) x (M + 1) x (N + 1)` array where `J[z][r][c]` holds the sum of the input over all voxels with index `k < z`, `i < r`, `j < c`.
- The leading zero slice means index `0` can act as the "nothing accumulated" corner of an inclusion–exclusion sum.
- This is the volume counterpart of [`integralImage`](integralImage.md); the 3-D box filter [`integralBoxFilter3`](integralBoxFilter3.md) consumes its output.

## Examples

### Basic Examples

```ts
integralImage3([
  [
    [1, 2],
    [3, 4],
    [5, 6],
  ],
]); // => [[[0,0,0],[0,0,0],[0,0,0],[0,0,0]],[[0,0,0],[0,1,3],[0,4,10],[0,9,21]]]
```

### Properties & Relations

The last corner of the output is the total sum of the volume.

```ts
integralImage3([
  [
    [1, 2],
    [3, 4],
    [5, 6],
  ],
])[1][3][2]; // => 21
```

## See Also

[`integralImage`](integralImage.md) builds the 2-D table, and [`integralBoxFilter3`](integralBoxFilter3.md) applies an O(1)-per-voxel box filter over the volume.
