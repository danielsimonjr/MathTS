# imcrop3

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-geom/im-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-geom/im-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
imcrop3(volume: Image3D, cuboid: readonly number[]): Image3D
```

**See Also:** [`imcrop`](imcrop.md) · [`imrotate`](../i-5/imrotate.md) · [`imrotate3`](../i-5/imrotate3.md) · [`imtranslate`](../i-5/imtranslate.md)
<!-- END GENERATED -->

Crops a cuboid region of a volume (MATLAB `imcrop3`).

## Details

- `imcrop3(volume, cuboid)` reads `cuboid = [x, y, z, w, h, d]` (non-negative sizes, rounded values) and keeps the rows `y..y+h-1`, columns `x..x+w-1`, slices `z..z+d-1`.
- The input must be a 3-D volume.

## Examples

### Basic Examples

Slice `1..1` of a 3x2x2 volume.

```ts
imcrop3(
  [
    [
      [1, 2],
      [3, 4],
    ],
    [
      [5, 6],
      [7, 8],
    ],
    [
      [9, 1],
      [2, 3],
    ],
  ],
  [0, 0, 1, 2, 2, 1]
); // => [[[2],[4]],[[6],[8]],[[1],[3]]]
```

## See Also

[`imcrop`](imcrop.md) crops images, and [`imageTake`](../i-3/imageTake.md) slices by index.
