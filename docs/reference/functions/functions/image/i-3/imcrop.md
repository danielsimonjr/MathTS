# imcrop

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-geom/im-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-geom/im-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
imcrop(image: Image2D, rect: readonly number[]): Image2D
imcrop(image: Image3D, rect: readonly number[]): Image3D
imcrop(image: Image2D | Image3D, rect: readonly number[]): NDImage
```

**See Also:** [`imcrop3`](imcrop3.md) · [`imrotate`](../i-5/imrotate.md) · [`imrotate3`](../i-5/imrotate3.md) · [`imtranslate`](../i-5/imtranslate.md)
<!-- END GENERATED -->

Crops a rectangular region of an image (MATLAB `imcrop`).

## Details

- `imcrop(image, rect)` reads `rect = [x, y, w, h]` in columns `x`, rows `y`, non-negative `w` and `h`; the crop covers rows `y..y+h-1` and columns `x..x+w-1` (rounded).
- Colour 3-D images crop the spatial axes; rank mismatch throws.

## Examples

### Basic Examples

Rows `1..2`, all columns.

```ts
imcrop(
  [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9],
  ],
  [0, 1, 3, 1]
); // => [[4,5,6],[7,8,9]]
```

## See Also

[`imcrop3`](imcrop3.md) crops volumes, and [`imageCrop`](../i-1/imageCrop.md) is the Wolfram surface.
