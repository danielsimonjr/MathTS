# imimposemin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/reconstruction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/reconstruction.ts)

**Surfaces:** functions export

**Usage**

```ts
imimposemin(image: NDImage, markers: NDImage, conn: ImageConnectivity = 'maximal'): NDImage
```

**See Also:** [`imclearborder`](../i-3/imclearborder.md) · [`imextendedmax`](../i-3/imextendedmax.md) · [`imextendedmin`](imextendedmin.md) · [`imfill`](imfill.md) · [`imhmax`](imhmax.md) · [`imhmin`](imhmin.md) · [`imkeepborder`](imkeepborder.md) · [`imreconstruct`](imreconstruct.md)
<!-- END GENERATED -->

Imposes minima on an image (MATLAB `imimposemin`).

## Details

- `imimposemin(image, markers, conn?)` modifies the image so its only regional minima are exactly the nonzero cells of `markers`, by carving a fixed gap (0.001 of the image range) below the deepest marked value.
- The marker array must match the image shape; the marked elements hold `-Infinity` in the output.

## Examples

### Basic Examples

The marked pit becomes the sole minimum, one gap below the field.

```ts
imimposemin(
  [
    [5, 5, 5],
    [5, 0, 5],
    [5, 5, 5],
  ],
  [
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
  ]
)[1][1] === -Infinity; // => true
```

## See Also

[`imextendedmin`](imextendedmin.md) marks candidate minima before imposing, and [`imregionalmin`](../i-5/imregionalmin.md) verifies the result.
