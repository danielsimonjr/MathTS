# imextendedmax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-morph/reconstruction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-morph/reconstruction.ts)

**Surfaces:** functions export

**Usage**

```ts
imextendedmax(image: NDImage, h: number, conn: ImageConnectivity = 'maximal'): NDImage
```

**See Also:** [`imclearborder`](imclearborder.md) · [`imextendedmin`](../i-4/imextendedmin.md) · [`imfill`](../i-4/imfill.md) · [`imhmax`](../i-4/imhmax.md) · [`imhmin`](../i-4/imhmin.md) · [`imimposemin`](../i-4/imimposemin.md) · [`imkeepborder`](../i-4/imkeepborder.md) · [`imreconstruct`](../i-4/imreconstruct.md)
<!-- END GENERATED -->

Extended maxima: the regional maxima of the h-maxima transform (MATLAB `imextendedmax`).

## Details

- `imextendedmax(image, h, conn?)` marks every plateau that survives [`imhmax`](../i-4/imhmax.md) with depth `h` — maxima at least `h` deep above a non-maximum neighbor.
- `h` must be non-negative; `conn` defaults to `'maximal'`.

## Examples

### Basic Examples

Shallow maxima merge into their deeper neighbours.

```ts
imextendedmax(
  [
    [0, 3, 0],
    [1, 0, 1],
  ],
  2
); // => [[0,1,0],[1,0,1]]
```

## See Also

[`imextendedmin`](../i-4/imextendedmin.md) is the dual, and [`imhmax`](../i-4/imhmax.md) is the transform inside.
