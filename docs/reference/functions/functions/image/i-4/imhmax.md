# imhmax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/reconstruction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/reconstruction.ts)

**Surfaces:** functions export

**Usage**

```ts
imhmax(image: NDImage, h: number, conn: ImageConnectivity = 'maximal'): NDImage
```

**See Also:** [`imclearborder`](../i-3/imclearborder.md) · [`imextendedmax`](../i-3/imextendedmax.md) · [`imextendedmin`](imextendedmin.md) · [`imfill`](imfill.md) · [`imhmin`](imhmin.md) · [`imimposemin`](imimposemin.md) · [`imkeepborder`](imkeepborder.md) · [`imreconstruct`](imreconstruct.md)
<!-- END GENERATED -->

H-maxima transform: suppresses maxima shallower than `h` (MATLAB `imhmax`).

## Details

- `imhmax(image, h, conn?)` reconstructs from `image - h` under the image, so a maximum whose depth above its surroundings is below `h` is levelled out; `h` must be non-negative.
- `conn` defaults to `'maximal'`.

## Examples

### Basic Examples

The two `5` values, only 2 above the shallowest neighbour, reconstruct from `image - h`.

```ts
imhmax(
  [
    [5, 5],
    [2, 5],
  ],
  2
); // => [[3,3],[2,3]]
```

## See Also

[`imhmin`](imhmin.md) is the dual, and [`imextendedmax`](../i-3/imextendedmax.md) marks the surviving maxima.
